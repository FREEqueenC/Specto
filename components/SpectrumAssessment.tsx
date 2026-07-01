import React, { useState, useMemo } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { CHILD_QUESTIONS, TEEN_QUESTIONS, ADULT_QUESTIONS, Question } from '../data/assessmentQuestions';

interface Aspect {
  id: string;
  name: string;
  description: string;
  color: string;
}

const AUTISM_ASPECTS: Aspect[] = [
  { id: 'social', name: 'Social Communication', description: 'Differences in understanding social cues, literal thinking, and conversational reciprocity.', color: '#8b5cf6' },
  { id: 'sensory', name: 'Sensory Processing', description: 'Hyper- or hypo-reactivity to sensory input (sounds, lights, textures).', color: '#ec4899' },
  { id: 'routine', name: 'Need for Routine', description: 'Insistence on sameness, inflexible adherence to routines, and distress at small changes.', color: '#f59e0b' },
  { id: 'interests', name: 'Special Interests', description: 'Highly restricted, fixated interests that are abnormal in intensity or focus.', color: '#10b981' },
  { id: 'repetitive', name: 'Repetitive Behaviors', description: 'Stereotyped or repetitive motor movements, use of objects, or speech (stimming).', color: '#3b82f6' },
  { id: 'executive', name: 'Executive Function', description: 'Challenges with planning, organizing, task initiation, and shifting attention.', color: '#6366f1' },
  { id: 'regulation', name: 'Emotional Regulation', description: 'Differences in identifying, processing, and regulating emotions.', color: '#f43f5e' },
  { id: 'perception', name: 'Perception & Focus', description: 'Bottom-up processing, strong attention to detail, and differing processing speeds.', color: '#14b8a6' },
];

const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 200, g: 200, b: 200 };
};

type ViewMode = 'manual' | 'select_age' | 'taking_test';
type AgeGroup = 'child' | 'teen' | 'adult';

const SpectrumAssessment: React.FC = () => {
  const [scores, setScores] = useState<Record<string, number>>(
    AUTISM_ASPECTS.reduce((acc, aspect) => ({ ...acc, [aspect.id]: 0 }), {})
  );

  const [activeAspect, setActiveAspect] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('manual');
  const [ageGroup, setAgeGroup] = useState<AgeGroup | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [testScores, setTestScores] = useState<Record<string, number>>({});

  const handleScoreChange = (id: string, value: number) => {
    setScores(prev => ({ ...prev, [id]: value }));
  };

  const currentQuestions = useMemo(() => {
    if (ageGroup === 'child') return CHILD_QUESTIONS;
    if (ageGroup === 'teen') return TEEN_QUESTIONS;
    if (ageGroup === 'adult') return ADULT_QUESTIONS;
    return [];
  }, [ageGroup]);

  const startTest = (age: AgeGroup) => {
    setAgeGroup(age);
    setCurrentQuestionIndex(0);
    setTestScores(AUTISM_ASPECTS.reduce((acc, aspect) => ({ ...acc, [aspect.id]: 0 }), {}));
    setViewMode('taking_test');
  };

  const answerQuestion = (value: number) => {
    const question = currentQuestions[currentQuestionIndex];
    setTestScores(prev => ({
      ...prev,
      [question.aspectId]: prev[question.aspectId] + value
    }));

    if (currentQuestionIndex < currentQuestions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      // Finish test
      // Each aspect has 2 questions, max score per question is 5 (0-5 scale). So max aspect score is 10.
      setScores(testScores);
      // Ensure the last answer is added before applying scores
      setScores(prev => ({
        ...testScores,
        [question.aspectId]: testScores[question.aspectId] + value
      }));
      setViewMode('manual');
    }
  };

  const chartData = AUTISM_ASPECTS.map(aspect => ({
    subject: aspect.name,
    A: scores[aspect.id],
    fullMark: 10,
    color: aspect.color,
  }));

  const activeDescription = activeAspect 
    ? AUTISM_ASPECTS.find(a => a.id === activeAspect)?.description 
    : 'Hover or tap an aspect to learn more.';

  const mixedColor = useMemo(() => {
    let totalScore = 0;
    let r = 0, g = 0, b = 0;
    Object.entries(scores).forEach(([id, score]) => {
      const aspect = AUTISM_ASPECTS.find(a => a.id === id);
      if (aspect && score > 0) {
        const rgb = hexToRgb(aspect.color);
        r += rgb.r * score;
        g += rgb.g * score;
        b += rgb.b * score;
        totalScore += score;
      }
    });
    if (totalScore > 0) {
      return `rgb(${Math.round(r / totalScore)}, ${Math.round(g / totalScore)}, ${Math.round(b / totalScore)})`;
    }
    return '#e2e8f0';
  }, [scores]);

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 pb-24">
      <div className="text-center mb-8">
        <h2 className="text-4xl font-black text-purple-900 mb-2 drop-shadow-sm">Spectrum Wheel</h2>
        <p className="text-purple-600 font-bold italic text-lg max-w-2xl mx-auto">
          Autism is a complex, multi-dimensional spectrum.
          Explore and visualize the different certified aspects of the autism spectrum.
        </p>
      </div>

      {viewMode === 'manual' && (
        <div className="flex flex-col gap-8">
          <div className="flex justify-center mb-4 gap-4">
            <button
              onClick={() => setViewMode('select_age')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-8 py-4 rounded-2xl shadow-lg transition-transform active:scale-95"
            >
              Take Assessment Test
            </button>
            <button
              onClick={() => setScores(AUTISM_ASPECTS.reduce((acc, aspect) => ({ ...acc, [aspect.id]: 0 }), {}))}
              className="bg-white hover:bg-slate-50 text-slate-600 font-bold px-6 py-4 rounded-2xl shadow-md border-2 border-slate-200 transition-transform active:scale-95"
            >
              Reset
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            {/* Radar Chart */}
            <div className="bg-white/80 ethereal-blur p-6 rounded-[2.5rem] shadow-xl border border-white/50 relative">
              <div className="absolute top-6 right-6 flex flex-col items-center">
                <p className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-widest">Your Shade</p>
                <div 
                  className="w-16 h-16 rounded-full shadow-inner border-4 border-white/50 transition-colors duration-1000"
                  style={{ backgroundColor: mixedColor }}
                />
              </div>

              <h3 className="text-xl font-bold text-slate-800 mb-4 text-center">Your Profile</h3>
              <div className="h-[400px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#475569', fontSize: 12, fontWeight: 'bold' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} axisLine={false} />
                    <Radar
                      name="Spectrum Profile"
                      dataKey="A"
                      stroke={mixedColor !== '#e2e8f0' ? mixedColor : "#8b5cf6"}
                      fill={mixedColor !== '#e2e8f0' ? mixedColor : "#c4b5fd"}
                      fillOpacity={0.6}
                      isAnimationActive={true}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
                      itemStyle={{ color: '#6d28d9', fontWeight: 'bold' }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              
              <div className="mt-6 bg-purple-50 p-5 rounded-2xl border border-purple-100 min-h-[100px] flex items-center justify-center text-center transition-all duration-300">
                <p className="text-purple-800 font-medium">
                  {activeDescription}
                </p>
              </div>
            </div>

            {/* Sliders */}
            <div className="bg-white/70 ethereal-blur p-6 md:p-8 rounded-[2.5rem] shadow-xl border border-white/50">
              <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                <span>🎚️</span> Adjust Your Profile
              </h3>
              <div className="space-y-6">
                {AUTISM_ASPECTS.map((aspect) => (
                  <div 
                    key={aspect.id} 
                    className="space-y-2 group"
                    onMouseEnter={() => setActiveAspect(aspect.id)}
                    onMouseLeave={() => setActiveAspect(null)}
                    onTouchStart={() => setActiveAspect(aspect.id)}
                  >
                    <div className="flex justify-between items-center px-1">
                      <p className="text-sm font-bold text-slate-700 flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: aspect.color }}></span>
                        {aspect.name}
                      </p>
                      <span className="text-xs font-black text-slate-400 bg-slate-100 px-2 py-1 rounded-lg">
                        {scores[aspect.id]} / 10
                      </span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="10" 
                      step="1" 
                      value={scores[aspect.id]} 
                      onChange={(e) => handleScoreChange(aspect.id, parseInt(e.target.value))}
                      className="w-full h-3 rounded-lg appearance-none cursor-pointer transition-all"
                      style={{
                        background: `linear-gradient(to right, ${aspect.color}20, ${aspect.color})`,
                        outline: 'none'
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'select_age' && (
        <div className="bg-white/80 ethereal-blur p-10 rounded-[3rem] shadow-2xl max-w-2xl mx-auto text-center">
          <h3 className="text-3xl font-black text-slate-800 mb-4">Select Age Group</h3>
          <p className="text-slate-600 mb-10">Choose the assessment that best fits you or the person you are assessing.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <button onClick={() => startTest('child')} className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-2 border-blue-200 p-8 rounded-3xl transition-transform hover:-translate-y-1">
              <span className="text-4xl block mb-4">🧸</span>
              <span className="font-bold text-lg">Child (4-11)</span>
            </button>
            <button onClick={() => startTest('teen')} className="bg-purple-50 hover:bg-purple-100 text-purple-700 border-2 border-purple-200 p-8 rounded-3xl transition-transform hover:-translate-y-1">
              <span className="text-4xl block mb-4">🎧</span>
              <span className="font-bold text-lg">Teen (12-17)</span>
            </button>
            <button onClick={() => startTest('adult')} className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-2 border-emerald-200 p-8 rounded-3xl transition-transform hover:-translate-y-1">
              <span className="text-4xl block mb-4">☕</span>
              <span className="font-bold text-lg">Adult (18+)</span>
            </button>
          </div>
          
          <button 
            onClick={() => setViewMode('manual')}
            className="mt-12 text-slate-500 font-bold hover:text-slate-700 underline"
          >
            Back to Manual Adjustments
          </button>
        </div>
      )}

      {viewMode === 'taking_test' && currentQuestions.length > 0 && (
        <div className="bg-white/90 ethereal-blur p-8 md:p-12 rounded-[3rem] shadow-2xl max-w-3xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">
              Question {currentQuestionIndex + 1} of {currentQuestions.length}
            </span>
            <button onClick={() => setViewMode('manual')} className="text-slate-400 hover:text-slate-600 font-bold">
              Cancel
            </button>
          </div>
          
          <div className="w-full bg-slate-100 h-2 rounded-full mb-10 overflow-hidden">
            <div 
              className="bg-indigo-500 h-full transition-all duration-300"
              style={{ width: `${((currentQuestionIndex + 1) / currentQuestions.length) * 100}%` }}
            />
          </div>

          <h3 className="text-2xl md:text-3xl font-black text-slate-800 mb-12 text-center leading-tight">
            "{currentQuestions[currentQuestionIndex].text}"
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <button onClick={() => answerQuestion(0)} className="bg-white border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 font-bold p-6 rounded-2xl transition-all">
              Definitely Not
            </button>
            <button onClick={() => answerQuestion(1)} className="bg-white border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 font-bold p-6 rounded-2xl transition-all">
              Somewhat Disagree
            </button>
            <button onClick={() => answerQuestion(3)} className="bg-white border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 font-bold p-6 rounded-2xl transition-all">
              Somewhat Agree
            </button>
            <button onClick={() => answerQuestion(5)} className="bg-indigo-50 border-2 border-indigo-200 hover:bg-indigo-100 text-indigo-700 font-bold p-6 rounded-2xl transition-all shadow-sm">
              Definitely Yes
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SpectrumAssessment;
