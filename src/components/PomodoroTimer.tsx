import { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Plus, Minus, Timer, Award, CheckCircle, Bell, X } from 'lucide-react';
import { Task } from '../types';

interface PomodoroTimerProps {
  activeTask?: Task | null;
}

type TimerMode = 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK';

export default function PomodoroTimer({ activeTask }: PomodoroTimerProps) {
  const [mode, setMode] = useState<TimerMode>('FOCUS');
  const [isPlaying, setIsPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isMuted, setIsMuted] = useState(false);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [totalFocusMinutes, setTotalFocusMinutes] = useState(0);
  const [customTime, setCustomTime] = useState<number | null>(null);
  const [completionBanner, setCompletionBanner] = useState<{ show: boolean; msg: string } | null>(null);

  const modeDurations: Record<TimerMode, number> = {
    FOCUS: 25 * 60,
    SHORT_BREAK: 5 * 60,
    LONG_BREAK: 15 * 60,
  };

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync mode transitions
  useEffect(() => {
    if (!isPlaying && customTime === null) {
      setTimeLeft(modeDurations[mode]);
    }
  }, [mode]);

  // Handle active countdown
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setIsPlaying(false);
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, mode, customTime]);

  // Load from local storage
  useEffect(() => {
    const savedSessions = localStorage.getItem('orbit_pomodoro_sessions');
    const savedMinutes = localStorage.getItem('orbit_pomodoro_minutes');
    if (savedSessions) setSessionsCompleted(parseInt(savedSessions));
    if (savedMinutes) setTotalFocusMinutes(parseInt(savedMinutes));
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem('orbit_pomodoro_sessions', sessionsCompleted.toString());
    localStorage.setItem('orbit_pomodoro_minutes', totalFocusMinutes.toString());
  }, [sessionsCompleted, totalFocusMinutes]);

  // Audio synthesizer chime (completely self-contained, no external URLs!)
  const playChime = () => {
    if (isMuted) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      
      const playNote = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        
        gainNode.gain.setValueAtTime(0, start);
        gainNode.gain.linearRampToValueAtTime(0.15, start + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.001, start + duration);
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start(start);
        osc.stop(start + duration);
      };

      const now = ctx.currentTime;
      playNote(523.25, now, 0.8);        // C5
      playNote(659.25, now + 0.15, 0.8); // E5
      playNote(783.99, now + 0.3, 0.8);  // G5
      playNote(1046.50, now + 0.45, 1.2); // C6
    } catch (e) {
      console.warn('Audio context could not be started:', e);
    }
  };

  const handleTimerComplete = () => {
    playChime();
    
    let msg = "";
    if (mode === 'FOCUS') {
      setSessionsCompleted((prev) => prev + 1);
      const minutesFocused = Math.round((customTime !== null ? customTime : modeDurations.FOCUS) / 60);
      setTotalFocusMinutes((prev) => prev + minutesFocused);
      msg = "Sprint interval complete. Take a brief break to recover cognitive reserves.";
    } else {
      msg = "Recovery break concluded. Ready to resume high-priority milestone execution.";
    }
    
    // Display custom non-blocking notification banner instead of window.alert()
    setCompletionBanner({ show: true, msg });

    // Auto-transition to next logical mode
    if (mode === 'FOCUS') {
      setMode('SHORT_BREAK');
      setCustomTime(null);
    } else {
      setMode('FOCUS');
      setCustomTime(null);
    }
  };

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCustomTime(null);
    setTimeLeft(modeDurations[mode]);
  };

  const adjustDuration = (minutesChange: number) => {
    if (isPlaying) return;
    const baseDuration = customTime !== null ? customTime : modeDurations[mode];
    const newDuration = Math.max(60, baseDuration + minutesChange * 60);
    setCustomTime(newDuration);
    setTimeLeft(newDuration);
  };

  const formatTimerString = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Circular progress calculations
  const totalSeconds = customTime !== null ? customTime : modeDurations[mode];
  const progressPercent = totalSeconds > 0 ? ((totalSeconds - timeLeft) / totalSeconds) * 100 : 0;
  
  // Progress Ring variables
  const radius = 90;
  const strokeWidth = 8;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  const getModeColor = (m: TimerMode) => {
    switch (m) {
      case 'FOCUS':
        return {
          bg: 'from-indigo-50/50 to-indigo-100/10 dark:from-indigo-950/20 dark:to-indigo-900/5',
          border: 'border-indigo-200 dark:border-indigo-900/50',
          text: 'text-indigo-600 dark:text-indigo-400',
          stroke: 'stroke-indigo-600 dark:stroke-indigo-500',
          badge: 'bg-indigo-50 text-indigo-700 border border-indigo-100/35 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900/30',
          ringBg: 'stroke-slate-100 dark:stroke-slate-800',
        };
      case 'SHORT_BREAK':
        return {
          bg: 'from-emerald-50/50 to-emerald-100/10 dark:from-emerald-950/20 dark:to-emerald-900/5',
          border: 'border-emerald-200 dark:border-emerald-900/50',
          text: 'text-emerald-600 dark:text-emerald-400',
          stroke: 'stroke-emerald-600 dark:stroke-emerald-500',
          badge: 'bg-emerald-50 text-emerald-700 border border-emerald-100/35 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/30',
          ringBg: 'stroke-slate-100 dark:stroke-slate-800',
        };
      case 'LONG_BREAK':
        return {
          bg: 'from-blue-50/50 to-blue-100/10 dark:from-blue-950/20 dark:to-blue-900/5',
          border: 'border-blue-200 dark:border-blue-900/50',
          text: 'text-blue-600 dark:text-blue-400',
          stroke: 'stroke-blue-600 dark:stroke-blue-500',
          badge: 'bg-blue-50 text-blue-700 border border-blue-100/35 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/30',
          ringBg: 'stroke-slate-100 dark:stroke-slate-800',
        };
    }
  };

  const theme = getModeColor(mode);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 animate-fadeIn">
      
      {/* Timer visual block (Left/Top) */}
      <div className="md:col-span-7 flex flex-col items-center justify-center p-6 bg-white dark:bg-[#0f172a] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden card-3d">
        
        {/* completion non-blocking banner overlay */}
        {completionBanner?.show && (
          <div className="absolute top-0 inset-x-0 bg-indigo-650 text-white py-2.5 px-4 text-xs font-semibold flex items-center justify-between gap-3 animate-slideDown z-20 shadow-md">
            <span className="flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-indigo-200 shrink-0" />
              {completionBanner.msg}
            </span>
            <button 
              onClick={() => setCompletionBanner(null)}
              className="p-1 hover:bg-white/15 rounded text-white cursor-pointer transition-all"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Top bar (Mute & Info) */}
        <div className="w-full flex items-center justify-between mb-4">
          <div className="flex items-center gap-1.5">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase font-mono badge-3d ${theme.badge}`}>
              {mode === 'FOCUS' ? 'FOCUS TIME' : mode === 'SHORT_BREAK' ? 'SHORT BREAK' : 'DEEP RECOVERY'}
            </span>
          </div>

          <button
            onClick={() => setIsMuted(!isMuted)}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-850 transition-all cursor-pointer btn-3d"
            title={isMuted ? 'Unmute chime' : 'Mute chime'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Big visual progress circle */}
        <div className="relative flex items-center justify-center shrink-0 w-64 h-64 my-2">
          {/* Background Ring Shadow effect */}
          <div className={`absolute w-56 h-56 rounded-full bg-gradient-to-br ${theme.bg} -z-10 transition-all duration-700 ${
            isPlaying ? 'scale-105' : ''
          }`} />

          {/* SVG Progress Arc */}
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="128"
              cy="128"
              r={radius}
              className={`${theme.ringBg} fill-none`}
              strokeWidth={strokeWidth}
            />
            <circle
              cx="128"
              cy="128"
              r={radius}
              className={`${theme.stroke} fill-none transition-all duration-300 ease-out`}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          </svg>

          {/* Core countdown displays */}
          <div className="absolute text-center flex flex-col items-center justify-center select-none">
            <span className="text-4xl md:text-5xl font-black font-mono tracking-tight text-slate-850 dark:text-slate-100 tabular-nums">
              {formatTimerString(timeLeft)}
            </span>
            <span className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500 uppercase mt-1 tracking-wider">
              {isPlaying ? 'Focusing...' : 'Paused'}
            </span>
          </div>
        </div>

        {/* Adjustment buttons */}
        <div className="flex items-center gap-3 mt-2 mb-4">
          <button
            onClick={() => adjustDuration(-1)}
            disabled={isPlaying}
            className={`p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850 active:scale-95 transition-all btn-3d ${
              isPlaying ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
            }`}
            title="Subtract 1 minute"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-mono font-extrabold text-slate-650 dark:text-slate-300">
            {Math.round(totalSeconds / 60)} min
          </span>
          <button
            onClick={() => adjustDuration(1)}
            disabled={isPlaying}
            className={`p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850 active:scale-95 transition-all btn-3d ${
              isPlaying ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
            }`}
            title="Add 1 minute"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Master Controls */}
        <div className="flex items-center justify-center gap-4 w-full">
          <button
            onClick={handleReset}
            className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-xl hover:bg-slate-50 active:scale-95 transition-all shadow-xs cursor-pointer btn-3d"
            title="Reset session"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={handlePlayPause}
            className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider text-white shadow-xs transition-all active:scale-95 flex items-center gap-2 cursor-pointer btn-3d ${
              isPlaying 
                ? 'bg-amber-500 hover:bg-amber-650 shadow-amber-500/10' 
                : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-650/15 btn-3d-indigo'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                Pause Focus
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current ml-0.5" />
                Start Focus
              </>
            )}
          </button>
        </div>

        {/* Current Active Task details */}
        <div className="w-full mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-center select-text">
          <p className="text-[9px] font-mono font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wider">
            Target Sprint Deliverable
          </p>
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-1.5">
            {activeTask ? (
              <span className="flex items-center justify-center gap-1.5">
                Focus active: <strong className="font-extrabold text-indigo-600 dark:text-indigo-400">{activeTask.title}</strong>
              </span>
            ) : (
              <span className="text-slate-450 dark:text-slate-500 italic">No task active. Free-flow sprint alignment.</span>
            )}
          </p>
        </div>
      </div>

      {/* Preset & Statistics block (Right/Bottom) */}
      <div className="md:col-span-5 space-y-4">
        
        {/* Preset selections */}
        <div className="bg-white dark:bg-[#0f172a] p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 card-3d">
          <h4 className="text-xs font-black tracking-wider uppercase text-slate-400 dark:text-slate-500 font-mono flex items-center gap-1.5">
            <Timer className="w-4 h-4 text-indigo-500" /> Sprint Presets
          </h4>
          
          <div className="space-y-2">
            <button
              onClick={() => {
                setIsPlaying(false);
                setMode('FOCUS');
                setCustomTime(null);
              }}
              className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between btn-3d ${
                mode === 'FOCUS'
                  ? 'bg-indigo-50/40 border-indigo-300 text-indigo-700 dark:bg-indigo-950/20 dark:border-indigo-900/40 dark:text-indigo-400 font-bold shadow-xs'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                <span className="text-xs font-bold">Execution Sprint</span>
              </div>
              <span className="text-[10px] font-mono font-bold">25:00</span>
            </button>

            <button
              onClick={() => {
                setIsPlaying(false);
                setMode('SHORT_BREAK');
                setCustomTime(null);
              }}
              className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between btn-3d ${
                mode === 'SHORT_BREAK'
                  ? 'bg-emerald-50/40 border-emerald-300 text-emerald-700 dark:bg-emerald-950/20 dark:border-emerald-900/40 dark:text-emerald-400 font-bold shadow-xs'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="text-xs font-bold">Short Recess</span>
              </div>
              <span className="text-[10px] font-mono font-bold">05:00</span>
            </button>

            <button
              onClick={() => {
                setIsPlaying(false);
                setMode('LONG_BREAK');
                setCustomTime(null);
              }}
              className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between btn-3d ${
                mode === 'LONG_BREAK'
                  ? 'bg-blue-50/40 border-blue-300 text-blue-700 dark:bg-blue-950/20 dark:border-blue-900/40 dark:text-blue-400 font-bold shadow-xs'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                <span className="text-xs font-bold">Deep Recovery</span>
              </div>
              <span className="text-[10px] font-mono font-bold">15:00</span>
            </button>
          </div>
        </div>

        {/* statistics panel */}
        <div className="bg-slate-50 dark:bg-slate-900/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 card-3d">
          <h4 className="text-xs font-black tracking-wider uppercase text-slate-400 dark:text-slate-550 font-mono flex items-center gap-1.5">
            <Award className="w-4 h-4 text-indigo-500" /> Sprint Metronome
          </h4>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs text-center input-3d">
              <span className="text-xl block mb-1">🏁</span>
              <span className="text-[8px] font-mono font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                Completed Sprints
              </span>
              <strong className="text-base font-black text-slate-850 dark:text-slate-100 font-mono mt-0.5 block">
                {sessionsCompleted}
              </strong>
            </div>

            <div className="bg-white dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs text-center input-3d">
              <span className="text-xl block mb-1">⚡</span>
              <span className="text-[8px] font-mono font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                Focus Headroom
              </span>
              <strong className="text-base font-black text-slate-850 dark:text-slate-100 font-mono mt-0.5 block">
                {totalFocusMinutes}m
              </strong>
            </div>
          </div>

          <div className="p-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-center select-text">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 italic font-medium leading-relaxed">
              "Execution momentum relies on persistent discipline. Every successful time-box enhances final project outcomes."
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
