import { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  Circle, 
  Plus, 
  Trash2, 
  Sparkles, 
  Award, 
  Flame, 
  Compass, 
  Activity
} from 'lucide-react';

interface Habit {
  id: string;
  title: string;
  completed: boolean;
  lastCompletedDate?: string; // Format: YYYY-MM-DD
  streak: number;
}

const DEFAULT_HABITS: Habit[] = [
  { id: 'habit-1', title: 'Hydrate & maintain physical focus 💧', completed: false, streak: 0 },
  { id: 'habit-2', title: 'Perform 10-minute physical active stretch 🧘', completed: false, streak: 0 },
  { id: 'habit-3', title: 'Take 3 mindful breathing cycles ⏱️', completed: false, streak: 0 },
  { id: 'habit-4', title: 'Review today\'s top sprint deliverables 🎯', completed: false, streak: 0 }
];

export default function DailyHabits() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [showCelebrate, setShowCelebrate] = useState(false);

  // Get current date string (YYYY-MM-DD)
  const getTodayDateString = () => {
    const d = new Date();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${month}-${day}`;
  };

  // Load habits and check for 24-hour reset on mount
  useEffect(() => {
    const saved = localStorage.getItem('orbit-daily-routines') || localStorage.getItem('magical-daily-habits');
    const today = getTodayDateString();
    
    let loadedHabits: Habit[] = [];
    if (saved) {
      try {
        loadedHabits = JSON.parse(saved);
      } catch (e) {
        loadedHabits = [...DEFAULT_HABITS];
      }
    } else {
      loadedHabits = [...DEFAULT_HABITS];
    }

    // Check if we need to reset/update daily completion status
    const updatedHabits = loadedHabits.map(habit => {
      if (habit.completed && habit.lastCompletedDate !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayMonth = String(yesterday.getMonth() + 1).padStart(2, '0');
        const yesterdayDay = String(yesterday.getDate()).padStart(2, '0');
        const yesterdayStr = `${yesterday.getFullYear()}-${yesterdayMonth}-${yesterdayDay}`;

        const maintainedStreak = habit.lastCompletedDate === yesterdayStr;
        return {
          ...habit,
          completed: false,
          streak: maintainedStreak ? habit.streak : 0
        };
      }
      return habit;
    });

    setHabits(updatedHabits);
    localStorage.setItem('orbit-daily-routines', JSON.stringify(updatedHabits));
  }, []);

  // Save habits helper
  const saveHabits = (newHabits: Habit[]) => {
    setHabits(newHabits);
    localStorage.setItem('orbit-daily-routines', JSON.stringify(newHabits));
  };

  // Toggle Completion
  const toggleHabit = (id: string) => {
    const today = getTodayDateString();
    const originalHabits = [...habits];
    
    const updated = habits.map(habit => {
      if (habit.id === id) {
        const nextCompleted = !habit.completed;
        let nextStreak = habit.streak;
        
        if (nextCompleted) {
          nextStreak += 1;
        } else {
          nextStreak = Math.max(0, nextStreak - 1);
        }

        return {
          ...habit,
          completed: nextCompleted,
          lastCompletedDate: nextCompleted ? today : undefined,
          streak: nextStreak
        };
      }
      return habit;
    });

    saveHabits(updated);

    // Trigger celebration if all are completed now and weren't all completed before
    const wasAllCompleted = originalHabits.length > 0 && originalHabits.every(h => h.completed);
    const isAllCompletedNow = updated.length > 0 && updated.every(h => h.completed);
    
    if (isAllCompletedNow && !wasAllCompleted) {
      setShowCelebrate(true);
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-84.wav'); // Soft chime
      audio.volume = 0.15;
      audio.play().catch(() => {});
      setTimeout(() => setShowCelebrate(false), 5000);
    }
  };

  // Add custom habit
  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;

    const newHabit: Habit = {
      id: `custom-habit-${Date.now()}`,
      title: newHabitTitle.trim(),
      completed: false,
      streak: 0
    };

    saveHabits([...habits, newHabit]);
    setNewHabitTitle('');
  };

  // Delete habit
  const handleDeleteHabit = (id: string) => {
    const filtered = habits.filter(h => h.id !== id);
    saveHabits(filtered);
  };

  const completedCount = habits.filter(h => h.completed).length;
  const totalCount = habits.length;
  const percentCompleted = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="card-3d p-5 md:p-6 space-y-4 relative overflow-hidden bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800">
      
      {/* Celebration overlay */}
      {showCelebrate && (
        <div className="absolute inset-0 bg-slate-900/10 dark:bg-slate-950/30 backdrop-blur-[1.5px] flex flex-col items-center justify-center text-center p-4 z-10 animate-fadeIn">
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl animate-bounce max-w-xs space-y-2 card-3d">
            <Sparkles className="w-8 h-8 text-indigo-500 mx-auto animate-pulse" />
            <h4 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest font-mono">Performance Unlocked</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
              All daily routines check-marked! High-velocity sprint performance is optimized.
            </p>
          </div>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/60 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100/30 dark:border-indigo-900/30 rounded-xl text-indigo-600 dark:text-indigo-400 badge-3d">
            <Activity className="w-4 h-4 text-indigo-500" />
          </div>
          <div>
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5 font-mono">
              Daily High-Performance Routines <span className="text-[9px] bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full font-mono font-black">24H RESET</span>
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold font-mono uppercase tracking-wider">
              Forge high-discipline sprint habits. Routines automatically cycle and reset daily.
            </p>
          </div>
        </div>

        {/* Dynamic progress badge */}
        {totalCount > 0 && (
          <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/60 px-3 py-1.5 rounded-xl border border-slate-150 dark:border-slate-800 shrink-0 badge-3d">
            <div className="text-right">
              <span className="text-[9px] font-black font-mono text-slate-400 dark:text-slate-500 block uppercase">ROUTINE TRACK</span>
              <span className="text-xs font-black text-slate-700 dark:text-slate-300 font-mono">
                {completedCount}/{totalCount} <span className="text-[10px] text-slate-500 font-medium">({percentCompleted}%)</span>
              </span>
            </div>
            
            {/* Visual Mini Progress Bar */}
            <div className="w-10 h-10 relative flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  className="stroke-slate-100 dark:stroke-slate-800 fill-none"
                  strokeWidth="3.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  className="stroke-indigo-600 dark:stroke-indigo-500 fill-none transition-all duration-500"
                  strokeWidth="3.5"
                  strokeDasharray="88"
                  strokeDashoffset={88 - (88 * percentCompleted) / 100}
                  strokeLinecap="round"
                />
              </svg>
              {percentCompleted === 100 ? (
                <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400 absolute" />
              ) : (
                <span className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 absolute font-mono">{percentCompleted}%</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Habit Items Grid/List */}
      {totalCount === 0 ? (
        <div className="text-center py-6 bg-slate-50/50 dark:bg-slate-950/30 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-4 text-slate-450 input-3d">
          <Compass className="w-8 h-8 text-slate-350 mx-auto mb-2 animate-pulse" />
          <p className="text-[10px] font-black uppercase tracking-wider font-mono">No Daily Routines Configured</p>
          <p className="text-[9px] font-semibold text-slate-400">Add routine checkpoints below to build long-term momentum.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {habits.map((habit) => {
            const isCompleted = habit.completed;
            return (
              <div
                key={habit.id}
                id={`daily-habit-${habit.id}`}
                className={`flex items-center justify-between p-3.5 rounded-xl border transition-all duration-200 select-none ${
                  isCompleted
                    ? 'bg-emerald-500/5 dark:bg-emerald-500/3 border-emerald-500/20 text-slate-500'
                    : 'bg-white dark:bg-[#0f172a] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm hover:-translate-y-[1px]'
                }`}
              >
                <div 
                  onClick={() => toggleHabit(habit.id)}
                  className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                >
                  <button className="shrink-0 focus:outline-none transition-transform active:scale-90">
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 dark:text-slate-700 hover:text-indigo-500 transition-all" />
                    )}
                  </button>
                  
                  <div className="min-w-0">
                    <p className={`text-xs font-semibold leading-snug truncate ${
                      isCompleted 
                        ? 'text-slate-400 dark:text-slate-600 line-through' 
                        : 'text-slate-800 dark:text-slate-200'
                    }`}>
                      {habit.title}
                    </p>
                    
                    {/* Habit Streak Badge */}
                    {habit.streak > 0 && (
                      <div className="flex items-center gap-0.5 text-[9px] font-black font-mono text-amber-500 dark:text-amber-405 mt-0.5">
                        <Flame className="w-3 h-3 fill-amber-500 animate-pulse" />
                        <span>STREAK: {habit.streak} DAYS</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Delete button */}
                <button
                  id={`delete-habit-${habit.id}`}
                  onClick={() => handleDeleteHabit(habit.id)}
                  className="p-1 rounded-lg border border-transparent hover:border-red-150 hover:bg-red-50/60 dark:hover:bg-red-950/20 text-slate-300 hover:text-rose-500 transition-all cursor-pointer shrink-0 ml-2"
                  title="Remove Routine"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Add Habit Form */}
      <form onSubmit={handleAddHabit} className="flex gap-2 items-center pt-1">
        <input
          id="new-habit-input"
          type="text"
          value={newHabitTitle}
          onChange={(e) => setNewHabitTitle(e.target.value)}
          placeholder="Type a new daily routine checkpoint (e.g. Back up database, review KPIs)..."
          maxLength={60}
          className="flex-1 px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 transition-all font-mono input-3d"
        />
        <button
          id="add-habit-btn"
          type="submit"
          disabled={!newHabitTitle.trim()}
          className="px-3.5 py-1.5 btn-3d-indigo text-white font-extrabold uppercase text-[10px] tracking-wider rounded-xl transition-all shadow-sm flex items-center gap-1 shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Routine</span>
        </button>
      </form>

    </div>
  );
}
