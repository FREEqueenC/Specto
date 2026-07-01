
import React, { useState, useEffect, useRef } from 'react';
import { smartSpeak, generateVisualIcon } from '../services/geminiService';

type Theme = 'Bubbles' | 'Space' | 'Nature' | 'Custom';
type GameMode = 'explore' | 'challenge' | 'shopping';
type DisplayLevel = 'Concrete' | 'Representational' | 'Abstract';

interface Bubble {
  id: number;
  x: number;
  y: number;
  val: number;
  size: number;
  vx: number;
  vy: number;
  color: string;
  opacity: number;
  scale: number;
  isPopping: boolean;
  buoyancy: number; 
  driftOffset: number;
  mass: number;
  isDragging: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  targetX?: number;
  targetY?: number;
}

const SENSORY_MAP: Record<number, { hue: number; freq: number; emoji: string }> = {
  1: { hue: 0, freq: 261.63, emoji: '🍎' },
  2: { hue: 30, freq: 293.66, emoji: '🍌' },
  3: { hue: 60, freq: 329.63, emoji: '🥕' },
  4: { hue: 120, freq: 349.23, emoji: '🍇' },
  5: { hue: 180, freq: 392.00, emoji: '🍉' },
  6: { hue: 210, freq: 440.00, emoji: '🥝' },
  7: { hue: 270, freq: 493.88, emoji: '🫐' },
  8: { hue: 300, freq: 523.25, emoji: '🍊' },
  9: { hue: 330, freq: 587.33, emoji: '🍍' },
  10: { hue: 240, freq: 659.25, emoji: '🍒' },
};

const NumeracyNest: React.FC = () => {
  const [theme, setTheme] = useState<Theme>('Bubbles');
  const [customInterest, setCustomInterest] = useState('');
  const [gameMode, setGameMode] = useState<GameMode>('explore');
  const [displayLevel, setDisplayLevel] = useState<DisplayLevel>('Abstract');
  
  const [collectedItems, setCollectedItems] = useState<number[]>([]);
  const [isDarkMode] = useState(() => localStorage.getItem('dark-mode') === 'true');
  const [targetNumber, setTargetNumber] = useState(1);
  const [targetCount, setTargetCount] = useState(3);
  const [shoppingTotal, setShoppingTotal] = useState(0);
  const [shoppingTarget, setShoppingTarget] = useState(5);
  
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [helperImage, setHelperImage] = useState<string | null>(null);
  const [helperLoading, setHelperLoading] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubbles = useRef<Bubble[]>([]);
  const particles = useRef<Particle[]>([]);
  const draggedBubble = useRef<Bubble | null>(null);
  const requestRef = useRef<number>(null);

  const speak = async (text: string) => {
    setIsSpeaking(true);
    await smartSpeak(text);
    setIsSpeaking(false);
  };

  const loadHelper = async () => {
    setHelperLoading(true);
    let prompt = "";
    if (theme === 'Custom' && customInterest) {
      prompt = `A friendly cartoon version of a ${customInterest} designed for a child with autism, gentle eyes, simple shapes, educational style`;
    } else {
      const prompts: Record<Theme, string> = {
        Bubbles: "A friendly cartoon owl with academic cap and glowing nest",
        Space: "A cute astronaut cat floating in a nebula, friendly face",
        Nature: "A tiny gardener mouse with a leaf hat and glowing flower",
        Custom: "A friendly yellow robot teacher with a warm smile",
      };
      prompt = prompts[theme];
    }
    const img = await generateVisualIcon(prompt);
    setHelperImage(img);
    setHelperLoading(false);
  };

  useEffect(() => {
    loadHelper();
  }, [theme]);

  useEffect(() => {
    const welcomeMsg = gameMode === 'shopping' 
      ? "Welcome to the Grocery Store! Let's count coins to buy our snacks."
      : `Welcome to the ${theme} Nest! Let's learn about numbers together.`;
    speak(welcomeMsg);
  }, [gameMode]);

  const playNumberNote = (num: number, isMerge = false) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const { freq } = SENSORY_MAP[Math.min(10, Math.max(1, num))] || { freq: 440 };
      
      osc.type = isMerge ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(isMerge ? 0.25 : 0.1, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (isMerge ? 0.6 : 1.0));
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 1.2);
    } catch (e) {}
  };

  const createParticles = (x: number, y: number, color: string, count = 8) => {
    for (let i = 0; i < count; i++) {
      particles.current.push({
        x, y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        size: Math.random() * 4 + 1,
        color,
        life: 1.0
      });
    }
  };

  const addBubble = (x: number, y: number, initialVal?: number) => {
    if (isCelebrating) return;
    const val = initialVal || Math.floor(Math.random() * 5) + 1;
    const { hue } = SENSORY_MAP[Math.min(10, Math.max(1, val))] || { hue: 200 };
    const color = `hsla(${hue}, 80%, 65%, `;
    
    const size = 55 + (val * 3);
    const newBubble: Bubble = {
      id: Date.now() + Math.random(),
      x, y,
      val,
      size,
      vx: (Math.random() - 0.5) * 3,
      vy: -1 - Math.random() * 1.5,
      color,
      opacity: 1,
      scale: 0,
      isPopping: false,
      buoyancy: 0.02 + (11 - val) * 0.003,
      driftOffset: Math.random() * 10,
      mass: size / 10,
      isDragging: false
    };
    
    bubbles.current.push(newBubble);
    playNumberNote(val);
  };

  const handleMerge = (b1: Bubble, b2: Bubble) => {
    const newVal = Math.min(10, b1.val + b2.val);
    const midX = (b1.x + b2.x) / 2;
    const midY = (b1.y + b2.y) / 2;
    
    b1.isPopping = true;
    b2.isPopping = true;
    
    setTimeout(() => {
      addBubble(midX, midY, newVal);
      playNumberNote(newVal, true);
      speak(`${b1.val} plus ${b2.val} equals ${newVal}!`);
    }, 100);
  };

  const handleCollection = (bubble: Bubble) => {
    if (bubble.isPopping || isCelebrating) return;
    bubble.isPopping = true;
    createParticles(bubble.x, bubble.y, bubble.color);
    playNumberNote(bubble.val, true);

    if (gameMode === 'shopping') {
      const newTotal = shoppingTotal + bubble.val;
      setShoppingTotal(newTotal);
      if (newTotal === shoppingTarget) {
        setIsCelebrating(true);
        speak(`Exactly right! We paid ${shoppingTarget} for our snack. Great shopping!`);
        setTimeout(() => {
          setShoppingTotal(0);
          setShoppingTarget(Math.floor(Math.random() * 8) + 2);
          setIsCelebrating(false);
        }, 5000);
      } else if (newTotal > shoppingTarget) {
        speak(`Oh, that's too much. Let's try to reach exactly ${shoppingTarget}.`);
        setShoppingTotal(0);
      } else {
        speak(`That makes ${newTotal}. We need ${shoppingTarget - newTotal} more!`);
      }
    } else if (gameMode === 'challenge') {
      if (bubble.val === targetNumber) {
        setCollectedItems(prev => {
          const next = [...prev, bubble.val];
          if (next.length >= targetCount) {
            setIsCelebrating(true);
            speak(`Excellent! You found all ${targetCount} of the number ${targetNumber}.`);
            setTimeout(() => {
              setTargetNumber(Math.floor(Math.random() * 9) + 1);
              setCollectedItems([]);
              setIsCelebrating(false);
            }, 4000);
          } else {
            speak(`Got it! That's ${next.length}.`);
          }
          return next;
        });
      } else {
        setFeedback(`Find ${targetNumber}!`);
        speak(`That's ${bubble.val}. Try finding ${targetNumber}.`);
        setTimeout(() => setFeedback(null), 2000);
      }
    } else {
      setCollectedItems(prev => [...prev.slice(-4), bubble.val]);
      speak(`You caught a ${bubble.val}!`);
    }
  };

  const update = (time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Particles
    for (let i = particles.current.length - 1; i >= 0; i--) {
      const p = particles.current[i];
      p.x += p.vx; p.y += p.vy; p.life -= 0.02;
      ctx.beginPath();
      // Clamp radius to 0 to avoid IndexSizeError
      const pRadius = Math.max(0, p.size * p.life);
      ctx.arc(p.x, p.y, pRadius, 0, Math.PI * 2);
      ctx.fillStyle = p.color + Math.max(0, p.life) + ')';
      ctx.fill();
      if (p.life <= 0) particles.current.splice(i, 1);
    }

    const nestY = canvas.height - 130;
    const bList = bubbles.current;

    for (let i = bList.length - 1; i >= 0; i--) {
      const b = bList[i];
      if (!b.isPopping && !b.isDragging) {
        b.vy -= b.buoyancy * 0.15;
        b.vx += Math.sin(time / 1200 + b.driftOffset) * 0.08;
        b.x += b.vx; b.y += b.vy;
        b.vx *= 0.99; b.vy *= 0.99;
        if (b.scale < 1) b.scale += 0.08;

        if (b.x < b.size) { b.x = b.size; b.vx *= -0.6; }
        if (b.x > canvas.width - b.size) { b.x = canvas.width - b.size; b.vx *= -0.6; }
        if (b.y < b.size) { b.y = b.size; b.vy *= -0.6; }
        if (b.y > nestY - b.size) {
          if (b.y > nestY - 25) handleCollection(b);
          else { b.y = nestY - b.size; b.vy *= -0.6; }
        }
      } else if (b.isPopping) {
        b.scale += 0.25; b.opacity -= 0.12;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, b.opacity);
      ctx.shadowBlur = b.isDragging ? 60 : 25;
      ctx.shadowColor = b.color + '0.6)';
      
      const bRadius = Math.max(0, b.size * b.scale);

      // Shape Rendering
      ctx.beginPath();
      if (theme === 'Space') {
        ctx.ellipse(b.x, b.y, bRadius, Math.max(0, b.size * 1.5 * b.scale), 0, 0, Math.PI * 2);
      } else if (theme === 'Nature') {
        ctx.ellipse(b.x, b.y, bRadius, Math.max(0, b.size * 0.8 * b.scale), Math.PI / 4, 0, Math.PI * 2);
      } else if (theme === 'Custom') {
         // Star-like shape for custom
         for (let j = 0; j < 5; j++) {
           ctx.lineTo(b.x + bRadius * Math.cos(j * 4 * Math.PI / 5), b.y + bRadius * Math.sin(j * 4 * Math.PI / 5));
         }
      } else {
        ctx.arc(b.x, b.y, bRadius, 0, Math.PI * 2);
      }
      ctx.fillStyle = b.color + '0.75)';
      ctx.fill();
      
      // Scaffolding Display
      ctx.fillStyle = 'white';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (displayLevel === 'Abstract' || displayLevel === 'Concrete') {
        const text = displayLevel === 'Abstract' ? b.val.toString() : SENSORY_MAP[b.val]?.emoji || '❓';
        ctx.font = `bold ${Math.max(0, b.size * 0.8 * b.scale)}px Quicksand`;
        ctx.fillText(text, b.x, b.y);
      } else {
        // Representational (Dots)
        const dotSize = Math.max(0, (b.size * 0.2) * b.scale);
        const spacing = dotSize * 2.5;
        const rows = Math.ceil(Math.sqrt(b.val));
        const startX = b.x - (spacing * (rows - 1)) / 2;
        const startY = b.y - (spacing * (rows - 1)) / 2;
        for (let k = 0; k < b.val; k++) {
          const row = Math.floor(k / rows);
          const col = k % rows;
          ctx.beginPath();
          ctx.arc(startX + col * spacing, startY + row * spacing, dotSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (b.opacity <= 0) bList.splice(i, 1);
    }

    requestRef.current = requestAnimationFrame(update);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    }
  }, []);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [theme, gameMode, displayLevel, targetNumber, isCelebrating, collectedItems, shoppingTotal]);

  const handleInteraction = (e: React.MouseEvent | React.TouchEvent, type: 'start' | 'move' | 'end') => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = 'touches' in e ? e.touches[0]?.clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0]?.clientY : e.clientY;
    if (clientX === undefined) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    if (type === 'start') {
      let hit = false;
      for (let i = bubbles.current.length - 1; i >= 0; i--) {
        const b = bubbles.current[i];
        if (Math.sqrt((x - b.x)**2 + (y - b.y)**2) < b.size) {
          b.isDragging = true;
          draggedBubble.current = b;
          hit = true; break;
        }
      }
      if (!hit) addBubble(x, y);
    } else if (type === 'move' && draggedBubble.current) {
      draggedBubble.current.x = x;
      draggedBubble.current.y = y;
    } else if (type === 'end' && draggedBubble.current) {
      const db = draggedBubble.current;
      db.isDragging = false;
      for (let i = bubbles.current.length - 1; i >= 0; i--) {
        const other = bubbles.current[i];
        if (other !== db && !other.isPopping) {
          const dist = Math.sqrt((db.x - other.x)**2 + (db.y - other.y)**2);
          if (dist < (db.size + other.size) * 0.8) {
            handleMerge(db, other);
            break;
          }
        }
      }
      draggedBubble.current = null;
    }
  };

  return (
    <div className={`max-w-6xl mx-auto p-4 md:p-6 select-none touch-manipulation min-h-[calc(100vh-80px)] flex flex-col transition-all ${isDarkMode ? 'text-slate-100' : 'text-purple-900'}`}>
      
      {/* Settings Bar */}
      <div className="bg-white/60 ethereal-blur rounded-[2.5rem] p-4 mb-6 shadow-xl border-4 border-white flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(['Bubbles', 'Space', 'Nature', 'Custom'] as Theme[]).map(t => (
            <button
              key={t}
              onClick={() => { setTheme(t); if(t !== 'Custom') setCustomInterest(''); }}
              className={`px-4 py-2 rounded-xl font-black text-xs uppercase transition-all ${theme === t ? 'bg-purple-600 text-white shadow-lg scale-105' : 'bg-white text-purple-400 border border-purple-50 hover:bg-purple-50'}`}
            >
              {t}
            </button>
          ))}
          {theme === 'Custom' && (
            <input 
              value={customInterest}
              onChange={(e) => setCustomInterest(e.target.value)}
              onBlur={loadHelper}
              placeholder="Type an interest..."
              className="px-4 py-2 bg-white border-2 border-purple-100 rounded-xl text-xs font-bold focus:outline-none focus:border-purple-400 w-40"
            />
          )}
        </div>

        <div className="h-10 w-[2px] bg-purple-100 hidden md:block" />

        <div className="flex gap-2">
           {(['Concrete', 'Representational', 'Abstract'] as DisplayLevel[]).map(lvl => (
            <button
              key={lvl}
              onClick={() => setDisplayLevel(lvl)}
              className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase transition-all border-2 ${displayLevel === lvl ? 'bg-indigo-600 text-white border-indigo-400 shadow-md' : 'bg-white text-indigo-300 border-indigo-50 hover:bg-indigo-50'}`}
            >
              {lvl === 'Concrete' ? '🍎 Image' : lvl === 'Representational' ? '● Dots' : '🔢 Number'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 flex-1">
        {/* Helper Card */}
        <div className="lg:col-span-1">
          <div className={`bg-white/90 ethereal-blur rounded-[3rem] shadow-xl p-8 border-4 border-white flex flex-col items-center transition-all ${isSpeaking ? 'ring-8 ring-purple-400/30 scale-105' : ''}`}>
             <div className="relative mb-6">
              {helperLoading ? (
                <div className="w-48 h-48 bg-purple-50 rounded-[3rem] flex items-center justify-center animate-pulse"><div className="w-10 h-10 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin"></div></div>
              ) : (
                <img src={helperImage!} alt="Buddy" className="w-48 h-48 md:w-56 md:h-56 object-cover rounded-[3rem] border-8 border-white shadow-2xl" />
              )}
              {feedback && <div className="absolute -top-4 -right-4 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-lg shadow-xl animate-bounce z-20">{feedback}</div>}
            </div>
            
            <div className="text-center w-full">
              <h3 className="text-2xl font-black text-purple-900 mb-2">{theme === 'Custom' && customInterest ? customInterest : theme} Buddy</h3>
              <div className="bg-purple-50 text-purple-600 font-bold px-4 py-3 rounded-2xl min-h-[100px] flex items-center justify-center text-center italic border border-purple-100 leading-snug">
                {isSpeaking ? "Listen carefully..." : (
                  gameMode === 'shopping' 
                  ? `Pay ${shoppingTarget} for the ${SENSORY_MAP[shoppingTarget]?.emoji || 'snack'}!`
                  : gameMode === 'challenge' 
                    ? `Find ${targetCount} group of ${targetNumber}!` 
                    : "Drag numbers together to add them!"
                )}
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-2 w-full">
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => { setGameMode('explore'); setCollectedItems([]); }} className={`py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${gameMode === 'explore' ? 'bg-purple-600 text-white shadow-lg' : 'bg-slate-100 text-slate-400'}`}>Explore</button>
                <button onClick={() => { setGameMode('challenge'); setTargetNumber(Math.floor(Math.random()*9)+1); setCollectedItems([]); }} className={`py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${gameMode === 'challenge' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-100 text-slate-400'}`}>Groups</button>
              </div>
              <button onClick={() => { setGameMode('shopping'); setShoppingTotal(0); setShoppingTarget(Math.floor(Math.random() * 8) + 2); }} className={`py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${gameMode === 'shopping' ? 'bg-emerald-600 text-white shadow-lg' : 'bg-slate-100 text-slate-400'}`}>🛍️ Shopping Trip</button>
            </div>
          </div>
        </div>

        {/* Canvas Area */}
        <div className="lg:col-span-3 relative h-[600px] md:h-auto min-h-[500px]">
          <canvas 
            ref={canvasRef}
            onMouseDown={(e) => handleInteraction(e, 'start')}
            onMouseMove={(e) => handleInteraction(e, 'move')}
            onMouseUp={(e) => handleInteraction(e, 'end')}
            onTouchStart={(e) => handleInteraction(e, 'start')}
            onTouchMove={(e) => handleInteraction(e, 'move')}
            onTouchEnd={(e) => handleInteraction(e, 'end')}
            className={`w-full h-full rounded-[4rem] shadow-2xl border-8 transition-colors duration-1000 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-indigo-50 border-white'}`}
          />

          {/* Goal Display */}
          {(gameMode === 'challenge' || gameMode === 'shopping') && (
             <div className="absolute top-8 left-8 p-6 bg-white/60 ethereal-blur rounded-[2.5rem] border-4 border-white flex flex-col items-center shadow-lg">
                <p className="text-[10px] font-black uppercase text-indigo-400 mb-2">{gameMode === 'shopping' ? 'Target Price' : 'Goal'}</p>
                <div className="flex items-center gap-4">
                  {gameMode === 'shopping' ? (
                    <div className="flex items-center gap-4">
                       <span className="text-4xl">💰</span>
                       <span className="text-4xl font-black text-emerald-600">{shoppingTarget}</span>
                    </div>
                  ) : (
                    <>
                      <div className="text-4xl font-black text-indigo-900">{targetCount}</div>
                      <div className="text-xl font-bold text-indigo-400">×</div>
                      <div className="w-16 h-16 rounded-full bg-indigo-600 text-white flex items-center justify-center text-3xl font-black shadow-lg">
                        {targetNumber}
                      </div>
                    </>
                  )}
                </div>
             </div>
          )}

          {/* Nest Visual Container */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-[85%] h-32 pointer-events-none">
             <div className={`w-full h-full rounded-[4rem] border-4 border-dashed flex items-center justify-center gap-4 px-10 relative overflow-hidden backdrop-blur-sm transition-colors ${gameMode === 'shopping' ? 'bg-emerald-900/10 border-emerald-300' : 'bg-indigo-900/10 border-indigo-200'}`}>
                <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[10px] font-black uppercase tracking-widest text-indigo-400">
                  {gameMode === 'shopping' ? 'Shopping Register' : 'The Collection Nest'}
                </div>
                {gameMode === 'shopping' ? (
                  <div className="flex items-center gap-6">
                    <div className="text-3xl font-black text-emerald-600">Total Paid: {shoppingTotal}</div>
                    <div className="flex gap-2">
                      {Array.from({length: shoppingTotal}).map((_, i) => (
                        <div key={i} className="w-8 h-8 bg-emerald-500 rounded-full shadow-md animate-bounce" style={{animationDelay: `${i*0.05}s`}} />
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {collectedItems.length === 0 && <div className="text-indigo-300 font-bold italic opacity-40">Drop items here!</div>}
                    {collectedItems.map((val, idx) => (
                      <div key={idx} className="w-16 h-16 rounded-full flex items-center justify-center text-3xl font-black shadow-xl animate-bounce" style={{ backgroundColor: `hsla(${SENSORY_MAP[val]?.hue}, 80%, 60%, 1)`, color: 'white' }}>{val}</div>
                    ))}
                  </>
                )}
             </div>
          </div>
        </div>
      </div>
      
      {/* Number Selection Bar */}
      <div className="mt-8 flex gap-3 flex-wrap justify-center p-6 bg-white/30 rounded-[2.5rem] ethereal-blur border border-white/40 shadow-inner">
        {[1, 2, 3, 4, 5, 10].map(n => (
          <button
            key={n}
            onClick={() => { const canvas = canvasRef.current; if (canvas) addBubble(Math.random() * canvas.width, 100, n); }}
            className={`w-16 h-16 rounded-2xl font-black text-2xl border-4 transition-all active:scale-75 shadow-lg flex items-center justify-center group overflow-hidden relative`}
            style={{ 
              backgroundColor: `hsla(${SENSORY_MAP[n]?.hue}, 80%, 60%, 1)`, 
              borderColor: 'white',
              color: 'white'
            }}
          >
            <span className="relative z-10">{n}</span>
            <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default NumeracyNest;
