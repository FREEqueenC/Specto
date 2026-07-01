
import React, { useState, useEffect } from 'react';
import { generateVisualIcon, generateScene, smartSpeak } from '../services/geminiService';

const EMOTIONS = [
  { label: 'Happy', emoji: '😊', color: 'bg-yellow-300', bgPrompt: 'A bright sunny garden with a rainbow, yellow flowers, and soft lavender sky' },
  { label: 'Sad', emoji: '😢', color: 'bg-indigo-300', bgPrompt: 'A gentle misty mountain morning with soft blue and lavender rain clouds' },
  { label: 'Angry', emoji: '😡', color: 'bg-pink-400', bgPrompt: 'Abstract swirls of magenta and sunset orange, energetic yet soft' },
  { label: 'Silly', emoji: '🤪', color: 'bg-green-300', bgPrompt: 'A whimsical floating island with polka dot trees and purple clouds' },
  { label: 'Sleepy', emoji: '😴', color: 'bg-purple-300', bgPrompt: 'A peaceful moonlit night over a calm lavender sea with twinkling stars' },
  { label: 'Scared', emoji: '😨', color: 'bg-fuchsia-300', bgPrompt: 'An enchanted forest with glowing purple lanterns and soft mystical mist' },
];

const EmotionExplorer: React.FC = () => {
  const [targetEmotion, setTargetEmotion] = useState(EMOTIONS[0]);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  
  const [customPrompts, setCustomPrompts] = useState<Record<string, string>>(
    EMOTIONS.reduce((acc, curr) => ({ ...acc, [curr.label]: curr.bgPrompt }), {})
  );

  const startNewRound = async () => {
    setLoading(true);
    setFeedback(null);
    const randomEmotion = EMOTIONS[Math.floor(Math.random() * EMOTIONS.length)];
    setTargetEmotion(randomEmotion);

    const [characterIcon, backgroundArt] = await Promise.all([
      generateVisualIcon(`A friendly cartoon animal feeling very ${randomEmotion.label}`),
      generateScene(customPrompts[randomEmotion.label])
    ]);

    setCurrentImage(characterIcon);
    setBackgroundImage(backgroundArt);
    setLoading(false);
    await smartSpeak(`Can you find the ${randomEmotion.label} face?`);
  };

  const handleSelect = async (emotion: any) => {
    if (loading) return;
    if (emotion.label === targetEmotion.label) {
      setFeedback('Correct!');
      await smartSpeak(`Yes! That is ${targetEmotion.label}!`);
      setTimeout(() => startNewRound(), 2500);
    } else {
      setFeedback('Try again!');
      await smartSpeak(`That looks more like ${emotion.label}. Where is ${targetEmotion.label}?`);
      setTimeout(() => setFeedback(null), 1500);
    }
  };

  const handlePromptChange = (label: string, value: string) => {
    setCustomPrompts(prev => ({ ...prev, [label]: value }));
  };

  useEffect(() => {
    startNewRound();
  }, []);

  return (
    <div className="relative min-h-[calc(100vh-80px)] overflow-hidden select-none touch-manipulation">
      <div 
        className="absolute inset-0 transition-opacity duration-[3000ms] ease-in-out z-0"
        style={{ 
          backgroundImage: backgroundImage ? `url(${backgroundImage})` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(8px) brightness(1.1)',
          opacity: loading ? 0.1 : 0.7
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-purple-100/30 via-white/50 to-pink-100/30 z-1" />

      <div className="relative z-10 max-w-4xl mx-auto p-4 md:p-6 flex flex-col items-center">
        <h2 className="text-3xl md:text-5xl font-black text-purple-950 mb-2 drop-shadow-xl tracking-tight text-center">Feelings Explorer</h2>
        
        <button 
          onClick={() => setShowSettings(!showSettings)}
          className="mb-6 px-6 py-2 bg-white/80 ethereal-blur text-purple-900 font-black rounded-full shadow-md border border-white/80 active:scale-95 transition-all text-sm flex items-center gap-2"
        >
          <span>⚙️</span> {showSettings ? 'Close' : 'Customize'}
        </button>

        {showSettings && (
          <div className="w-full bg-white/95 ethereal-blur rounded-[2rem] shadow-2xl p-6 mb-8 border-4 border-purple-100 max-h-[40vh] overflow-y-auto">
            <h3 className="text-xl font-black text-purple-900 mb-4 text-center">World Editor</h3>
            <div className="space-y-4">
              {EMOTIONS.map((emotion) => (
                <div key={emotion.label} className="space-y-1">
                  <label className="text-xs font-black text-purple-400 uppercase tracking-widest flex items-center gap-2">
                    <span>{emotion.emoji}</span> {emotion.label}
                  </label>
                  <input
                    value={customPrompts[emotion.label]}
                    onChange={(e) => handlePromptChange(emotion.label, e.target.value)}
                    className="w-full bg-white border-2 border-purple-50 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-purple-300 font-medium"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="w-full bg-white/80 ethereal-blur rounded-[2.5rem] shadow-xl p-6 md:p-10 mb-8 flex flex-col items-center border-4 border-white relative min-h-[320px] justify-center">
          {loading ? (
            <div className="flex flex-col items-center justify-center">
              <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-600 mb-4"></div>
              <p className="text-purple-600 font-black text-lg animate-pulse">Making art...</p>
            </div>
          ) : (
            <div className="relative">
              {currentImage && (
                <img 
                  src={currentImage} 
                  alt="Target emotion" 
                  className="w-56 h-56 md:w-72 md:h-72 object-cover rounded-[2rem] border-8 border-white shadow-xl" 
                />
              )}
              {feedback && (
                <div className={`absolute -top-4 -right-4 px-6 py-3 rounded-2xl text-white font-black text-xl shadow-2xl animate-bounce z-20 ${feedback.includes('Correct') ? 'bg-green-400' : 'bg-pink-500'}`}>
                  {feedback}
                </div>
              )}
            </div>
          )}
          {!loading && <p className="mt-8 text-2xl md:text-3xl font-black text-purple-900 text-center">Find the friend!</p>}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 w-full">
          {EMOTIONS.map((emotion) => (
            <button
              key={emotion.label}
              onClick={() => handleSelect(emotion)}
              className={`${emotion.color} p-4 md:p-8 rounded-[2rem] shadow-lg active:scale-95 transition-all flex flex-col items-center border-4 border-white/50 relative overflow-hidden min-h-[120px] md:min-h-[160px] justify-center`}
            >
              <span className="text-5xl md:text-6xl mb-2 drop-shadow-md">{emotion.emoji}</span>
              <span className="text-white font-black text-lg md:text-xl drop-shadow-sm">{emotion.label}</span>
            </button>
          ))}
        </div>
        
        <button 
          onClick={startNewRound}
          disabled={loading}
          className={`mt-10 px-10 py-4 bg-purple-900 text-white rounded-full font-black text-lg shadow-xl active:scale-95 transition-all ${loading ? 'opacity-50' : 'hover:scale-105'}`}
        >
          {loading ? 'Thinking...' : 'New Game'}
        </button>
      </div>
    </div>
  );
};

export default EmotionExplorer;
