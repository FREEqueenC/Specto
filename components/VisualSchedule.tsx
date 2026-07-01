
import React, { useState, useEffect } from 'react';
import { ScheduleItem, RepeatInterval } from '../types';
import { generateVisualIcon, smartSpeak, suggestNextTask } from '../services/geminiService';
import { db, auth } from '../firebase';
import { collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, query, orderBy, getDocs, writeBatch } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface CategoryTheme {
  label: string;
  colorKey: string;
}

const COLOR_THEMES: Record<string, any> = {
  purple: {
    color: 'border-purple-100 bg-white/80',
    darkColor: 'border-purple-900/40 bg-purple-950/20',
    textColor: 'text-purple-600',
    darkTextColor: 'text-purple-300',
    dot: 'bg-purple-400',
    activeClass: 'bg-purple-600 border-purple-400 ring-4 ring-purple-100',
    preview: 'bg-purple-500'
  },
  blue: {
    color: 'border-blue-200 bg-blue-50/50',
    darkColor: 'border-blue-900/40 bg-blue-950/20',
    textColor: 'text-blue-600',
    darkTextColor: 'text-blue-300',
    dot: 'bg-blue-400',
    activeClass: 'bg-blue-600 border-blue-400 ring-4 ring-blue-100',
    preview: 'bg-blue-500'
  },
  orange: {
    color: 'border-orange-200 bg-orange-50/50',
    darkColor: 'border-orange-900/40 bg-orange-950/20',
    textColor: 'text-orange-600',
    darkTextColor: 'text-orange-300',
    dot: 'bg-orange-400',
    activeClass: 'bg-orange-600 border-orange-400 ring-4 ring-orange-100',
    preview: 'bg-orange-500'
  },
  green: {
    color: 'border-green-200 bg-green-50/50',
    darkColor: 'border-green-900/40 bg-green-950/20',
    textColor: 'text-green-600',
    darkTextColor: 'text-green-300',
    dot: 'bg-green-400',
    activeClass: 'bg-green-600 border-green-400 ring-4 ring-green-100',
    preview: 'bg-green-500'
  },
  pink: {
    color: 'border-pink-200 bg-pink-50/50',
    darkColor: 'border-pink-900/40 bg-pink-950/20',
    textColor: 'text-pink-600',
    darkTextColor: 'text-pink-300',
    dot: 'bg-pink-400',
    activeClass: 'bg-pink-600 border-pink-400 ring-4 ring-pink-100',
    preview: 'bg-pink-500'
  },
  yellow: {
    color: 'border-yellow-200 bg-yellow-50/50',
    darkColor: 'border-yellow-900/40 bg-yellow-950/20',
    textColor: 'text-yellow-600',
    darkTextColor: 'text-yellow-300',
    dot: 'bg-yellow-400',
    activeClass: 'bg-yellow-600 border-yellow-400 ring-4 ring-yellow-100',
    preview: 'bg-yellow-500'
  },
  indigo: {
    color: 'border-indigo-200 bg-indigo-50/50',
    darkColor: 'border-indigo-900/40 bg-indigo-950/20',
    textColor: 'text-indigo-600',
    darkTextColor: 'text-indigo-300',
    dot: 'bg-indigo-400',
    activeClass: 'bg-indigo-600 border-indigo-400 ring-4 ring-indigo-100',
    preview: 'bg-indigo-500'
  },
  red: {
    color: 'border-red-200 bg-red-50/50',
    darkColor: 'border-red-900/40 bg-red-950/20',
    textColor: 'text-red-600',
    darkTextColor: 'text-red-300',
    dot: 'bg-red-400',
    activeClass: 'bg-red-600 border-red-400 ring-4 ring-red-100',
    preview: 'bg-red-500'
  }
};

const DEFAULT_CATEGORIES: CategoryTheme[] = [
  { label: 'General', colorKey: 'purple' },
  { label: 'Academics', colorKey: 'blue' },
  { label: 'Chores', colorKey: 'orange' },
  { label: 'Fun', colorKey: 'green' },
  { label: 'Self-Care', colorKey: 'pink' },
];

const REPEAT_OPTIONS = [
  { label: RepeatInterval.NONE, icon: '⏰' },
  { label: RepeatInterval.DAILY, icon: '☀️' },
  { label: RepeatInterval.WEEKLY, icon: '🗓️' },
  { label: RepeatInterval.MONTHLY, icon: '🌕' },
];

const VisualSchedule: React.FC = () => {
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('dark-mode') === 'true');
  const [isComfortMode, setIsComfortMode] = useState(() => localStorage.getItem('comfort-mode') === 'true');
  const [soundTheme, setSoundTheme] = useState<'classic' | 'magic' | 'nature'>('magic');
  const [categories, setCategories] = useState<CategoryTheme[]>(DEFAULT_CATEGORIES);
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [newItemText, setNewItemText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('General');
  const [selectedRepeat, setSelectedRepeat] = useState<RepeatInterval>(RepeatInterval.NONE);
  const [loading, setLoading] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  // Category Manager State
  const [isManagingCategories, setIsManagingCategories] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryTheme | null>(null);
  const [catNameInput, setCatNameInput] = useState('');
  const [catColorInput, setCatColorInput] = useState('purple');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUserId(user ? user.uid : null);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isAuthReady) return;
    if (!userId) {
      setItems([
        { id: '1', title: 'Arrival & Hang Bag', completed: false, time: '8:30 AM', category: 'General', repeatInterval: RepeatInterval.DAILY },
        { id: '2', title: 'Circle Time', completed: false, time: '9:00 AM', category: 'Academics', repeatInterval: RepeatInterval.DAILY },
        { id: '3', title: 'Math Games', completed: false, time: '9:45 AM', category: 'Academics', repeatInterval: RepeatInterval.WEEKLY },
      ]);
      return;
    }

    const userDocRef = doc(db, 'users', userId);
    const unsubscribeUser = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.categories) {
          setCategories(data.categories);
        }
      } else {
        // Initialize user doc
        try {
          setDoc(userDocRef, {
            email: auth.currentUser?.email || '',
            name: auth.currentUser?.displayName || 'User',
            role: 'user',
            categories: DEFAULT_CATEGORIES
          }).catch(err => handleFirestoreError(err, OperationType.CREATE, `users/${userId}`));
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `users/${userId}`);
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${userId}`);
    });

    const itemsRef = collection(db, 'users', userId, 'scheduleItems');
    const q = query(itemsRef, orderBy('order', 'asc'));
    const unsubscribeItems = onSnapshot(q, (snapshot) => {
      const newItems: ScheduleItem[] = [];
      snapshot.forEach((doc) => {
        newItems.push({ id: doc.id, ...doc.data() } as ScheduleItem);
      });
      setItems(newItems);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${userId}/scheduleItems`);
    });

    return () => {
      unsubscribeUser();
      unsubscribeItems();
    };
  }, [userId, isAuthReady]);

  useEffect(() => {
    localStorage.setItem('dark-mode', isDarkMode.toString());
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('comfort-mode', isComfortMode.toString());
  }, [isComfortMode]);

  const playSound = (type: 'add' | 'success' | 'reorder' | 'reset' | 'pop') => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const now = audioCtx.currentTime;

      const createOsc = (freq: number, type: OscillatorType, gainVal: number, duration: number, delay = 0) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + delay);
        gain.gain.setValueAtTime(gainVal, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + duration);
      };

      if (soundTheme === 'classic') {
        switch (type) {
          case 'add':
            createOsc(523.25, 'sine', 0.2, 0.2); // C5
            createOsc(659.25, 'sine', 0.1, 0.2, 0.05); // E5
            break;
          case 'success':
            createOsc(523.25, 'triangle', 0.2, 0.5); // C5
            createOsc(783.99, 'triangle', 0.2, 0.5, 0.1); // G5
            createOsc(1046.50, 'triangle', 0.2, 0.5, 0.2); // C6
            break;
          case 'reorder':
            createOsc(220, 'sine', 0.1, 0.05); // A3
            break;
          case 'reset':
            createOsc(392.00, 'sine', 0.2, 0.4); // G4
            createOsc(261.63, 'sine', 0.2, 0.4, 0.1); // C4
            break;
          case 'pop':
            createOsc(880, 'sine', 0.1, 0.1);
            break;
        }
      } else if (soundTheme === 'magic') {
        switch (type) {
          case 'add':
            [880, 1108.73, 1318.51].forEach((f, i) => createOsc(f, 'sine', 0.1, 0.4, i * 0.03));
            break;
          case 'success':
            for (let i = 0; i < 8; i++) {
              createOsc(880 + (i * 110), 'sine', 0.05, 0.8, i * 0.05);
            }
            break;
          case 'reorder':
            createOsc(440, 'sine', 0.1, 0.1);
            createOsc(880, 'sine', 0.05, 0.1, 0.02);
            break;
          case 'reset':
            for (let i = 5; i >= 0; i--) {
              createOsc(440 + (i * 220), 'sine', 0.05, 0.6, (5 - i) * 0.05);
            }
            break;
          case 'pop':
            createOsc(1500, 'sine', 0.1, 0.15);
            break;
        }
      } else if (soundTheme === 'nature') {
        switch (type) {
          case 'add':
            createOsc(349.23, 'triangle', 0.15, 0.3); // F4
            break;
          case 'success':
            createOsc(523.25, 'sine', 0.2, 0.8);
            createOsc(392.00, 'sine', 0.1, 1.2, 0.1);
            break;
          case 'reorder':
            createOsc(110, 'sine', 0.05, 0.2);
            break;
          case 'reset':
            createOsc(261.63, 'triangle', 0.1, 0.5);
            createOsc(329.63, 'triangle', 0.1, 0.5, 0.2);
            break;
          case 'pop':
            createOsc(200, 'sine', 0.1, 0.2);
            break;
        }
      }
    } catch (e) {}
  };

  const addItem = async () => {
    if (!newItemText.trim()) return;
    setLoading(true);
    const icon = await generateVisualIcon(newItemText);
    const newItemId = Date.now().toString();
    const newItem = {
      title: newItemText,
      completed: false,
      imageUrl: icon || null,
      category: selectedCategory,
      repeatInterval: selectedRepeat !== RepeatInterval.NONE ? selectedRepeat : null,
      order: items.length,
      createdAt: Date.now()
    };
    
    if (userId) {
      try {
        const itemRef = doc(db, 'users', userId, 'scheduleItems', newItemId);
        await setDoc(itemRef, newItem);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${userId}/scheduleItems/${newItemId}`);
      }
    } else {
      setItems([...items, { id: newItemId, ...newItem } as ScheduleItem]);
    }
    
    setNewItemText('');
    setLoading(false);
    playSound('add');
  };

  const handleSuggestTask = async () => {
    setSuggesting(true);
    const suggestion = await suggestNextTask(items.map(i => i.title));
    if (suggestion) {
      setNewItemText(suggestion);
      playSound('pop');
    }
    setSuggesting(false);
  };

  const toggleComplete = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    
    if (!item.completed) playSound('success');
    
    if (userId) {
      try {
        const itemRef = doc(db, 'users', userId, 'scheduleItems', id);
        await updateDoc(itemRef, { completed: !item.completed });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/scheduleItems/${id}`);
      }
    } else {
      setItems(items.map(i => i.id === id ? { ...i, completed: !i.completed } : i));
    }
  };

  const resetToday = async () => {
    if (userId) {
      try {
        const batch = writeBatch(db);
        items.forEach(item => {
          const itemRef = doc(db, 'users', userId, 'scheduleItems', item.id);
          batch.update(itemRef, { completed: false });
        });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/scheduleItems`);
      }
    } else {
      setItems(items.map(item => ({ ...item, completed: false })));
    }
    playSound('reset');
  };

  const cycleRepeat = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    
    const currentIntervals = [RepeatInterval.NONE, RepeatInterval.DAILY, RepeatInterval.WEEKLY, RepeatInterval.MONTHLY];
    const currentIdx = currentIntervals.indexOf(item.repeatInterval || RepeatInterval.NONE);
    const nextIdx = (currentIdx + 1) % currentIntervals.length;
    const nextInterval = currentIntervals[nextIdx];
    const nextVal = nextInterval === RepeatInterval.NONE ? null : nextInterval;
    
    playSound('reorder');
    
    if (userId) {
      try {
        const itemRef = doc(db, 'users', userId, 'scheduleItems', id);
        await updateDoc(itemRef, { repeatInterval: nextVal });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/scheduleItems/${id}`);
      }
    } else {
      setItems(items.map(i => i.id === id ? { ...i, repeatInterval: nextVal as RepeatInterval } : i));
    }
  };

  const moveItem = async (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= items.length) return;
    
    const newList = [...items];
    const temp = newList[index];
    setMovingId(temp.id);
    newList[index] = newList[newIndex];
    newList[newIndex] = temp;
    
    if (userId) {
      try {
        const batch = writeBatch(db);
        newList.forEach((item, idx) => {
          const itemRef = doc(db, 'users', userId, 'scheduleItems', item.id);
          batch.update(itemRef, { order: idx });
        });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/scheduleItems`);
      }
    } else {
      setItems(newList);
    }
    
    playSound('reorder');
    setTimeout(() => setMovingId(null), 600);
  };

  // Category Logic
  const handleSaveCategory = async () => {
    if (!catNameInput.trim()) return;
    
    let newCategories = [...categories];
    if (editingCategory) {
      const oldLabel = editingCategory.label;
      newCategories = categories.map(c => c.label === oldLabel ? { label: catNameInput, colorKey: catColorInput } : c);
      
      if (userId) {
        try {
          const batch = writeBatch(db);
          items.forEach(item => {
            if (item.category === oldLabel) {
              const itemRef = doc(db, 'users', userId, 'scheduleItems', item.id);
              batch.update(itemRef, { category: catNameInput });
            }
          });
          const userRef = doc(db, 'users', userId);
          batch.update(userRef, { categories: newCategories });
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
        }
      } else {
        setCategories(newCategories);
        setItems(items.map(item => item.category === oldLabel ? { ...item, category: catNameInput } : item));
      }
      if (selectedCategory === oldLabel) setSelectedCategory(catNameInput);
    } else {
      newCategories.push({ label: catNameInput, colorKey: catColorInput });
      if (userId) {
        try {
          const userRef = doc(db, 'users', userId);
          await updateDoc(userRef, { categories: newCategories });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
        }
      } else {
        setCategories(newCategories);
      }
    }
    
    setCatNameInput('');
    setEditingCategory(null);
    playSound('pop');
  };

  const handleDeleteCategory = async (label: string) => {
    if (categories.length <= 1) return;
    
    const newCategories = categories.filter(c => c.label !== label);
    const fallbackCategory = newCategories[0].label;
    
    if (userId) {
      try {
        const batch = writeBatch(db);
        items.forEach(item => {
          if (item.category === label) {
            const itemRef = doc(db, 'users', userId, 'scheduleItems', item.id);
            batch.update(itemRef, { category: fallbackCategory });
          }
        });
        const userRef = doc(db, 'users', userId);
        batch.update(userRef, { categories: newCategories });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
      }
    } else {
      setCategories(newCategories);
      setItems(items.map(item => item.category === label ? { ...item, category: fallbackCategory } : item));
    }
    
    if (selectedCategory === label) setSelectedCategory(fallbackCategory);
    playSound('reorder');
  };

  const getCategoryStyles = (categoryName?: string) => {
    const cat = categories.find(c => c.label === categoryName) || categories[0];
    return COLOR_THEMES[cat.colorKey] || COLOR_THEMES.purple;
  };

  const speakItem = async (title: string) => {
    await smartSpeak(title);
  };

  return (
    <div className={`transition-all duration-700 min-h-[calc(100vh-80px)] relative ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-transparent'}`}>
      {/* Comfort Mode Overlay */}
      {isComfortMode && (
        <div className="fixed inset-0 pointer-events-none bg-orange-400/10 mix-blend-multiply z-[60]" />
      )}
      
      <div className="max-w-4xl mx-auto p-4 md:p-6 select-none touch-manipulation relative z-10">
        <style>{`
          @keyframes success-pop {
            0% { transform: scale(1); }
            50% { transform: scale(1.03); }
            100% { transform: scale(1); }
          }
          @keyframes move-pulse {
            0% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0.4); }
            70% { box-shadow: 0 0 0 15px rgba(139, 92, 246, 0); }
            100% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0); }
          }
          .animate-success { animation: success-pop 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
          .animate-move { animation: move-pulse 0.6s ease-out; }
          .completed-glow { box-shadow: 0 0 20px rgba(74, 222, 128, 0.2); }
        `}</style>
        
        <div className="flex justify-between items-start mb-6">
          <div className="flex-1 text-center md:text-left">
            <h2 className={`text-3xl md:text-4xl font-black mb-2 drop-shadow-sm transition-colors ${isDarkMode ? 'text-indigo-300' : 'text-purple-900'}`}>Daily Schedule</h2>
            <p className={`font-semibold italic transition-colors ${isDarkMode ? 'text-indigo-400' : 'text-purple-500'}`}>Tap your tasks as you finish them!</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className={`flex rounded-xl overflow-hidden border-2 shadow-sm ${isDarkMode ? 'border-slate-800 bg-slate-900' : 'border-purple-100 bg-white'}`}>
              {(['classic', 'magic', 'nature'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => { setSoundTheme(t); playSound('pop'); }}
                  className={`px-3 py-2 text-[10px] font-black uppercase tracking-widest transition-all active:scale-90 ${soundTheme === t ? 'bg-purple-600 text-white shadow-inner' : 'text-purple-300 hover:bg-purple-50'}`}
                >
                  {t === 'classic' ? '🔔' : t === 'magic' ? '✨' : '🍃'}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setIsComfortMode(!isComfortMode)}
                title="Comfort Mode (Blue Light Filter)"
                className={`p-4 rounded-2xl border-2 transition-all active:scale-90 shadow-lg ${
                  isComfortMode ? 'bg-orange-500 border-orange-400 text-white' : (isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-white border-purple-200 text-orange-400')
                }`}
              >
                <span className="text-2xl">👓</span>
              </button>
              <button 
                onClick={() => setIsDarkMode(!isDarkMode)}
                title="Dark Mode Toggle"
                className={`p-4 rounded-2xl border-2 transition-all active:scale-90 shadow-lg ${
                  isDarkMode ? 'bg-slate-800 border-indigo-500 text-indigo-300' : 'bg-white border-purple-200 text-purple-600'
                }`}
              >
                <span className="text-2xl">{isDarkMode ? '☀️' : '🌙'}</span>
              </button>
            </div>
          </div>
        </div>
        
        {/* ADD TASK SECTION */}
        <div className={`${isDarkMode ? 'bg-slate-900/60' : 'bg-white/60'} transition-all duration-500 ethereal-blur rounded-[2.5rem] shadow-xl p-6 mb-10 border ${isDarkMode ? 'border-slate-800' : 'border-white/50'}`}>
          <div className="flex flex-col gap-5">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                className={`flex-1 rounded-2xl px-5 py-4 focus:outline-none text-lg font-bold placeholder:text-slate-400 transition-all shadow-inner border-2 ${
                  isDarkMode ? 'bg-slate-800 border-slate-700 text-white focus:border-indigo-500' : 'bg-white/80 border-purple-50 text-slate-900 focus:border-purple-300'
                }`}
                placeholder="Add a task..."
                value={newItemText}
                onChange={(e) => setNewItemText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addItem()}
              />
              <button
                onClick={addItem}
                disabled={loading}
                className={`px-8 py-4 rounded-2xl font-black text-lg shadow-lg transition active:scale-90 min-h-[64px] ${
                  isDarkMode ? 'bg-indigo-600 hover:bg-indigo-500 text-white' : 'bg-purple-600 hover:bg-purple-700 text-white'
                } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {loading ? '...' : 'Add'}
              </button>
              <button
                onClick={handleSuggestTask}
                disabled={suggesting}
                className={`px-4 py-4 rounded-2xl font-black text-lg shadow-lg transition active:scale-90 min-h-[64px] ${
                  isDarkMode ? 'bg-slate-700 hover:bg-slate-600 text-indigo-300' : 'bg-purple-100 hover:bg-purple-200 text-purple-600'
                } ${suggesting ? 'opacity-50 cursor-not-allowed animate-pulse' : ''}`}
                title="AI Suggestion"
              >
                ✨
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-3 ml-1">
                  <p className={`text-xs font-black uppercase tracking-widest ${isDarkMode ? 'text-indigo-400' : 'text-purple-300'}`}>Category</p>
                  <button 
                    onClick={() => setIsManagingCategories(true)}
                    className="text-[10px] font-black uppercase tracking-widest text-indigo-500 hover:underline flex items-center gap-1"
                  >
                    <span>⚙️</span> Manage
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {categories.map(cat => {
                    const isSelected = selectedCategory === cat.label;
                    const style = COLOR_THEMES[cat.colorKey] || COLOR_THEMES.purple;
                    return (
                      <button
                        key={cat.label}
                        onClick={() => setSelectedCategory(cat.label)}
                        className={`px-5 py-3 rounded-2xl text-sm font-black transition-all border-2 min-w-[90px] flex items-center justify-center gap-2 active:scale-90 ${
                          isSelected 
                          ? `${style.activeClass} text-white shadow-md scale-105` 
                          : (isDarkMode ? 'bg-slate-800 text-slate-400 border-slate-700 hover:border-indigo-500/30' : 'bg-white/80 text-purple-400 border-purple-50 hover:bg-white shadow-sm')
                        }`}
                      >
                        {isSelected && <span className="w-2 h-2 rounded-full bg-white animate-pulse" />}
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className={`text-xs font-black uppercase tracking-widest mb-3 ml-1 ${isDarkMode ? 'text-indigo-400' : 'text-purple-300'}`}>Repeat</p>
                <div className="flex flex-wrap gap-2">
                  {REPEAT_OPTIONS.map(opt => (
                    <button
                      key={opt.label}
                      onClick={() => setSelectedRepeat(opt.label as RepeatInterval)}
                      className={`px-5 py-3 rounded-2xl text-sm font-black transition-all border-2 flex items-center gap-2 active:scale-90 ${
                        selectedRepeat === opt.label 
                        ? (isDarkMode ? 'bg-indigo-600 text-white border-indigo-400 shadow-md scale-105 ring-4 ring-indigo-900/30' : 'bg-indigo-600 text-white border-indigo-400 shadow-md scale-105 ring-4 ring-indigo-100') 
                        : (isDarkMode ? 'bg-slate-800 text-slate-400 border-slate-700 hover:border-indigo-500/30' : 'bg-white/80 text-indigo-400 border-indigo-50 hover:bg-white shadow-sm')
                      }`}
                    >
                      <span className="text-xl">{opt.icon}</span>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CATEGORY MANAGER MODAL */}
        {isManagingCategories && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md">
            <div className={`w-full max-w-md p-8 rounded-[3rem] shadow-2xl border-4 ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-purple-100'}`}>
              <div className="flex justify-between items-center mb-6">
                <h3 className={`text-2xl font-black ${isDarkMode ? 'text-indigo-300' : 'text-purple-900'}`}>Categories</h3>
                <button onClick={() => { setIsManagingCategories(false); setEditingCategory(null); }} className="p-2 text-purple-400 text-2xl hover:scale-110 transition-transform">✕</button>
              </div>

              <div className="space-y-4 mb-8 max-h-[40vh] overflow-y-auto px-1 custom-scrollbar">
                {categories.map(cat => (
                  <div key={cat.label} className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-colors ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-purple-50 border-white'}`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-4 h-4 rounded-full ${COLOR_THEMES[cat.colorKey].preview}`} />
                      <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{cat.label}</span>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => { setEditingCategory(cat); setCatNameInput(cat.label); setCatColorInput(cat.colorKey); }}
                        className={`p-2 rounded-lg text-xs font-black transition-all active:scale-95 ${isDarkMode ? 'bg-indigo-900 text-indigo-300' : 'bg-indigo-100 text-indigo-600'}`}
                      >
                        Edit
                      </button>
                      {cat.label !== 'General' && (
                        <button 
                          onClick={() => handleDeleteCategory(cat.label)}
                          className={`p-2 rounded-lg text-xs font-black transition-all active:scale-95 ${isDarkMode ? 'bg-red-900 text-red-300' : 'bg-red-100 text-red-600'}`}
                        >
                          Del
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className={`p-6 rounded-3xl border-2 transition-colors ${isDarkMode ? 'bg-slate-800 border-indigo-900' : 'bg-indigo-50 border-white'}`}>
                <p className={`text-[10px] font-black uppercase tracking-widest mb-3 ${isDarkMode ? 'text-indigo-400' : 'text-indigo-400'}`}>{editingCategory ? 'Edit Category' : 'New Category'}</p>
                <input 
                  value={catNameInput}
                  onChange={(e) => setCatNameInput(e.target.value)}
                  placeholder="Category Name..."
                  className={`w-full mb-4 px-4 py-3 rounded-xl border-2 font-bold focus:outline-none focus:border-indigo-400 ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-indigo-100'}`}
                />
                <div className="flex flex-wrap gap-2 mb-6">
                  {Object.keys(COLOR_THEMES).map(ck => (
                    <button
                      key={ck}
                      onClick={() => setCatColorInput(ck)}
                      className={`w-10 h-10 rounded-xl border-4 transition-all ${catColorInput === ck ? (isDarkMode ? 'border-indigo-400 scale-125 shadow-lg' : 'border-white scale-125 shadow-lg') : 'border-transparent opacity-60'} ${COLOR_THEMES[ck].preview}`}
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                   <button 
                    onClick={handleSaveCategory}
                    className={`flex-1 py-3 rounded-xl font-black shadow-lg transition-all active:scale-95 ${isDarkMode ? 'bg-indigo-600 hover:bg-indigo-500 text-white' : 'bg-indigo-600 text-white'}`}
                  >
                    {editingCategory ? 'Update' : 'Create'}
                  </button>
                  {editingCategory && (
                    <button 
                      onClick={() => { setEditingCategory(null); setCatNameInput(''); }}
                      className={`px-4 py-3 rounded-xl font-black shadow-lg transition-all active:scale-95 ${isDarkMode ? 'bg-slate-600 text-slate-200' : 'bg-slate-400 text-white'}`}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-center mb-8">
          <button 
            onClick={resetToday}
            className={`px-10 py-4 rounded-[1.5rem] font-black text-sm uppercase tracking-[0.2em] transition-all shadow-md active:scale-90 border-2 flex items-center gap-3 ${
              isDarkMode ? 'bg-amber-900/20 border-amber-700/50 text-amber-300 hover:bg-amber-900/40' : 'bg-amber-50 border-amber-100 text-amber-600 hover:bg-amber-100'
            }`}
          >
            <span>✨</span> Reset Today's Tasks
          </button>
        </div>

        {/* TASK LIST */}
        <div className="space-y-6">
          {items.map((item, index) => {
            const style = getCategoryStyles(item.category);
            const isMoving = movingId === item.id;
            
            return (
              <div 
                key={item.id}
                className={`task-card flex items-center p-3 md:p-5 rounded-[2.5rem] border-4 transition-all duration-300 ease-out group relative overflow-hidden ${
                  item.completed 
                    ? (isDarkMode ? 'bg-slate-900/90 border-green-900/50 shadow-md completed-glow animate-success opacity-75' : 'bg-white/90 ethereal-blur border-green-100 shadow-md completed-glow animate-success opacity-75')
                    : (isDarkMode ? `${style.darkColor} shadow-md` : `${style.color} shadow-md`)
                } ${isMoving ? 'animate-move z-20 scale-[1.02]' : ''}`}
              >
                <div className="flex flex-col gap-2 mr-2 md:mr-4">
                  <button 
                    onClick={() => moveItem(index, 'up')}
                    disabled={index === 0}
                    className={`w-14 h-14 md:w-16 md:h-16 flex items-center justify-center rounded-2xl disabled:opacity-10 transition-all active:scale-75 active:bg-purple-500/20 ${isDarkMode ? 'bg-slate-700/50 hover:bg-slate-700' : 'bg-white/40 hover:bg-white/80'}`}
                  >
                    <svg className={`w-8 h-8 ${isDarkMode ? 'text-indigo-400' : 'text-purple-600'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 15l7-7 7 7" />
                    </svg>
                  </button>
                  <button 
                    onClick={() => moveItem(index, 'down')}
                    disabled={index === items.length - 1}
                    className={`w-14 h-14 md:w-16 md:h-16 flex items-center justify-center rounded-2xl disabled:opacity-10 transition-all active:scale-75 active:bg-purple-500/20 ${isDarkMode ? 'bg-slate-700/50 hover:bg-slate-700' : 'bg-white/40 hover:bg-white/80'}`}
                  >
                    <svg className={`w-8 h-8 ${isDarkMode ? 'text-indigo-400' : 'text-purple-600'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                </div>

                <div 
                  className="flex-1 flex items-center cursor-pointer min-h-[100px] active:opacity-70 transition-opacity"
                  onClick={() => toggleComplete(item.id)}
                >
                  <div className={`w-20 h-20 md:w-24 md:h-24 rounded-[2rem] overflow-hidden flex items-center justify-center shrink-0 border-2 shadow-inner transition-colors ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-white/50'}`}>
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-4xl">📌</span>
                    )}
                  </div>
                  <div className="ml-4 md:ml-6 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                      <span className={`text-[11px] font-black uppercase tracking-[0.15em] transition-colors ${isDarkMode ? style.darkTextColor : style.textColor}`}>
                        {item.category || 'General'}
                      </span>
                      
                      <button
                        onClick={(e) => { e.stopPropagation(); cycleRepeat(item.id); }}
                        className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border flex items-center gap-1.5 transition-all active:scale-90 hover:scale-105 ${
                          item.repeatInterval 
                          ? (isDarkMode ? 'bg-indigo-900/60 text-indigo-300 border-indigo-700' : 'bg-indigo-100 text-indigo-600 border-indigo-200')
                          : (isDarkMode ? 'bg-slate-900/40 text-slate-500 border-slate-700' : 'bg-slate-50 text-slate-400 border-slate-100')
                        }`}
                      >
                         <span>{item.repeatInterval ? '🔄' : '➕'}</span> 
                         {item.repeatInterval || 'Repeat'}
                      </button>
                    </div>
                    <h3 className={`text-xl md:text-2xl font-black tracking-tight leading-tight transition-colors ${
                      item.completed 
                        ? (isDarkMode ? 'text-slate-600 line-through' : 'text-purple-300 line-through') 
                        : (isDarkMode ? 'text-slate-100' : 'text-slate-800')
                    }`}>
                      {item.title}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-3 md:gap-4 ml-2">
                  <button 
                    onClick={(e) => { e.stopPropagation(); speakItem(item.title); }}
                    className={`w-14 h-14 md:w-16 md:h-16 flex items-center justify-center rounded-2xl transition-all text-3xl shadow-sm active:scale-90 ${
                      item.completed 
                        ? (isDarkMode ? 'bg-green-950 text-green-500' : 'bg-green-50 text-green-500') 
                        : (isDarkMode ? 'bg-slate-700 text-indigo-300' : 'bg-white text-purple-500 border border-purple-50')
                    }`}
                  >
                    🔊
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleComplete(item.id); }}
                    className={`w-16 h-16 md:w-20 md:h-20 rounded-[1.5rem] md:rounded-[2rem] border-4 flex items-center justify-center transition-all transform active:scale-75 ${
                      item.completed 
                        ? 'bg-green-400 border-green-300 text-white shadow-lg scale-110' 
                        : (isDarkMode ? 'bg-slate-900 border-slate-700 text-transparent shadow-inner' : 'bg-white border-purple-50 text-transparent shadow-inner')
                    }`}
                  >
                    <span className="text-3xl md:text-4xl font-black">
                      {item.completed ? '✓' : ''}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default VisualSchedule;
