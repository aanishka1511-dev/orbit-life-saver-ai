import { useState, useEffect } from 'react';
import { 
  Smile, Zap, Brain, Leaf, Frown, Sparkles, Plus, Trash2, 
  Clock, Calendar as CalendarIcon, TrendingUp, BarChart3, 
  Info, Heart, Sun, Activity, RefreshCcw, SmilePlus
} from 'lucide-react';
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import { Task, MoodLog, MoodType } from '../types';

interface MoodTrackerProps {
  tasks: Task[];
}

const MOODS_METADATA: Record<MoodType, {
  emoji: string;
  label: string;
  score: number;
  color: string;
  textColor: string;
  borderColor: string;
  desc: string;
}> = {
  HAPPY: { emoji: '📈', label: 'Satisfied / Aligned', score: 5, color: 'bg-emerald-50 dark:bg-emerald-950/20', textColor: 'text-emerald-700 dark:text-emerald-400', borderColor: 'border-emerald-200 dark:border-emerald-900/30', desc: 'Positive workspace alignment, high motivation' },
  ENERGETIC: { emoji: '⚡', label: 'High Velocity', score: 5, color: 'bg-indigo-50 dark:bg-indigo-950/20', textColor: 'text-indigo-650 dark:text-indigo-400', borderColor: 'border-indigo-200 dark:border-indigo-900/30', desc: 'Active momentum, high execution capability' },
  FOCUSED: { emoji: '🧠', label: 'Deep Focus', score: 4, color: 'bg-teal-50 dark:bg-teal-950/20', textColor: 'text-teal-750 dark:text-teal-400', borderColor: 'border-teal-200 dark:border-teal-900/30', desc: 'Clear cognitive headroom, high concentration' },
  CALM: { emoji: '⚖️', label: 'Balanced Headspace', score: 4, color: 'bg-slate-100 dark:bg-slate-900', textColor: 'text-slate-700 dark:text-slate-300', borderColor: 'border-slate-200 dark:border-slate-800', desc: 'Structured focus, quiet composure' },
  TIRED: { emoji: '⚠️', label: 'Fatigued / Sleepy', score: 2, color: 'bg-amber-50 dark:bg-amber-950/10', textColor: 'text-amber-750 dark:text-amber-400', borderColor: 'border-amber-200 dark:border-amber-900/20', desc: 'Low cognitive energy, needs rest' },
  STRESSED: { emoji: '🚨', label: 'Workload Overload', score: 1, color: 'bg-rose-50 dark:bg-rose-950/20', textColor: 'text-rose-600 dark:text-rose-450', borderColor: 'border-rose-200 dark:border-rose-900/30', desc: 'High friction, excessive pressure' },
  ANXIOUS: { emoji: '❓', label: 'Scope Uncertainty', score: 2, color: 'bg-purple-50 dark:bg-purple-950/20', textColor: 'text-purple-750 dark:text-purple-400', borderColor: 'border-purple-200 dark:border-purple-900/30', desc: 'Cognitive block, task specification doubt' },
};

// Executive slate & corporate color range for pie segments and lines
const COLORS = ['#10b981', '#6366f1', '#0d9488', '#475569', '#d97706', '#e11d48', '#7c3aed'];

const MOCK_MOOD_LOGS = (currentTasks: Task[]): MoodLog[] => {
  const list: MoodLog[] = [];
  const baseTime = Date.now();
  
  const moods: MoodType[] = ['FOCUSED', 'HAPPY', 'CALM', 'ENERGETIC', 'STRESSED', 'TIRED', 'FOCUSED', 'HAPPY'];
  const offsets = [
    0, // Today
    1 * 24 * 3600 * 1000, // Yesterday
    2 * 24 * 3600 * 1000, // 2 days ago
    3 * 24 * 3600 * 1000, // 3 days ago
    4 * 24 * 3600 * 1000, // 4 days ago
    5 * 24 * 3600 * 1000, // 5 days ago
    6 * 24 * 3600 * 1000, // 6 days ago
    7 * 24 * 3600 * 1000, // 7 days ago
  ];
  
  const notes = [
    'Feeling incredibly aligned! Checked off critical high impact items.',
    'Productive review session, structured the weekly roadmap with clear outcomes.',
    'Post-sprint headspace is super clean, balanced milestone distribution.',
    'Excited to kick off the project strategy draft with the executive team.',
    'Struggling with backend payload latency, high friction during deployments.',
    'Late night focus exhausted, logging off to recover baseline energy.',
    'Deep in the flow state, workspace structure minimizes general interruptions.',
    'Excellent sync session. Outstanding progress speed and high alignment!'
  ];

  for (let i = 0; i < moods.length; i++) {
    const timestamp = new Date(baseTime - offsets[i]);
    timestamp.setHours([10, 14, 16, 9, 17, 23, 11, 10][i], [15, 30, 45, 0, 10, 50, 20, 5][i]);
    
    list.push({
      id: `mock-mood-${i}`,
      timestamp: timestamp.toISOString(),
      mood: moods[i],
      score: MOODS_METADATA[moods[i]].score,
      notes: notes[i]
    });
  }
  return list;
};

export default function MoodTracker({ tasks }: MoodTrackerProps) {
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [selectedMood, setSelectedMood] = useState<MoodType | null>(null);
  const [moodNotes, setMoodNotes] = useState('');
  const [customDateTime, setCustomDateTime] = useState('');
  
  useEffect(() => {
    const saved = localStorage.getItem('orbit_moods');
    if (saved) {
      try {
        setMoodLogs(JSON.parse(saved));
      } catch (e) {
        setMoodLogs([]);
      }
    } else {
      setMoodLogs([]);
      localStorage.setItem('orbit_moods', JSON.stringify([]));
    }
  }, [tasks]);

  const saveMoodLogs = (newLogs: MoodLog[]) => {
    setMoodLogs(newLogs);
    localStorage.setItem('orbit_moods', JSON.stringify(newLogs));
  };

  const handleLogMood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMood) return;

    const timestamp = customDateTime ? new Date(customDateTime).toISOString() : new Date().toISOString();

    const newLog: MoodLog = {
      id: `mood-${Date.now()}`,
      timestamp,
      mood: selectedMood,
      score: MOODS_METADATA[selectedMood].score,
      notes: moodNotes.trim() || undefined
    };

    const updated = [newLog, ...moodLogs];
    saveMoodLogs(updated);
    
    // Reset form
    setSelectedMood(null);
    setMoodNotes('');
    setCustomDateTime('');
  };

  const handleDeleteLog = (id: string) => {
    const updated = moodLogs.filter(log => log.id !== id);
    saveMoodLogs(updated);
  };

  const handleResetToDemo = () => {
    const initialLogs = MOCK_MOOD_LOGS(tasks);
    saveMoodLogs(initialLogs);
  };

  const handleClearAll = () => {
    saveMoodLogs([]);
  };

  // --- Calculations for Analytics ---
  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayShortNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Group Tasks Completed by Day of Week
  const completedTasks = tasks.filter(t => t.status === 'COMPLETED');
  const hasCompletedTasks = completedTasks.length > 0;
  const analysisTasks = hasCompletedTasks ? completedTasks : tasks;

  const taskCountByDay = Array(7).fill(0);
  analysisTasks.forEach(task => {
    const dateStr = hasCompletedTasks ? task.completedAt : task.dueDate;
    if (dateStr) {
      const day = new Date(dateStr).getDay();
      taskCountByDay[day]++;
    }
  });

  // Calculate average mood score by Day of Week
  const moodSumByDay = Array(7).fill(0);
  const moodCountByDay = Array(7).fill(0);
  moodLogs.forEach(log => {
    const day = new Date(log.timestamp).getDay();
    moodSumByDay[day] += log.score;
    moodCountByDay[day]++;
  });

  const dayOfWeekData = dayShortNames.map((shortName, idx) => {
    const completions = taskCountByDay[idx];
    const avgMood = moodCountByDay[idx] > 0 ? Number((moodSumByDay[idx] / moodCountByDay[idx]).toFixed(1)) : 0;
    return {
      name: shortName,
      'Completed Tasks': completions,
      'Avg Mood Score': avgMood,
    };
  });

  // Find Peak Productivity Day
  let peakDayIdx = 0;
  let maxCompletions = 0;
  taskCountByDay.forEach((count, idx) => {
    if (count > maxCompletions) {
      maxCompletions = count;
      peakDayIdx = idx;
    }
  });
  const peakDayName = maxCompletions > 0 ? daysOfWeek[peakDayIdx] : 'None Yet';

  // Group Productivity by Time of Day
  const timeWindows = [
    { label: 'Early Morning', range: '05:00 - 09:00', icon: '🌅', key: 'earlyMorning', start: 5, end: 9 },
    { label: 'Late Morning', range: '09:00 - 12:00', icon: '☀️', key: 'lateMorning', start: 9, end: 12 },
    { label: 'Afternoon', range: '12:00 - 17:00', icon: '☕', key: 'afternoon', start: 12, end: 17 },
    { label: 'Evening', range: '17:00 - 21:00', icon: '🍃', key: 'evening', start: 17, end: 21 },
    { label: 'Night', range: '21:00 - 05:00', icon: '🌌', key: 'night', start: 21, end: 5 },
  ];

  const taskCountByTimeWindow = { earlyMorning: 0, lateMorning: 0, afternoon: 0, evening: 0, night: 0 };
  const moodCountByTimeWindow = { earlyMorning: 0, lateMorning: 0, afternoon: 0, evening: 0, night: 0 };
  const moodSumByTimeWindow = { earlyMorning: 0, lateMorning: 0, afternoon: 0, evening: 0, night: 0 };

  const getTimeWindowKey = (hour: number) => {
    if (hour >= 5 && hour < 9) return 'earlyMorning';
    if (hour >= 9 && hour < 12) return 'lateMorning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
  };

  analysisTasks.forEach(task => {
    const dateStr = hasCompletedTasks ? task.completedAt : task.dueDate;
    if (dateStr) {
      const hour = new Date(dateStr).getHours();
      const key = getTimeWindowKey(hour);
      taskCountByTimeWindow[key]++;
    }
  });

  moodLogs.forEach(log => {
    const hour = new Date(log.timestamp).getHours();
    const key = getTimeWindowKey(hour);
    moodSumByTimeWindow[key] += log.score;
    moodCountByTimeWindow[key]++;
  });

  const timeOfDayData = timeWindows.map(w => {
    const completions = taskCountByTimeWindow[w.key];
    const avgMood = moodCountByTimeWindow[w.key] > 0 ? Number((moodSumByTimeWindow[w.key] / moodCountByTimeWindow[w.key]).toFixed(1)) : 0;
    return {
      name: w.label,
      'Completed Tasks': completions,
      'Avg Mood Score': avgMood,
      emoji: w.icon
    };
  });

  let peakTimeWindowLabel = 'None Yet';
  let maxTimeCompletions = 0;
  timeWindows.forEach(w => {
    if (taskCountByTimeWindow[w.key] > maxTimeCompletions) {
      maxTimeCompletions = taskCountByTimeWindow[w.key];
      peakTimeWindowLabel = `${w.icon} ${w.label} (${w.range})`;
    }
  });

  // Mood Distribution
  const moodDistributionMap: Record<MoodType, number> = {
    HAPPY: 0, ENERGETIC: 0, FOCUSED: 0, CALM: 0, TIRED: 0, STRESSED: 0, ANXIOUS: 0
  };
  moodLogs.forEach(log => {
    moodDistributionMap[log.mood]++;
  });

  const pieChartData = Object.keys(moodDistributionMap)
    .map(key => ({
      name: MOODS_METADATA[key as MoodType].label,
      value: moodDistributionMap[key as MoodType],
      emoji: MOODS_METADATA[key as MoodType].emoji
    }))
    .filter(d => d.value > 0);

  // Focus Advisor Logic
  const getInsights = () => {
    if (moodLogs.length === 0) {
      return {
        title: 'Cognitive Alignment Active 📈',
        desc: 'Log your first focus alignment sentiment to unlock mental headroom analytics and correlation insights.'
      };
    }

    const totalLogs = moodLogs.length;
    const focusCount = moodLogs.filter(l => l.mood === 'FOCUSED').length;
    const energyCount = moodLogs.filter(l => l.mood === 'ENERGETIC').length;
    const stressCount = moodLogs.filter(l => l.mood === 'STRESSED').length;
    
    if (focusCount > totalLogs * 0.3) {
      return {
        title: 'Outstanding Flow State Alignment 🧠',
        desc: `You have reported being in a Deep Focus state for ${Math.round((focusCount/totalLogs)*100)}% of your logs. This is highly aligned with your high-urgency milestones. Reserve this block for non-linear, high-complexity tasks.`
      };
    }

    if (stressCount > totalLogs * 0.25) {
      return {
        title: 'Mitigate Workspace Overdrive 🚨',
        desc: `Excess stress is detected in ${Math.round((stressCount/totalLogs)*100)}% of metrics. Focus velocity typically experiences drops on dense days. Restructure milestones or use Pomodoro blocks to balance workloads.`
      };
    }

    if (energyCount > totalLogs * 0.2) {
      return {
        title: 'Peak High-Velocity Sprint Mode ⚡',
        desc: `High velocity states match your peak milestone completion logs. Leverage these periods to clear backlogs, conduct high-intensity reviews, or tackle multi-sprint deliverables.`
      };
    }

    return {
      title: 'Optimal Workspace Equilibrium ⚖️',
      desc: `Your focus metrics display excellent equilibrium across multiple states! Your peak output window coordinates with ${peakTimeWindowLabel || 'scheduled sprints'}. Design your roadmap to respect these energetic patterns.`
    };
  };

  const insights = getInsights();

  return (
    <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6 card-3d">
      
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100/30 dark:border-indigo-900/35 rounded-xl text-indigo-600 shadow-sm badge-3d">
            <SmilePlus className="w-5 h-5 text-indigo-500" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-800 dark:text-slate-200 font-sans tracking-tight">Focus Alignment & Cognitive Sentiment Lab 📊</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider font-mono">Track daily mental focus states, and cross-analyze how psychological alignment impacts milestone velocity.</p>
          </div>
        </div>

        <div className="flex gap-2 shrink-0">
          <button
            onClick={handleResetToDemo}
            title="Pre-seed historical focus logs"
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-[10px] font-black tracking-wider uppercase flex items-center gap-1.5 cursor-pointer transition-all btn-3d"
          >
            <RefreshCcw className="w-3.5 h-3.5" /> Seed Demo Logs
          </button>
          {moodLogs.length > 0 && (
            <button
              onClick={handleClearAll}
              title="Clear logged data"
              className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 hover:border-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 rounded-xl text-[10px] font-black tracking-wider uppercase flex items-center gap-1.5 cursor-pointer transition-all btn-3d"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Logs
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Logging and Core Insight Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Logger Card */}
        <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-850 rounded-2xl p-5 shadow-inner space-y-4 lg:col-span-1 input-3d">
          <h3 className="text-xs font-black uppercase font-mono tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <span>📝</span> Log Your Headspace
          </h3>
          
          <form onSubmit={handleLogMood} className="space-y-4">
            {/* Mood selector grid */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase font-mono text-slate-400">Current Focus State</label>
              <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-2">
                {(Object.keys(MOODS_METADATA) as MoodType[]).map((m) => {
                  const meta = MOODS_METADATA[m];
                  const isSelected = selectedMood === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSelectedMood(m)}
                      title={`${meta.label}: ${meta.desc}`}
                      className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer btn-3d ${
                        isSelected 
                          ? 'bg-gradient-to-br from-indigo-50 to-indigo-100/60 dark:from-indigo-950 dark:to-indigo-900/30 border-indigo-400 scale-105 shadow-sm ring-2 ring-indigo-500/20' 
                          : 'bg-white dark:bg-slate-950 hover:bg-indigo-50/10 border-slate-200 dark:border-slate-800/80 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <span className="text-xl select-none leading-none mt-1">{meta.emoji}</span>
                      <span className="text-[8px] font-black text-slate-600 dark:text-slate-300 truncate max-w-full pb-0.5">{meta.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Note Input */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase font-mono text-slate-400">Work Context / Blockers</label>
              <textarea
                value={moodNotes}
                onChange={(e) => setMoodNotes(e.target.value)}
                placeholder="e.g. Sipping espresso, structuring code deliverables, resolving sprint latency issues..."
                rows={2}
                className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white dark:bg-slate-950 font-semibold input-3d"
              />
            </div>

            {/* Backlog Date Picker */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-black uppercase font-mono text-slate-400">Log Date & Time</label>
                <span className="text-[8px] font-mono font-black text-indigo-500 dark:text-indigo-400 uppercase tracking-wider">Backlog adjustment</span>
              </div>
              <input
                type="datetime-local"
                value={customDateTime}
                onChange={(e) => setCustomDateTime(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white dark:bg-slate-950 font-mono font-bold input-3d"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={!selectedMood}
              className={`w-full py-2.5 rounded-xl text-[10px] font-black tracking-wider uppercase flex items-center justify-center gap-1.5 transition-all ${
                selectedMood 
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm cursor-pointer active:scale-95 btn-3d-indigo' 
                  : 'bg-slate-100 dark:bg-slate-950 text-slate-400 dark:text-slate-700 cursor-not-allowed border border-slate-200/50 dark:border-slate-850'
              }`}
            >
              <Plus className="w-4 h-4" /> Log Alignment Metric
            </button>
          </form>
        </div>

        {/* Analytics Summary & Insights */}
        <div className="lg:col-span-2 space-y-4 flex flex-col justify-between">
          
          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl p-4 flex items-center gap-3 input-3d">
              <div className="p-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-indigo-500 badge-3d">
                <CalendarIcon className="w-5 h-5 text-indigo-500" />
              </div>
              <div>
                <span className="text-[8px] font-black uppercase font-mono text-slate-400 dark:text-slate-500 block">Peak Performance Day</span>
                <h4 className="text-sm font-black text-slate-800 dark:text-slate-200 font-mono mt-0.5">{peakDayName}</h4>
                <p className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider font-mono">Based on task completions</p>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl p-4 flex items-center gap-3 input-3d">
              <div className="p-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-teal-650 dark:text-teal-450 badge-3d">
                <Clock className="w-5 h-5 text-teal-600" />
              </div>
              <div>
                <span className="text-[8px] font-black uppercase font-mono text-slate-400 dark:text-slate-500 block">Peak Performance Period</span>
                <h4 className="text-xs font-black text-slate-850 dark:text-slate-200 font-mono mt-1 truncate">{peakTimeWindowLabel}</h4>
                <p className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider font-mono">Highest milestone completion density</p>
              </div>
            </div>

          </div>

          {/* Cognitive Coaching Card */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 border border-indigo-900/30 rounded-2xl p-5 text-indigo-50 flex-1 flex flex-col justify-between space-y-3 shadow-md relative overflow-hidden">
            <div className="absolute -right-6 -bottom-6 opacity-5 pointer-events-none">
              <Brain className="w-28 h-28 text-white fill-current" />
            </div>

            <div className="flex items-center gap-1.5 pb-2 border-b border-indigo-900/40">
              <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse shrink-0" />
              <span className="text-[9px] font-black uppercase tracking-wider font-mono text-indigo-400">Sprint Headspace Advisor 🌌</span>
            </div>
            
            <div className="space-y-1">
              <h4 className="text-xs font-black font-mono text-indigo-300 uppercase tracking-wide">
                {insights.title}
              </h4>
              <p className="text-[11px] text-slate-350 leading-relaxed font-semibold">
                {insights.desc}
              </p>
            </div>

            <div className="pt-2.5 border-t border-indigo-900/40 flex items-center justify-between text-[8px] font-mono font-black text-slate-500 uppercase tracking-wider">
              <span className="flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                This module correlates completed deliverables with daily focus logs.
              </span>
              <span className="text-indigo-400 font-bold">{moodLogs.length} logs recorded</span>
            </div>
          </div>

        </div>

      </div>

      {/* Charts Visualization Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* Day of Week Chart */}
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl p-4 shadow-sm flex flex-col justify-between min-h-[300px] card-3d">
          <div>
            <h4 className="text-xs font-black uppercase font-mono tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-indigo-500" />
              Velocity & Focus by Day
            </h4>
            <p className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider font-mono mt-0.5 mb-3">
              Bar: Milestones Completed | Line: Average headspace score (1-5)
            </p>
          </div>

          <div className="h-48 w-full text-[9px] font-mono">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={dayOfWeekData}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                <YAxis yAxisId="left" stroke="#10b981" fontSize={8} tickLine={false} axisLine={false} width={15} />
                <YAxis yAxisId="right" orientation="right" stroke="#6366f1" fontSize={8} tickLine={false} axisLine={false} width={15} domain={[0, 5]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', fontSize: '10px', fontFamily: 'monospace', color: '#f8fafc' }}
                  labelStyle={{ fontWeight: 'bold', color: '#f8fafc' }}
                />
                <Bar yAxisId="left" dataKey="Completed Tasks" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="Avg Mood Score" stroke="#6366f1" strokeWidth={2} dot={{ r: 3, fill: '#6366f1' }} activeDot={{ r: 5 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Time of Day Hourly Productivity Area Chart */}
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl p-4 shadow-sm flex flex-col justify-between min-h-[300px] card-3d">
          <div>
            <h4 className="text-xs font-black uppercase font-mono tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-teal-600" />
              Hourly Productivity Curve
            </h4>
            <p className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider font-mono mt-0.5 mb-3">
              Milestone density distribution across active daytime intervals
            </p>
          </div>

          <div className="h-48 w-full text-[9px] font-mono">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeOfDayData}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={8} tickLine={false} axisLine={false} width={15} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', fontSize: '10px', fontFamily: 'monospace', color: '#f8fafc' }}
                />
                <Area type="monotone" dataKey="Completed Tasks" stroke="#0d9488" fillOpacity={0.15} fill="url(#colorTasks)" strokeWidth={2} />
                <defs>
                  <linearGradient id="colorTasks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0}/>
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Mood Distribution Pie Chart */}
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl p-4 shadow-sm flex flex-col justify-between min-h-[300px] card-3d">
          <div>
            <h4 className="text-xs font-black uppercase font-mono tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-indigo-500" />
              Focus Distribution Breakdown
            </h4>
            <p className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider font-mono mt-0.5 mb-3">
              Aggregated distribution of logged focus states
            </p>
          </div>

          <div className="h-48 w-full flex items-center justify-center relative">
            {pieChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', fontSize: '10px', fontFamily: 'monospace', color: '#f8fafc' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-6">
                <Smile className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                <span className="text-[10px] font-mono text-slate-400 font-black uppercase">No records logged</span>
              </div>
            )}
            
            {pieChartData.length > 0 && (
              <div className="absolute flex flex-col items-center justify-center pointer-events-none select-none">
                <span className="text-xl leading-none">🧠</span>
                <span className="text-[8px] font-black uppercase font-mono text-slate-400 mt-1">Focus state</span>
              </div>
            )}
          </div>

          {/* Tiny legend listing */}
          <div className="flex flex-wrap gap-1.5 justify-center mt-2 max-h-[40px] overflow-y-auto">
            {pieChartData.map((d, index) => (
              <span key={d.name} className="text-[8px] font-mono font-black border border-slate-200 dark:border-slate-800 px-1.5 py-0.5 rounded bg-slate-50 dark:bg-slate-900 flex items-center gap-0.5" style={{ borderColor: COLORS[index % COLORS.length] }}>
                <span>{d.emoji}</span> {d.name} ({d.value})
              </span>
            ))}
          </div>
        </div>

      </div>

      {/* Mood Entry Logs History Timeline */}
      <div className="space-y-3">
        <h3 className="text-xs font-black uppercase font-mono tracking-wider text-slate-850 dark:text-slate-200 flex items-center gap-1.5">
          <span>📖</span> Historical Focus Alignment Logs
        </h3>

        {moodLogs.length === 0 ? (
          <div className="text-center py-10 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <Smile className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <p className="text-xs font-black uppercase tracking-wider font-mono text-slate-850 dark:text-slate-200">Headspace timeline is clear</p>
            <p className="text-[10px] text-slate-450 dark:text-slate-500 mt-1 font-semibold leading-normal">Log your current headspace alignment above, or pre-seed sample logs to unlock analytics.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[350px] overflow-y-auto pr-1">
            {moodLogs.map((log) => {
              const meta = MOODS_METADATA[log.mood];
              const logDate = new Date(log.timestamp);
              
              return (
                <div 
                  key={log.id} 
                  className={`border rounded-2xl p-3.5 bg-white dark:bg-[#0f172a] border-slate-200 dark:border-slate-850/80 hover:border-slate-300 dark:hover:border-slate-750 flex flex-col justify-between space-y-2 relative group overflow-hidden card-3d`}
                >
                  {/* Energy Score Micro Circles */}
                  <div className="absolute top-3.5 right-3.5 flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span 
                        key={i} 
                        className={`w-1.5 h-1.5 rounded-full ${
                          i < log.score 
                            ? 'bg-gradient-to-br from-indigo-500 to-indigo-650' 
                            : 'bg-slate-100 dark:bg-slate-800'
                        }`} 
                      />
                    ))}
                  </div>

                  <div className="flex items-start gap-3">
                    {/* Emoji Sphere */}
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 text-xl shadow-xs ${meta.color} ${meta.borderColor} badge-3d`}>
                      {meta.emoji}
                    </div>

                    <div className="space-y-0.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`text-[9px] font-black uppercase font-mono px-1.5 py-0.5 border rounded-md ${meta.textColor} ${meta.color} ${meta.borderColor} badge-3d`}>
                          {meta.label}
                        </span>
                        <span className="text-[9px] text-slate-400 dark:text-slate-550 font-mono font-black">
                          {logDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} at {logDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      
                      {log.notes ? (
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 leading-relaxed pt-1 select-text">
                          "{log.notes}"
                        </p>
                      ) : (
                        <p className="text-[10px] font-mono text-slate-300 dark:text-slate-600 font-black italic pt-1">
                          No notes recorded for this alignment period
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-50 dark:border-slate-850/80 flex justify-between items-center text-[8.5px] font-mono">
                    <span className="text-slate-400 dark:text-slate-500 font-bold flex items-center gap-0.5">
                      <Clock className="w-3 h-3 text-slate-300 dark:text-slate-700" /> 
                      {daysOfWeek[logDate.getDay()]}
                    </span>
                    <button
                      onClick={() => handleDeleteLog(log.id)}
                      className="text-slate-400 dark:text-slate-500 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded border border-transparent hover:border-rose-150 transition-all cursor-pointer p-1 active:scale-95 btn-3d"
                      title="Delete Entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
