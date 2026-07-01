
import React, { useState, useEffect, useRef } from 'react';

enum SensoryMode {
  BREATHING = 'BREATHING',
  RAIN = 'RAIN',
  STARS = 'STARS',
  FLOW = 'FLOW'
}

enum AudioPalette {
  CRYSTAL = 'CRYSTAL',
  WARM = 'WARM',
  DIGITAL = 'DIGITAL',
  ZEN = 'ZEN'
}

enum AmbientSound {
  NONE = 'NONE',
  RAIN = 'RAIN',
  OCEAN = 'OCEAN',
  FOREST = 'FOREST'
}

interface Particle {
  x: number;
  y: number;
  size: number;
  color: string;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  angle: number;
  av: number; // Angular velocity
  shimmer: number;
}

const SensorySpace: React.FC = () => {
  const [mode, setMode] = useState<SensoryMode>(SensoryMode.BREATHING);
  const [palette, setPalette] = useState<AudioPalette>(AudioPalette.CRYSTAL);
  const [ambient, setAmbient] = useState<AmbientSound>(AmbientSound.NONE);
  const [hue, setHue] = useState(270);
  const [isListening, setIsListening] = useState(false);
  const [intensity, setIntensity] = useState(1.0);
  const [soundVolume, setSoundVolume] = useState(0.5);
  const [trailWidth, setTrailWidth] = useState(1.0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const requestRef = useRef<number>(null);
  const mousePos = useRef({ x: -100, y: -100 });
  const lastMousePos = useRef({ x: -100, y: -100 });
  const isMouseDown = useRef(false);

  // Audio analysis refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const volumeRef = useRef(0);
  const dataArrayRef = useRef<Uint8Array | null>(null);

  const interactionCtxRef = useRef<AudioContext | null>(null);
  const ambientCtxRef = useRef<AudioContext | null>(null);
  const ambientNodesRef = useRef<{ source: AudioBufferSourceNode, gain: GainNode, filter?: BiquadFilterNode, lfo?: OscillatorNode } | null>(null);

  const getInteractionCtx = () => {
    if (!interactionCtxRef.current) {
        interactionCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (interactionCtxRef.current.state === 'suspended') {
        interactionCtxRef.current.resume();
    }
    return interactionCtxRef.current;
  };

  const toggleListening = async () => {
    if (isListening) {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        try {
          await audioCtxRef.current.close();
        } catch (e) {
          console.warn("AudioContext already closed or closing", e);
        }
      }
      audioCtxRef.current = null;
      analyserRef.current = null;
      setIsListening(false);
      volumeRef.current = 0;
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      
      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;
      dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
      setIsListening(true);
    } catch (err) {
      console.error("Microphone access denied or failed", err);
    }
  };

  const playHarmonicSound = (freq: number) => {
    if (soundVolume === 0) return;
    try {
      const audioCtx = getInteractionCtx();
      const osc = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      const baseGain = 0.15 * intensity * soundVolume;

      switch (palette) {
        case AudioPalette.CRYSTAL:
          osc.type = 'sine';
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(freq * 2.01, audioCtx.currentTime);
          osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
          gain.gain.setValueAtTime(baseGain, audioCtx.currentTime);
          gain.gain.setTargetAtTime(0.001, audioCtx.currentTime, 0.05);
          osc2.connect(gain);
          break;
        case AudioPalette.WARM:
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq / 2, audioCtx.currentTime);
          gain.gain.setValueAtTime(baseGain * 1.5, audioCtx.currentTime);
          gain.gain.setTargetAtTime(0.001, audioCtx.currentTime, 0.1);
          break;
        case AudioPalette.DIGITAL:
          osc.type = 'square';
          osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
          osc.frequency.setTargetAtTime(freq * 0.5, audioCtx.currentTime, 0.02);
          gain.gain.setValueAtTime(baseGain * 0.5, audioCtx.currentTime);
          gain.gain.setTargetAtTime(0.001, audioCtx.currentTime, 0.02);
          break;
        case AudioPalette.ZEN:
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * 0.75, audioCtx.currentTime);
          gain.gain.setValueAtTime(0, audioCtx.currentTime);
          gain.gain.linearRampToValueAtTime(baseGain, audioCtx.currentTime + 0.1);
          gain.gain.setTargetAtTime(0.001, audioCtx.currentTime + 0.1, 0.15);
          break;
      }

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc2.start();
      osc.stop(audioCtx.currentTime + 0.8);
      osc2.stop(audioCtx.currentTime + 0.8);
    } catch (e) {}
  };

  const createParticle = (x: number, y: number, modeOverride?: SensoryMode) => {
    const currentMode = modeOverride || mode;
    let p: Particle;
    
    const volBoost = volumeRef.current * 2;
    const baseColor = `hsla(${(hue + Math.random() * 60 - 30) % 360}, 85%, 65%, `;
    const sizeMod = Math.max(0.2, intensity) * trailWidth;

    switch (currentMode) {
      case SensoryMode.RAIN:
        p = {
          x, y,
          size: (Math.random() * 3 + 2) * (1 + volBoost) * sizeMod,
          color: baseColor,
          vx: (Math.random() * 0.5 - 0.25) * intensity,
          vy: (Math.random() * 5 + 6) * (1 + volBoost * 0.5) * intensity,
          life: 1,
          decay: (0.01 + Math.random() * 0.02) / Math.max(0.1, intensity),
          angle: 0, av: 0, shimmer: 1
        };
        break;
      case SensoryMode.STARS:
        p = {
          x, y,
          size: (Math.random() * 10 + 4) * (1 + volBoost * 1.5) * sizeMod,
          color: baseColor,
          vx: (Math.random() * 2 - 1) * (1 + volBoost) * intensity,
          vy: (Math.random() * 2 - 1) * (1 + volBoost) * intensity,
          life: 1,
          decay: ((0.008 + Math.random() * 0.012) / (1 + volBoost)) / Math.max(0.1, intensity),
          angle: Math.random() * Math.PI * 2,
          av: (Math.random() * 0.1 - 0.05) * (1 + volBoost) * intensity,
          shimmer: Math.random() * 0.5 + 0.5
        };
        break;
      case SensoryMode.FLOW:
        p = {
          x, y,
          size: (Math.random() * 15 + 8) * (1 + volBoost) * sizeMod,
          color: baseColor,
          vx: (Math.random() * 2 + 1) * (1 + volBoost * 0.5) * intensity,
          vy: Math.sin(x * 0.01) * 2 * intensity,
          life: 1,
          decay: 0.01 / Math.max(0.1, intensity),
          angle: 0, av: 0, shimmer: 1
        };
        break;
      default: // BREATHING
        p = {
          x, y,
          size: (Math.random() * 12 + 6) * (1 + volBoost) * sizeMod,
          color: baseColor,
          vx: (Math.random() * 2 - 1) * intensity,
          vy: (Math.random() * 2 - 1) * intensity,
          life: 1,
          decay: 0.02 / Math.max(0.1, intensity),
          angle: 0, av: 0, shimmer: 1
        };
    }
    particles.current.push(p);
  };

  const update = (time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    if (analyserRef.current && dataArrayRef.current) {
      analyserRef.current.getByteFrequencyData(dataArrayRef.current);
      let sum = 0;
      for (let i = 0; i < dataArrayRef.current.length; i++) {
        sum += dataArrayRef.current[i];
      }
      volumeRef.current = sum / dataArrayRef.current.length / 255;
    }

    ctx.fillStyle = `hsla(${hue}, 40%, 92%, 0.2)`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHue((prev) => (prev + (0.2 * intensity)) % 360);

    const dxm = mousePos.current.x - lastMousePos.current.x;
    const dym = mousePos.current.y - lastMousePos.current.y;
    const mouseSpeed = Math.sqrt(dxm * dxm + dym * dym);
    
    if (isListening && volumeRef.current > 0.1 && Math.random() < (volumeRef.current * 0.5 * intensity)) {
      createParticle(Math.random() * canvas.width, Math.random() * canvas.height);
    }

    if (isMouseDown.current || mode === SensoryMode.STARS) {
       if (mousePos.current.x > 0 && mousePos.current.y > 0) {
         const baseCount = mode === SensoryMode.STARS ? Math.max(1, Math.floor(mouseSpeed / 3)) : 1;
         const particleCount = Math.floor(baseCount * intensity);
         
         for (let k = 0; k < Math.max(1, particleCount); k++) {
            const lerpX = lastMousePos.current.x + (dxm * (k / Math.max(1, particleCount)));
            const lerpY = lastMousePos.current.y + (dym * (k / Math.max(1, particleCount)));
            createParticle(lerpX, lerpY);
         }
       }
    }
    
    lastMousePos.current = { ...mousePos.current };

    const volBoost = volumeRef.current * 3;
    const breathingCycle = (Math.sin(time / (2000 / (1 + volBoost) / Math.max(0.5, intensity))) + 1) / 2;

    for (let i = particles.current.length - 1; i >= 0; i--) {
      const p = particles.current[i];
      switch (mode) {
        case SensoryMode.RAIN:
          p.y += p.vy * (1 + volumeRef.current);
          if (p.y > canvas.height) {
            for(let j=0; j<Math.floor((2 + volBoost * 5) * intensity); j++) {
                particles.current.push({
                    ...p,
                    y: canvas.height - 5,
                    vy: (-Math.random() * (3 + volBoost * 10)) * intensity,
                    vx: (Math.random() * 4 - 2) * intensity,
                    decay: 0.1 / Math.max(0.1, intensity),
                    life: 0.5
                });
            }
            particles.current.splice(i, 1);
            continue;
          }
          break;
        case SensoryMode.FLOW:
          p.x += p.vx;
          p.y += Math.sin(p.x * 0.02) * (2 + volBoost * 10) * intensity;
          if (p.x > canvas.width) p.x = 0;
          break;
        case SensoryMode.STARS:
          p.x += p.vx;
          p.y += p.vy;
          p.angle += p.av;
          p.shimmer = Math.sin(time / 100 + i) * 0.2 + 0.8 + volumeRef.current;
          break;
        case SensoryMode.BREATHING:
          const dx = canvas.width / 2 - p.x;
          const dy = canvas.height / 2 - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const force = (breathingCycle - 0.5) * 2;
          p.vx += (dx / (dist || 1)) * force * (0.1 + volumeRef.current * 0.5) * intensity;
          p.vy += (dy / (dist || 1)) * force * (0.1 + volumeRef.current * 0.5) * intensity;
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.95;
          p.vy *= 0.95;
          break;
      }

      p.life -= p.decay;
      if (p.life <= 0) {
        particles.current.splice(i, 1);
      } else {
        ctx.save();
        ctx.globalAlpha = p.life * (0.7 + volumeRef.current * 0.3);
        ctx.beginPath();
        if (mode === SensoryMode.STARS) {
           ctx.translate(p.x, p.y);
           ctx.rotate(p.angle);
           const s = p.size * p.shimmer;
           ctx.moveTo(0, -s);
           ctx.lineTo(s * 0.6, 0);
           ctx.lineTo(0, s);
           ctx.lineTo(-s * 0.6, 0);
        } else {
           ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        }
        ctx.closePath();
        ctx.fillStyle = p.color + '0.9)';
        if (volumeRef.current > 0.1) {
           ctx.shadowBlur = (mode === SensoryMode.STARS ? 25 : 15) * (1 + volumeRef.current * 2) * intensity;
           ctx.shadowColor = p.color + '1)';
        }
        ctx.fill();
        ctx.restore();
      }
    }
    requestRef.current = requestAnimationFrame(update);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    }
    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [mode]);

  const stopAmbient = () => {
    if (ambientNodesRef.current) {
      try { ambientNodesRef.current.source.stop(); } catch(e){}
      try { ambientNodesRef.current.lfo?.stop(); } catch(e){}
      ambientNodesRef.current.source.disconnect();
      ambientNodesRef.current.gain.disconnect();
      ambientNodesRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
      if (interactionCtxRef.current && interactionCtxRef.current.state !== 'closed') {
        interactionCtxRef.current.close().catch(() => {});
      }
      if (ambientCtxRef.current && ambientCtxRef.current.state !== 'closed') {
        ambientCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    stopAmbient();
    if (ambient === AmbientSound.NONE) return;

    if (!ambientCtxRef.current) {
      ambientCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const ctx = ambientCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume();

    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
        let white = Math.random() * 2 - 1;
        if (ambient === AmbientSound.FOREST) {
            data[i] = (lastOut + (0.02 * white)) / 1.02; 
            lastOut = data[i];
            data[i] *= 4.0;
        } else {
            data[i] = white;
        }
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    const filter = ctx.createBiquadFilter();
    const gainNode = ctx.createGain();
    
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(soundVolume * 0.4, ctx.currentTime + 1);

    let lfo: OscillatorNode | undefined;

    if (ambient === AmbientSound.RAIN) {
        filter.type = 'lowpass';
        filter.frequency.value = 1200;
        noiseSource.connect(filter);
        filter.connect(gainNode);
    } else if (ambient === AmbientSound.OCEAN) {
        filter.type = 'lowpass';
        filter.frequency.value = 500; 
        
        lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.15; 

        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 600; 
        
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        noiseSource.connect(filter);
        filter.connect(gainNode);
    } else if (ambient === AmbientSound.FOREST) {
        filter.type = 'lowpass';
        filter.frequency.value = 400;
        
        lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.05; 

        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 200; 
        
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        noiseSource.connect(filter);
        filter.connect(gainNode);
    }

    gainNode.connect(ctx.destination);
    noiseSource.start();

    ambientNodesRef.current = { source: noiseSource, gain: gainNode, filter, lfo };

    return () => {
      if (ambientNodesRef.current) {
        const gn = ambientNodesRef.current.gain;
        try {
          gn.gain.cancelScheduledValues(ctx.currentTime);
          gn.gain.setValueAtTime(gn.gain.value, ctx.currentTime);
          gn.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
        } catch(e) {}
        setTimeout(() => stopAmbient(), 500);
      }
    };
  }, [ambient]);

  useEffect(() => {
    if (ambientNodesRef.current && ambientCtxRef.current) {
      try {
        ambientNodesRef.current.gain.gain.setTargetAtTime(soundVolume * 0.4, ambientCtxRef.current.currentTime, 0.1);
      } catch(e) {}
    }
  }, [soundVolume]);

  const handleInteractionStart = (x: number, y: number) => {
    isMouseDown.current = true;
    mousePos.current = { x, y };
    lastMousePos.current = { x, y };
    
    for (let i = 0; i < Math.floor(15 * intensity); i++) {
      createParticle(x, y);
    }

    const frequencies = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 523.25];
    playHarmonicSound(frequencies[Math.floor(Math.random() * frequencies.length)]);
  };

  const handleInteractionMove = (x: number, y: number) => {
    mousePos.current = { x, y };
  };

  const handleInteractionEnd = () => {
    isMouseDown.current = false;
  };

  const getCoords = (e: React.MouseEvent | React.TouchEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    let clientX, clientY;
    if ('touches' in e && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  return (
    <div className="max-w-6xl mx-auto p-6 select-none">
      <div className="text-center mb-8">
        <h2 className="text-4xl font-black text-purple-900 mb-2 drop-shadow-sm">Sensory Space</h2>
        <p className="text-purple-600 font-bold italic text-lg">Gently explore the patterns of light and sound</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-purple-100/90 ethereal-blur p-6 rounded-[2rem] shadow-xl border border-purple-200">
            <h3 className="text-xl font-black text-purple-900 mb-4 flex items-center gap-2">
              <span>🌈</span> Atmosphere
            </h3>
            <div className="space-y-2 mb-6">
              {[
                { id: SensoryMode.BREATHING, label: 'Deep Breath', icon: '🌬️' },
                { id: SensoryMode.RAIN, label: 'Gentle Rain', icon: '🌧️' },
                { id: SensoryMode.STARS, label: 'Starry Trail', icon: '✨' },
                { id: SensoryMode.FLOW, label: 'Ocean Flow', icon: '🌊' }
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => { setMode(m.id); particles.current = []; }}
                  className={`w-full text-left p-3 rounded-xl transition-all border-2 flex items-center gap-3 ${
                    mode === m.id 
                    ? 'bg-purple-700 text-white border-purple-500 shadow-md scale-105' 
                    : 'bg-white/95 text-purple-900 font-bold border-purple-50 hover:bg-white shadow-sm'
                  }`}
                >
                  <span className="text-xl">{m.icon}</span>
                  <span className="text-xs uppercase font-black">{m.label}</span>
                </button>
              ))}
            </div>

            <h3 className="text-xl font-black text-purple-900 mb-4 flex items-center gap-2">
              <span>🎵</span> Audio Palette
            </h3>
            <div className="grid grid-cols-2 gap-2 mb-6">
              {[
                { id: AudioPalette.CRYSTAL, label: 'Crystal', icon: '💎' },
                { id: AudioPalette.WARM, label: 'Warm', icon: '🧸' },
                { id: AudioPalette.DIGITAL, label: 'Digital', icon: '👾' },
                { id: AudioPalette.ZEN, label: 'Zen', icon: '🎋' }
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPalette(p.id)}
                  className={`p-3 rounded-xl transition-all border-2 flex flex-col items-center gap-1 ${
                    palette === p.id 
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-md' 
                    : 'bg-white text-indigo-400 font-bold border-indigo-50 hover:bg-indigo-50'
                  }`}
                >
                  <span className="text-xl">{p.icon}</span>
                  <span className="text-[10px] uppercase font-black">{p.label}</span>
                </button>
              ))}
            </div>

            <h3 className="text-xl font-black text-purple-900 mb-4 flex items-center gap-2">
              <span>🎧</span> Soundscapes
            </h3>
            <div className="grid grid-cols-2 gap-2 mb-6">
              {[
                { id: AmbientSound.NONE, label: 'Quiet', icon: '🤫' },
                { id: AmbientSound.RAIN, label: 'Rain', icon: '🌧️' },
                { id: AmbientSound.OCEAN, label: 'Ocean', icon: '🌊' },
                { id: AmbientSound.FOREST, label: 'Forest', icon: '🌲' }
              ].map((a) => (
                <button
                  key={a.id}
                  onClick={() => setAmbient(a.id)}
                  className={`p-3 rounded-xl transition-all border-2 flex flex-col items-center gap-1 ${
                    ambient === a.id 
                    ? 'bg-teal-600 text-white border-teal-400 shadow-md' 
                    : 'bg-white text-teal-500 font-bold border-teal-50 hover:bg-teal-50'
                  }`}
                >
                  <span className="text-xl">{a.icon}</span>
                  <span className="text-[10px] uppercase font-black">{a.label}</span>
                </button>
              ))}
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <p className="text-[10px] font-black text-purple-400 uppercase tracking-widest">Speed</p>
                  <span className="text-[10px] font-black text-purple-600">{Math.round(intensity * 100)}%</span>
                </div>
                <input 
                  type="range" min="0.1" max="3.0" step="0.1" value={intensity} 
                  onChange={(e) => setIntensity(parseFloat(e.target.value))}
                  className="w-full h-2 bg-purple-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <p className="text-[10px] font-black text-purple-400 uppercase tracking-widest">Volume</p>
                  <span className="text-[10px] font-black text-purple-600">{Math.round(soundVolume * 100)}%</span>
                </div>
                <input 
                  type="range" min="0" max="1.0" step="0.05" value={soundVolume} 
                  onChange={(e) => setSoundVolume(parseFloat(e.target.value))}
                  className="w-full h-2 bg-indigo-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <p className="text-[10px] font-black text-purple-400 uppercase tracking-widest">Trail Width</p>
                  <span className="text-[10px] font-black text-purple-600">{Math.round(trailWidth * 100)}%</span>
                </div>
                <input 
                  type="range" min="0.1" max="3.0" step="0.1" value={trailWidth} 
                  onChange={(e) => setTrailWidth(parseFloat(e.target.value))}
                  className="w-full h-2 bg-pink-200 rounded-lg appearance-none cursor-pointer accent-pink-600"
                />
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-purple-200">
              <button
                onClick={toggleListening}
                className={`w-full p-4 rounded-2xl transition-all flex items-center justify-center gap-3 font-black text-sm uppercase tracking-widest ${
                  isListening 
                  ? 'bg-red-500 text-white shadow-inner animate-pulse' 
                  : 'bg-indigo-600 text-white shadow-lg'
                }`}
              >
                <span>{isListening ? '🛑 Stop Mic' : '🎤 Listen Mode'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 relative">
          <canvas 
            ref={canvasRef}
            className="w-full h-[500px] md:h-[650px] rounded-[3.5rem] shadow-2xl relative overflow-hidden cursor-crosshair transition-colors duration-1000 border-8 border-white bg-slate-100 touch-none"
            style={{ backgroundColor: `hsla(${hue}, 40%, 92%, 0.9)` }}
            onMouseDown={(e) => { const c = getCoords(e); handleInteractionStart(c.x, c.y); }}
            onMouseMove={(e) => { const c = getCoords(e); handleInteractionMove(c.x, c.y); }}
            onMouseUp={handleInteractionEnd}
            onMouseLeave={handleInteractionEnd}
            onTouchStart={(e) => { const c = getCoords(e); handleInteractionStart(c.x, c.y); }}
            onTouchMove={(e) => { const c = getCoords(e); handleInteractionMove(c.x, c.y); }}
            onTouchEnd={handleInteractionEnd}
            onClick={(e) => { const c = getCoords(e); handleInteractionStart(c.x, c.y); }}
          />
          
          {mode === SensoryMode.BREATHING && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              {/* Enhanced Breathing Rings */}
              <div 
                className="breathing-ring-container relative flex items-center justify-center"
                style={{ width: 'min(450px, 90%)', height: 'min(450px, 90%)' }}
              >
                {/* Layered rings for depth */}
                <div className="breathing-ring ring-outer absolute rounded-full border-[20px] blur-[3px]" />
                <div className="breathing-ring ring-middle absolute rounded-full border-[14px] blur-[1px]" />
                <div className="breathing-ring ring-inner absolute rounded-full border-[10px]" />
                
                {/* Central soft core */}
                <div className="breathing-core absolute rounded-full blur-[50px] opacity-30 bg-indigo-950" style={{ width: '35%', height: '35%' }} />
              </div>

              <div className="mt-8 text-center hidden md:block z-10">
                 <div className="breathing-text-container h-16 flex items-center justify-center">
                    <span className="breathing-label text-slate-900 font-black uppercase tracking-[0.4em] text-3xl md:text-5xl" />
                 </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        /* Enhanced Breathing Animations with pronounced color shift */
        @keyframes breathingAnimation {
          0%, 100% { 
            transform: scale(0.6); 
            opacity: 0.45;
            border-color: #4a044e; /* Deep Plum/Warm Purple for Exhale contraction */
            box-shadow: 0 0 50px rgba(74, 4, 78, 0.3);
          }
          50% { 
            transform: scale(1.1); 
            opacity: 0.9;
            border-color: #1e1b4b; /* Deep Indigo/Cool Blue for Inhale expansion */
            box-shadow: 0 0 80px rgba(30, 27, 75, 0.5);
          }
        }

        @keyframes corePulse {
          0%, 100% { transform: scale(0.5); opacity: 0.3; background-color: #4a044e; }
          50% { transform: scale(1.5); opacity: 0.6; background-color: #1e1b4b; }
        }

        .breathing-ring {
          width: 100%;
          height: 100%;
          animation: breathingAnimation 10s ease-in-out infinite;
        }

        .ring-outer { animation-delay: 0s; }
        .ring-middle { animation-delay: 0.3s; width: 85%; height: 85%; }
        .ring-inner { animation-delay: 0.6s; width: 70%; height: 70%; }

        .breathing-core {
          animation: corePulse 10s ease-in-out infinite;
        }

        .breathing-label::before {
          content: "Inhale";
          animation: textSync 10s ease-in-out infinite;
        }

        @keyframes textSync {
          0%, 15% { content: "Exhale..."; opacity: 0.5; color: #4a044e; }
          40%, 60% { content: "Inhale..."; opacity: 1; color: #1e1b4b; }
          85%, 100% { content: "Exhale..."; opacity: 0.5; color: #4a044e; }
        }

        input[type=range]::-webkit-slider-thumb {
          -webkit-appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: white;
          cursor: pointer;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          border: 3px solid currentColor;
        }
      `}</style>
    </div>
  );
};

export default SensorySpace;
