
import React, { useState, useEffect } from 'react';
import { AppView } from './types';
import VisualSchedule from './components/VisualSchedule';
import EmotionExplorer from './components/EmotionExplorer';
import SensorySpace from './components/SensorySpace';
import NumeracyNest from './components/NumeracyNest';
import SpectrumAssessment from './components/SpectrumAssessment';
import { auth, loginWithGoogle, logout } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const renderContent = () => {
    switch (currentView) {
      case AppView.VISUAL_SCHEDULE:
        return <VisualSchedule />;
      case AppView.EMOTION_EXPLORER:
        return <EmotionExplorer />;
      case AppView.SENSORY_SPACE:
        return <SensorySpace />;
      case AppView.EARLY_NUMERACY:
        return <NumeracyNest />;
      case AppView.SPECTRUM_ASSESSMENT:
        return <SpectrumAssessment />;
      case AppView.DASHBOARD:
      default:
        return (
          <div className="max-w-6xl mx-auto px-6 py-12">
            <header className="text-center mb-16 animate-fade-in">
              <h1 className="text-6xl font-black text-purple-900 mb-4 tracking-tight drop-shadow-sm">specto</h1>
              <p className="text-xl text-purple-600 font-semibold italic">Accessible learning for every amazing mind</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <div 
                onClick={() => setCurrentView(AppView.VISUAL_SCHEDULE)}
                className="bg-white/70 ethereal-blur p-8 rounded-[2.5rem] shadow-xl hover:shadow-2xl transition-all cursor-pointer border-t-8 border-purple-400 group border-l border-r border-b border-white/40"
              >
                <div className="text-6xl mb-6 group-hover:scale-110 transition-transform drop-shadow-lg">📅</div>
                <h3 className="text-2xl font-bold text-slate-800 mb-2">Visual Schedule</h3>
                <p className="text-slate-600 leading-relaxed">Picture-based daily routines with AI icons.</p>
              </div>

              <div 
                onClick={() => setCurrentView(AppView.EMOTION_EXPLORER)}
                className="bg-white/70 ethereal-blur p-8 rounded-[2.5rem] shadow-xl hover:shadow-2xl transition-all cursor-pointer border-t-8 border-pink-300 group border-l border-r border-b border-white/40"
              >
                <div className="text-6xl mb-6 group-hover:scale-110 transition-transform drop-shadow-lg">🎭</div>
                <h3 className="text-2xl font-bold text-slate-800 mb-2">Emotion Explorer</h3>
                <p className="text-slate-600 leading-relaxed">Interactive game to identify feelings.</p>
              </div>

              <div 
                onClick={() => setCurrentView(AppView.EARLY_NUMERACY)}
                className="bg-white/70 ethereal-blur p-8 rounded-[2.5rem] shadow-xl hover:shadow-2xl transition-all cursor-pointer border-t-8 border-amber-300 group border-l border-r border-b border-white/40"
              >
                <div className="text-6xl mb-6 group-hover:scale-110 transition-transform drop-shadow-lg">🔢</div>
                <h3 className="text-2xl font-bold text-slate-800 mb-2">Numeracy Nest</h3>
                <p className="text-slate-600 leading-relaxed">Counting and math through light and sound.</p>
              </div>

              <div 
                onClick={() => setCurrentView(AppView.SENSORY_SPACE)}
                className="bg-white/70 ethereal-blur p-8 rounded-[2.5rem] shadow-xl hover:shadow-2xl transition-all cursor-pointer border-t-8 border-blue-300 group border-l border-r border-b border-white/40"
              >
                <div className="text-6xl mb-6 group-hover:scale-110 transition-transform drop-shadow-lg">🌈</div>
                <h3 className="text-2xl font-bold text-slate-800 mb-2">Sensory Space</h3>
                <p className="text-slate-600 leading-relaxed">A calming, visual environment for breaks.</p>
              </div>

              <div 
                onClick={() => setCurrentView(AppView.SPECTRUM_ASSESSMENT)}
                className="bg-white/70 ethereal-blur p-8 rounded-[2.5rem] shadow-xl hover:shadow-2xl transition-all cursor-pointer border-t-8 border-emerald-300 group border-l border-r border-b border-white/40"
              >
                <div className="text-6xl mb-6 group-hover:scale-110 transition-transform drop-shadow-lg">🎡</div>
                <h3 className="text-2xl font-bold text-slate-800 mb-2">Spectrum Wheel</h3>
                <p className="text-slate-600 leading-relaxed">Assess and visualize your autism spectrum profile.</p>
              </div>
            </div>
            
            <div className="mt-16 bg-gradient-to-br from-purple-900 via-indigo-900 to-purple-800 text-white p-10 rounded-[3rem] shadow-2xl relative overflow-hidden border border-white/10">
               <div className="relative z-10">
                 <h2 className="text-3xl font-bold mb-4">Specialist Toolkit</h2>
                 <p className="text-purple-100 mb-6 max-w-2xl text-lg leading-relaxed">
                   specto utilizes Gemini's multimodal power to create instant, personalized curriculum materials. 
                   Empower your students with visual cues and sensory-friendly interactions designed for their unique growth.
                 </p>
               </div>
               <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl animate-pulse"></div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Top Nav */}
      <nav className="bg-white/60 ethereal-blur border-b border-purple-100 px-6 py-4 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div 
            className="flex items-center gap-2 cursor-pointer" 
            onClick={() => setCurrentView(AppView.DASHBOARD)}
          >
            <div className="w-10 h-10 bg-gradient-to-tr from-purple-600 to-indigo-500 rounded-xl flex items-center justify-center text-white font-bold text-2xl shadow-lg transform rotate-3">S</div>
            <span className="text-2xl font-black text-purple-900 tracking-tight hidden sm:inline">specto</span>
          </div>
          
          <div className="flex gap-4">
             {user ? (
               <div className="flex items-center gap-4">
                 <span className="text-sm font-bold text-purple-800 hidden md:inline">{user.displayName}</span>
                 <button 
                   onClick={logout}
                   className="px-4 py-2 bg-purple-100 text-purple-600 font-bold hover:bg-purple-200 rounded-full transition shadow-sm border border-purple-200"
                 >
                   Sign Out
                 </button>
               </div>
             ) : (
               <button 
                 onClick={loginWithGoogle}
                 className="px-6 py-2 bg-purple-600 text-white font-bold hover:bg-purple-700 rounded-full transition shadow-sm border border-purple-700"
               >
                 Sign In
               </button>
             )}
             {currentView !== AppView.DASHBOARD && (
               <button 
                 onClick={() => setCurrentView(AppView.DASHBOARD)}
                 className="px-6 py-2 bg-white/80 text-purple-600 font-bold hover:bg-purple-50 rounded-full transition shadow-sm border border-purple-100"
               >
                 ← Dashboard
               </button>
             )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main>
        {renderContent()}
      </main>

      {/* Persistent Bottom Controls */}
      {currentView !== AppView.DASHBOARD && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 flex gap-4 bg-white/40 ethereal-blur p-2.5 rounded-[2rem] shadow-2xl border border-white/50 z-50">
           <button 
             onClick={() => setCurrentView(AppView.VISUAL_SCHEDULE)}
             className={`p-5 rounded-2xl transition-all ${currentView === AppView.VISUAL_SCHEDULE ? 'bg-purple-600 text-white scale-110 shadow-lg' : 'bg-white/50 text-purple-300 hover:bg-white/80'}`}
             title="Schedule"
           >
             📅
           </button>
           <button 
             onClick={() => setCurrentView(AppView.EMOTION_EXPLORER)}
             className={`p-5 rounded-2xl transition-all ${currentView === AppView.EMOTION_EXPLORER ? 'bg-pink-500 text-white scale-110 shadow-lg' : 'bg-white/50 text-pink-200 hover:bg-white/80'}`}
             title="Emotions"
           >
             🎭
           </button>
           <button 
             onClick={() => setCurrentView(AppView.EARLY_NUMERACY)}
             className={`p-5 rounded-2xl transition-all ${currentView === AppView.EARLY_NUMERACY ? 'bg-amber-500 text-white scale-110 shadow-lg' : 'bg-white/50 text-amber-200 hover:bg-white/80'}`}
             title="Numeracy"
           >
             🔢
           </button>
           <button 
             onClick={() => setCurrentView(AppView.SENSORY_SPACE)}
             className={`p-5 rounded-2xl transition-all ${currentView === AppView.SENSORY_SPACE ? 'bg-indigo-500 text-white scale-110 shadow-lg' : 'bg-white/50 text-indigo-200 hover:bg-white/80'}`}
             title="Sensory"
           >
             🌈
           </button>
           <button 
             onClick={() => setCurrentView(AppView.SPECTRUM_ASSESSMENT)}
             className={`p-5 rounded-2xl transition-all ${currentView === AppView.SPECTRUM_ASSESSMENT ? 'bg-emerald-500 text-white scale-110 shadow-lg' : 'bg-white/50 text-emerald-200 hover:bg-white/80'}`}
             title="Spectrum Wheel"
           >
             🎡
           </button>
        </div>
      )}
    </div>
  );
};

export default App;
