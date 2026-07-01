
import { GoogleGenAI, Modality } from "@google/genai";

// Cache for TTS results to save quota
const ttsCache = new Map<string, string>();
// Tracking pending requests to deduplicate simultaneous calls for the same text
const pendingTtsRequests = new Map<string, Promise<string | null>>();
// Circuit breaker to stop calling AI TTS for a period if we hit quota limits
let aiTtsDisabledUntil = 0;

/**
 * Utility for exponential backoff retries
 */
async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      // Check for quota errors in multiple possible formats
      const errorStr = JSON.stringify(error).toLowerCase();
      const isQuotaError = 
        error?.status === 429 || 
        error?.code === 429 ||
        errorStr.includes('429') || 
        errorStr.includes('quota') ||
        errorStr.includes('resource_exhausted');
      
      if (isQuotaError) {
        // Trip the circuit breaker for 60 seconds if we hit a quota error
        aiTtsDisabledUntil = Date.now() + 60000;
        
        if (i < maxRetries - 1) {
          // Exponential backoff: 1.5s, 3s, 6s... plus jitter
          const delay = Math.pow(2, i) * 1500 + Math.random() * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
      }
      throw error;
    }
  }
  throw lastError;
}

export const generateVisualIcon = async (prompt: string): Promise<string | null> => {
  try {
    return await callWithRetry(async () => {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: `A clean, high-contrast, child-friendly educational icon representing: ${prompt}. White background, bold outlines, minimalist style, vibrant colors.` }]
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1"
          }
        }
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      return null;
    });
  } catch (error) {
    return null;
  }
};

export const suggestNextTask = async (currentTasks: string[]): Promise<string | null> => {
  try {
    return await callWithRetry(async () => {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-preview',
        contents: `Based on this list of daily tasks for a child's visual schedule: ${currentTasks.join(', ')}. Suggest ONE short, simple, child-friendly task that would logically come next. Only return the task name, nothing else. Keep it under 4 words.`,
      });
      return response.text?.trim() || null;
    });
  } catch (error) {
    return null;
  }
};

export const generateScene = async (prompt: string): Promise<string | null> => {
  try {
    return await callWithRetry(async () => {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: `An ethereal, soft, artistic landscape background showing: ${prompt}. Dreamy lavender and pastel tones, soft focus, high quality, immersive environment for children.` }]
        },
        config: {
          imageConfig: {
            aspectRatio: "16:9"
          }
        }
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      return null;
    });
  } catch (error) {
    return null;
  }
};

export const generateSpeech = async (text: string): Promise<string | null> => {
  // 1. Check persistent memory cache
  if (ttsCache.has(text)) return ttsCache.get(text)!;

  // 2. Check circuit breaker (if quota was hit recently)
  if (Date.now() < aiTtsDisabledUntil) {
    return null; 
  }

  // 3. Deduplicate concurrent requests for the same text
  if (pendingTtsRequests.has(text)) {
    return pendingTtsRequests.get(text)!;
  }

  const requestPromise = (async () => {
    try {
      const result = await callWithRetry(async () => {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash-preview-tts",
          contents: [{ parts: [{ text: `Say clearly and gently: ${text}` }] }],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
          ttsCache.set(text, base64Audio);
          return base64Audio;
        }
        return null;
      });
      return result;
    } catch (error) {
      // Quiet fail - smartSpeak will handle the fallback
      return null;
    } finally {
      pendingTtsRequests.delete(text);
    }
  })();

  pendingTtsRequests.set(text, requestPromise);
  return requestPromise;
};

/**
 * Native browser fallback for Text-to-Speech
 */
export const speakNative = (text: string) => {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.95;
  utterance.pitch = 1.0;
  window.speechSynthesis.speak(utterance);
};

/**
 * Centralized speak function that tries Gemini first, then falls back to Native
 */
export const smartSpeak = async (text: string) => {
  // If the circuit breaker is active, don't even try AI
  if (Date.now() >= aiTtsDisabledUntil) {
    const audioBase64 = await generateSpeech(text);
    if (audioBase64) {
      const buffer = await decodeAudio(audioBase64);
      if (buffer) {
        await playAudioBuffer(buffer);
        return;
      }
    }
  }
  
  // If AI speech fails, quota hit, or circuit breaker active
  speakNative(text);
};

// PCM decoding manual implementation
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const decodeAudio = async (base64Audio: string): Promise<AudioBuffer | null> => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const bytes = decode(base64Audio);
    return await decodeAudioData(bytes, audioCtx, 24000, 1);
  } catch (err) {
    return null;
  }
};

export const playAudioBuffer = async (buffer: AudioBuffer) => {
  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.connect(audioCtx.destination);
  source.start();
};
