import { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, RotateCcw, Lightbulb, CheckCircle2, Circle, Clock, Loader2, Sparkles, Timer } from 'lucide-react';
import { Task, TaskActionPlan } from '../types';
import PomodoroTimer from './PomodoroTimer';

interface FocusSessionProps {
  activeTask: Task | null;
  actionPlan: TaskActionPlan | null;
  loading: boolean;
  onGeneratePlan: (task: Task, duration: number) => void;
  onPlanStepCompleted: (stepId: string) => void;
  onSessionFinish: () => void;
}

export default function FocusSession({
  activeTask,
  actionPlan,
  loading,
  onGeneratePlan,
  onPlanStepCompleted,
  onSessionFinish
}: FocusSessionProps) {
  const [targetDuration, setTargetDuration] = useState(60);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [subTab, setSubTab] = useState<'PLAN' | 'POMODORO'>('PLAN');
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize timer on active step change
  useEffect(() => {
    if (actionPlan && actionPlan.steps[activeStepIndex]) {
      setTimeLeft(actionPlan.steps[activeStepIndex].durationMinutes * 60);
      setIsPlaying(false);
    }
  }, [actionPlan, activeStepIndex]);

  // Handle countdown logic
  useEffect(() => {
    if (isPlaying && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isPlaying) {
      handleNextStep();
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, timeLeft]);

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    if (actionPlan && actionPlan.steps[activeStepIndex]) {
      setTimeLeft(actionPlan.steps[activeStepIndex].durationMinutes * 60);
      setIsPlaying(false);
    }
  };

  const handleNextStep = () => {
    if (!actionPlan) return;
    
    const currentStepId = actionPlan.steps[activeStepIndex].id;
    if (!completedSteps.includes(currentStepId)) {
      setCompletedSteps([...completedSteps, currentStepId]);
      onPlanStepCompleted(currentStepId);
    }

    if (activeStepIndex < actionPlan.steps.length - 1) {
      setActiveStepIndex(activeStepIndex + 1);
    } else {
      setIsPlaying(false);
      onSessionFinish();
    }
  };

  const toggleStepCompleted = (stepId: string, index: number) => {
    if (completedSteps.includes(stepId)) {
      setCompletedSteps(completedSteps.filter(id => id !== stepId));
    } else {
      setCompletedSteps([...completedSteps, stepId]);
      onPlanStepCompleted(stepId);
      if (index === activeStepIndex && index < (actionPlan?.steps.length || 0) - 1) {
        setActiveStepIndex(index + 1);
      }
    }
  };

  const formatTimerString = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const durationOptions = [15, 30, 45, 60, 90];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Sub-tab Switcher */}
      <div className="flex bg-slate-50 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md mx-auto sm:mx-0 input-3d">
        <button
          onClick={() => setSubTab('PLAN')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black tracking-wide uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            subTab === 'PLAN'
              ? 'bg-indigo-600 text-white shadow-sm btn-3d-indigo'
              : 'text-slate-650 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          AI Action Plan
        </button>
        <button
          onClick={() => setSubTab('POMODORO')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black tracking-wide uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            subTab === 'POMODORO'
              ? 'bg-indigo-600 text-white shadow-sm btn-3d-indigo'
              : 'text-slate-650 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Timer className="w-3.5 h-3.5" />
          Pomodoro Focus
        </button>
      </div>

      {subTab === 'POMODORO' ? (
        <PomodoroTimer activeTask={activeTask} />
      ) : !activeTask ? (
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center shadow-sm card-3d">
          <Clock className="w-12 h-12 text-slate-300 dark:text-slate-750 mx-auto mb-3" />
          <h3 className="text-base font-black text-slate-850 dark:text-slate-200">No Target Deliverable Selected</h3>
          <p className="text-xs text-slate-450 dark:text-slate-500 max-w-sm mx-auto mt-1 font-semibold leading-relaxed">
            Select any high-priority item from your Active Workspace below and trigger an AI Action Plan to split it into executable milestones!
          </p>
          <div className="mt-5">
            <button
              onClick={() => setSubTab('POMODORO')}
              className="px-4 py-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-850 border border-slate-200 dark:border-slate-850 text-slate-700 dark:text-slate-300 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer btn-3d"
            >
              Start Free-Flow Focus Timer
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6 card-3d">
          
          {/* Header and selection */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80 pb-5">
            <div className="space-y-1">
              <span className="text-[9px] font-black text-indigo-500 dark:text-indigo-400 font-mono tracking-wider uppercase flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-500" /> AI SPRINT DECOMPOSITION ENGINE
              </span>
              <h2 className="text-base font-black text-slate-800 dark:text-slate-100">{activeTask.title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium max-w-xl select-text">{activeTask.description}</p>
            </div>

            {/* Duration configuration panel */}
            {!actionPlan && !loading && (
              <div className="space-y-1.5 shrink-0">
                <span className="text-[9px] font-black text-slate-400 dark:text-slate-550 font-mono block uppercase tracking-wider">TARGET SPRINT TIME-BOX</span>
                <div className="flex flex-wrap gap-1.5 items-center">
                  {durationOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setTargetDuration(opt)}
                      className={`text-xs px-3 py-1.5 rounded-lg border font-mono font-bold transition-all btn-3d ${
                        targetDuration === opt
                          ? 'bg-indigo-600 border-indigo-500 text-white font-black'
                          : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-900'
                      }`}
                    >
                      {opt}m
                    </button>
                  ))}
                  <button
                    onClick={() => onGeneratePlan(activeTask, targetDuration)}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 border border-indigo-500 text-[10px] font-black uppercase tracking-wider rounded-lg text-white flex items-center gap-1 transition-all ml-1.5 btn-3d-indigo cursor-pointer"
                  >
                    Assemble Sprint
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Loading state */}
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
              <p className="text-xs text-slate-500 dark:text-slate-450 font-mono animate-pulse font-black uppercase tracking-wider">Decompressing and structuring sprint deliverables...</p>
            </div>
          )}

          {/* Action Plan view */}
          {actionPlan && !loading && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fadeIn">
              
              {/* Active Timer Module (Left) */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl relative overflow-hidden shadow-inner input-3d">
                <div className={`absolute w-44 h-44 rounded-full border border-indigo-500/10 -z-10 transition-all duration-1000 ${
                  isPlaying ? 'scale-125 animate-ping' : ''
                }`} />

                <div className="text-center space-y-3 z-10 w-full">
                  <span className="text-[9px] font-black tracking-wider uppercase text-slate-400 dark:text-slate-500 font-mono block">
                    STEP {activeStepIndex + 1} OF {actionPlan.steps.length}
                  </span>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 line-clamp-1">
                    {actionPlan.steps[activeStepIndex]?.title}
                  </h3>
                  
                  {/* Giant Timer Display */}
                  <div className="text-5xl font-black font-mono tracking-tight text-indigo-600 dark:text-indigo-400 py-3 tabular-nums select-none filter drop-shadow-[0_2px_4px_rgba(99,102,241,0.1)]">
                    {formatTimerString(timeLeft)}
                  </div>

                  {/* Step context detail */}
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-medium min-h-[44px] px-3 leading-relaxed select-text">
                    {actionPlan.steps[activeStepIndex]?.description}
                  </p>

                  {/* Timer Controls */}
                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      onClick={handleReset}
                      className="p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-250 dark:border-slate-800/80 text-slate-500 dark:text-slate-450 hover:text-slate-800 hover:bg-slate-50 transition-all shadow-sm btn-3d"
                      title="Reset step timer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handlePlayPause}
                      className={`p-4 rounded-full text-white shadow-sm transition-all active:scale-95 cursor-pointer ${
                        isPlaying 
                          ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/10' 
                          : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/15'
                      }`}
                    >
                      {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                    </button>
                    <button
                      onClick={handleNextStep}
                      className="p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-250 dark:border-slate-800/80 text-slate-500 dark:text-slate-450 hover:text-slate-800 hover:bg-slate-50 transition-all shadow-sm btn-3d"
                      title="Skip to next step"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Structured Timeline Steps (Right) */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-[10px] font-black tracking-wider uppercase text-slate-400 dark:text-slate-550 font-mono">
                    Micro Sprint Timeline ({actionPlan.totalDurationMinutes} minutes)
                  </h4>
                  <span className="text-[9px] text-indigo-650 dark:text-indigo-400 font-mono font-black bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100/30 dark:border-indigo-900/30 px-2.5 py-1 rounded-xl badge-3d">
                    {completedSteps.length} / {actionPlan.steps.length} Steps Done
                  </span>
                </div>

                {/* Steps Container */}
                <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                  {actionPlan.steps.map((step, idx) => {
                    const isActive = idx === activeStepIndex;
                    const isDone = completedSteps.includes(step.id);
                    
                    return (
                      <div
                        key={step.id}
                        className={`p-3 rounded-xl border flex items-start justify-between gap-3 transition-all card-3d ${
                          isActive
                            ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-300 dark:border-indigo-900/50 text-indigo-950 dark:text-white'
                            : isDone
                            ? 'bg-emerald-50/10 dark:bg-emerald-950/10 border-emerald-200/50 dark:border-emerald-900/30 text-slate-400'
                            : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-850 text-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            onClick={() => toggleStepCompleted(step.id, idx)}
                            className={`mt-0.5 shrink-0 transition-transform active:scale-90 cursor-pointer ${
                              isDone ? 'text-emerald-550' : 'text-slate-300 hover:text-indigo-500'
                            }`}
                          >
                            {isDone ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Circle className="w-5 h-5" />}
                          </button>
                          <div className="min-w-0">
                            <span className={`text-xs font-black block truncate ${
                              isActive ? 'text-indigo-600 dark:text-indigo-400' : isDone ? 'line-through text-slate-400' : 'text-slate-850 dark:text-slate-200'
                            }`}>
                              {step.title}
                            </span>
                            <p className={`text-[11px] leading-relaxed line-clamp-1 font-medium ${
                              isActive ? 'text-slate-700 dark:text-slate-300' : isDone ? 'text-slate-400' : 'text-slate-550 dark:text-slate-450'
                            }`}>
                              {step.description}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-[9px] font-mono font-black block text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-850 badge-3d">
                            {step.timeRange}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Cognitive Coaching tips */}
                {actionPlan.coachingTips && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-start gap-3 input-3d select-text">
                    <Lightbulb className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="text-[9px] font-black text-slate-450 dark:text-slate-550 uppercase font-mono tracking-wider flex items-center gap-1">Sprint Strategy Insight</span>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-semibold">
                        {actionPlan.coachingTips}
                      </p>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}
        </div>
      )}
    </div>
  );
}
