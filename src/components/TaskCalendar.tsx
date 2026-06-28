import React, { useState } from 'react';
import { Task } from '../types';
import { 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  Calendar, 
  Trash2, 
  ShieldAlert, 
  Play, 
  CheckCircle2, 
  Circle, 
  AlertTriangle,
  Award,
  Flame,
  Activity,
  Sparkles,
  Zap,
  BarChart2,
  Info,
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface TaskCalendarProps {
  filteredTasks: Task[];
  onToggleSubTask: (taskId: string, subTaskId: string) => void;
  onCompleteTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onGeneratePlan: (task: Task) => void;
  onTriggerGuardian: (task: Task) => void;
  selectedCategory: string | null;
  setSelectedCategory: (cat: string | null) => void;
}

const CircularProgress = ({ value, size = 36, strokeWidth = 3.5 }: { value: number; size?: number; strokeWidth?: number }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (value / 100) * circumference;

  let progressColor = 'stroke-indigo-500';
  let textAccent = 'text-slate-800 dark:text-slate-200';
  if (value === 100) {
    progressColor = 'stroke-emerald-500';
    textAccent = 'text-emerald-600 dark:text-emerald-400';
  } else if (value > 0) {
    progressColor = 'stroke-indigo-400';
    textAccent = 'text-indigo-650 dark:text-indigo-400';
  } else {
    progressColor = 'stroke-slate-300 dark:stroke-slate-700';
    textAccent = 'text-slate-500';
  }

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg className="w-full h-full transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          className="stroke-slate-100 dark:stroke-slate-800/80 fill-none"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          className={`${progressColor} fill-none transition-all duration-500 ease-out`}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className={`absolute text-[9px] font-black font-mono ${textAccent}`}>
        {value}%
      </span>
    </div>
  );
};

export default function TaskCalendar({
  filteredTasks,
  onToggleSubTask,
  onCompleteTask,
  onDeleteTask,
  onGeneratePlan,
  onTriggerGuardian,
  selectedCategory,
  setSelectedCategory,
}: TaskCalendarProps) {
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date | null>(new Date());
  const [expandedTask, setExpandedTask] = useState<string | null>(null);

  const [showProductivity, setShowProductivity] = useState(true);
  const [dailyFocusGoal, setDailyFocusGoal] = useState<number>(120); // Daily target focus in minutes

  const [viewType, setViewType] = useState<'MONTH' | 'THIRTY_DAYS'>('MONTH');
  const [thirtyDaysOffset, setThirtyDaysOffset] = useState<number>(0);

  const getTasksForDate = (y: number, m: number, d: number) => {
    return filteredTasks.filter(t => {
      const dueDate = new Date(t.dueDate);
      return dueDate.getFullYear() === y && dueDate.getMonth() === m && dueDate.getDate() === d;
    });
  };

  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();

  // Month Calculations for Productivity Analysis
  const currentMonthTasks = filteredTasks.filter(t => {
    const d = new Date(t.dueDate);
    return d.getFullYear() === year && d.getMonth() === month;
  });

  const completedMonthTasks = currentMonthTasks.filter(t => t.status === 'COMPLETED');
  const monthCompletionRate = currentMonthTasks.length > 0 
    ? Math.round((completedMonthTasks.length / currentMonthTasks.length) * 100) 
    : 0;

  const totalMinutesScheduled = currentMonthTasks.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);
  const totalMinutesCompleted = completedMonthTasks.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);

  const highPriorityMonthTasks = currentMonthTasks.filter(t => t.urgency === 'HIGH');
  const completedHighPriorityMonthTasks = highPriorityMonthTasks.filter(t => t.status === 'COMPLETED');

  // Find overloaded days (> 3 tasks)
  const daysMap: Record<number, number> = {};
  currentMonthTasks.forEach(t => {
    const dayNum = new Date(t.dueDate).getDate();
    daysMap[dayNum] = (daysMap[dayNum] || 0) + 1;
  });
  const overloadedDays = Object.keys(daysMap).filter(d => daysMap[Number(d)] > 3).map(Number);

  // --- Continuous 30-Day Calculations ---
  const getThirtyDays = () => {
    const list = [];
    const today = new Date();
    const startPoint = new Date(today);
    startPoint.setDate(today.getDate() + thirtyDaysOffset);

    for (let i = 0; i < 30; i++) {
      const d = new Date(startPoint);
      d.setDate(startPoint.getDate() + i);
      list.push({
        date: d,
        day: d.getDate(),
        month: d.getMonth(),
        year: d.getFullYear(),
        isCurrentMonth: true,
      });
    }
    return list;
  };

  const thirtyDaysList = getThirtyDays();

  const thirtyDaysTasks = filteredTasks.filter(t => {
    const dueDate = new Date(t.dueDate);
    const start = new Date(thirtyDaysList[0].date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(thirtyDaysList[29].date);
    end.setHours(23, 59, 59, 999);
    const time = dueDate.getTime();
    return time >= start.getTime() && time <= end.getTime();
  });

  const completedThirtyDaysTasks = thirtyDaysTasks.filter(t => t.status === 'COMPLETED');
  const thirtyDaysCompletionRate = thirtyDaysTasks.length > 0
    ? Math.round((completedThirtyDaysTasks.length / thirtyDaysTasks.length) * 100)
    : 0;

  const totalThirtyDaysMinutesScheduled = thirtyDaysTasks.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);
  const totalThirtyDaysMinutesCompleted = completedThirtyDaysTasks.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);

  let focusGoalsMetDays = 0;
  thirtyDaysList.forEach((dayObj) => {
    const dayTasks = getTasksForDate(dayObj.year, dayObj.month, dayObj.day);
    const dayCompletedMinutes = dayTasks
      .filter(t => t.status === 'COMPLETED')
      .reduce((acc, t) => acc + (t.durationMinutes || 0), 0);
    if (dayCompletedMinutes >= dailyFocusGoal && dayTasks.length > 0) {
      focusGoalsMetDays++;
    }
  });

  const getProductivityRank = (rate: number) => {
    if (rate === 100 && currentMonthTasks.length > 0) return { title: "Executive Director 👑", color: "text-indigo-700 bg-indigo-50 border border-indigo-200 dark:bg-indigo-950/35 dark:text-indigo-300 dark:border-indigo-900/40" };
    if (rate >= 80) return { title: "Lead Architect 🚀", color: "text-indigo-650 bg-indigo-50/50 border border-indigo-100 dark:bg-indigo-950/20 dark:text-indigo-450 dark:border-indigo-900/30" };
    if (rate >= 50) return { title: "Senior Analyst 📋", color: "text-teal-700 bg-teal-50 border border-teal-100 dark:bg-teal-950/20 dark:text-teal-400 dark:border-teal-900/35" };
    if (rate > 0) return { title: "Junior Associate ⚙️", color: "text-slate-700 bg-slate-50 border border-slate-200 dark:bg-slate-900 dark:text-slate-350 dark:border-slate-800" };
    return { title: "Inactive Status ⏱️", color: "text-slate-500 bg-slate-50/50 border border-slate-200 dark:bg-slate-900/20 dark:text-slate-450 dark:border-slate-800/80" };
  };

  const currentRank = getProductivityRank(monthCompletionRate);

  const getProductivityAdvice = () => {
    if (currentMonthTasks.length === 0) {
      return {
        title: "Fresh Canvas Ahead! 🎯",
        desc: "No tasks scheduled for this month yet. Map out some deliverables to start calculating your sprint planning index!",
        color: "text-slate-600 bg-slate-50 border border-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800"
      };
    }
    const overdueCount = currentMonthTasks.filter(t => {
      const isPast = new Date(t.dueDate).getTime() < Date.now();
      return isPast && t.status !== 'COMPLETED';
    }).length;

    if (overdueCount > 0) {
      return {
        title: "Critical Action Required! ⚠️",
        desc: `You have ${overdueCount} overdue deliverables this month. Let's trigger an Action Blueprint to clear backlog debt and restore velocity.`,
        color: "text-rose-700 bg-rose-500/5 border border-rose-200 dark:bg-rose-950/20 dark:text-rose-450 dark:border-rose-900/35"
      };
    }

    if (overloadedDays.length > 0) {
      return {
        title: "Workload Density Alert ⚖️",
        desc: `Day(s) ${overloadedDays.join(', ')} have heavy scheduling density (>3 tasks). Rearrange or balance tasks to optimize execution capability.`,
        color: "text-amber-700 bg-amber-50 border border-amber-100 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/35"
      };
    }

    if (monthCompletionRate >= 80) {
      return {
        title: "High Performance Achieved! 👑",
        desc: `Excellent discipline! You've successfully completed ${monthCompletionRate}% of scheduled deliverables. Outstanding output speed.`,
        color: "text-emerald-700 bg-emerald-500/5 border border-emerald-200 dark:bg-emerald-950/25 dark:text-emerald-400 dark:border-emerald-900/35"
      };
    }

    if (monthCompletionRate >= 50) {
      return {
        title: "Steady Performance Velocity 🚀",
        desc: "You have completed half of your monthly sprint deliverables. Maintain your momentum to close out the remaining milestones.",
        color: "text-indigo-700 bg-indigo-50 border border-indigo-150 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/35"
      };
    }

    return {
      title: "Tactical Execution Guidance 📈",
      desc: "Try executing high-impact, short-duration milestones first to clear simple deliverables and establish traction.",
      color: "text-indigo-750 bg-indigo-50 border border-indigo-150 dark:bg-indigo-950/20 dark:text-indigo-400"
    };
  };

  const coachAdvice = getProductivityAdvice();

  // Selected day focus stats
  const selectedDateTasks = selectedCalendarDate 
    ? getTasksForDate(selectedCalendarDate.getFullYear(), selectedCalendarDate.getMonth(), selectedCalendarDate.getDate())
    : [];
  const selectedDateDuration = selectedDateTasks.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);
  const selectedDateCompletedDuration = selectedDateTasks.filter(t => t.status === 'COMPLETED').reduce((acc, t) => acc + (t.durationMinutes || 0), 0);
  const selectedDateProgressPercent = dailyFocusGoal > 0 ? Math.min(100, Math.round((selectedDateCompletedDuration / dailyFocusGoal) * 100)) : 0;
  const isSelectedDateGoalMet = selectedDateCompletedDuration >= dailyFocusGoal;

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => new Date(y, m, 1).getDay();

  const totalDays = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const prevMonthDays = getDaysInMonth(year, month - 1);
  const prevDaysToRender = [];
  for (let i = firstDay - 1; i >= 0; i--) {
    prevDaysToRender.push({
      day: prevMonthDays - i,
      month: month === 0 ? 11 : month - 1,
      year: month === 0 ? year - 1 : year,
      isCurrentMonth: false,
    });
  }

  const currentDaysToRender = [];
  for (let d = 1; d <= totalDays; d++) {
    currentDaysToRender.push({
      day: d,
      month,
      year,
      isCurrentMonth: true,
    });
  }

  const totalGridCells = prevDaysToRender.length + currentDaysToRender.length;
  const nextMonthPadding = totalGridCells % 7 === 0 ? 0 : 7 - (totalGridCells % 7);
  const nextDaysToRender = [];
  for (let d = 1; d <= nextMonthPadding; d++) {
    nextDaysToRender.push({
      day: d,
      month: month === 11 ? 0 : month + 1,
      year: month === 11 ? year + 1 : year,
      isCurrentMonth: false,
    });
  }

  const allCalendarDays = [...prevDaysToRender, ...currentDaysToRender, ...nextDaysToRender];

  const isToday = (y: number, m: number, d: number) => {
    const today = new Date();
    return today.getFullYear() === y && today.getMonth() === m && today.getDate() === d;
  };

  const isCellSelected = (y: number, m: number, d: number) => {
    if (!selectedCalendarDate) return false;
    return selectedCalendarDate.getFullYear() === y && 
           selectedCalendarDate.getMonth() === m && 
           selectedCalendarDate.getDate() === d;
  };

  const handlePrevMonth = () => {
    setCalendarDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCalendarDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    const today = new Date();
    setCalendarDate(today);
    setSelectedCalendarDate(today);
  };

  const getPriorityBadgeColor = (val?: string) => {
    switch (val) {
      case 'HIGH': return 'bg-rose-50 text-rose-700 border border-rose-100 dark:bg-rose-950/25 dark:text-rose-400 dark:border-rose-900/30';
      case 'MEDIUM': return 'bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-950/25 dark:text-amber-400 dark:border-amber-900/30';
      case 'LOW': return 'bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/25 dark:text-emerald-400 dark:border-emerald-900/30';
      default: return 'bg-slate-50 text-slate-600 border border-slate-200';
    }
  };

  const getStatusIcon = (status: Task['status']) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500 font-bold" />;
      case 'RISK':
        return <AlertTriangle className="w-5 h-5 text-rose-500 animate-pulse" />;
      case 'IN_PROGRESS':
        return <Clock className="w-5 h-5 text-indigo-500" />;
      default:
        return <Circle className="w-5 h-5 text-slate-300 dark:text-slate-700 hover:text-indigo-500 transition-all" />;
    }
  };

  const calculateProgress = (task: Task) => {
    if (task.subTasks.length === 0) return task.status === 'COMPLETED' ? 100 : 0;
    const completedCount = task.subTasks.filter(st => st.completed).length;
    return Math.round((completedCount / task.subTasks.length) * 100);
  };

  const formatTimeLeft = (dueDateStr: string) => {
    const diff = new Date(dueDateStr).getTime() - Date.now();
    if (diff < 0) {
      return { text: 'Overdue ⚠️', critical: true };
    }
    const hours = Math.floor(diff / (3600 * 1000));
    if (hours === 0) {
      const mins = Math.floor(diff / (60 * 1000));
      return { text: `${mins}m left ⏱️`, critical: true };
    }
    if (hours < 12) {
      return { text: `${hours}h left ⏱️`, critical: true };
    }
    if (hours < 24) {
      return { text: `${hours}h left ⏳`, critical: false };
    }
    const days = Math.floor(hours / 24);
    return { text: `${days}d left 📅`, critical: false };
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Calendar Productivity Insights Panel */}
      <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4 card-3d">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100/30 dark:border-indigo-900/30 rounded-xl text-indigo-500 badge-3d">
              <BarChart2 className="w-5 h-5 text-indigo-500" />
            </div>
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-250 font-mono">
                Calendar Performance & Insights 📊
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider font-mono">
                Analyze complete milestone distribution, backlog overload, and productivity ratios.
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowProductivity(!showProductivity)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-[10px] font-black uppercase font-mono tracking-wider transition-all cursor-pointer btn-3d"
          >
            {showProductivity ? 'Hide Analytics' : 'Show Analytics'}
          </button>
        </div>

        {showProductivity && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-1 animate-fadeIn">
            {/* Left KPIs */}
            <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
              
              <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-150 dark:border-slate-850 rounded-2xl input-3d">
                <span className="text-[8px] font-black font-mono text-slate-400 dark:text-slate-500 block uppercase">COMPLETION RATE</span>
                <span className="text-lg font-black text-slate-800 dark:text-white font-mono mt-0.5 block">
                  {viewType === 'MONTH' ? monthCompletionRate : thirtyDaysCompletionRate}%
                </span>
                <span className="text-[9px] font-bold text-slate-400 block mt-1">
                  {viewType === 'MONTH' ? `${completedMonthTasks.length}/${currentMonthTasks.length}` : `${completedThirtyDaysTasks.length}/${thirtyDaysTasks.length}`} Milestones
                </span>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-150 dark:border-slate-850 rounded-2xl input-3d">
                <span className="text-[8px] font-black font-mono text-slate-400 dark:text-slate-500 block uppercase">FOCUS VELOCITY</span>
                <span className="text-lg font-black text-slate-800 dark:text-white font-mono mt-0.5 block">
                  {viewType === 'MONTH' 
                    ? Math.round(totalMinutesCompleted / 60) 
                    : Math.round(totalThirtyDaysMinutesCompleted / 60)} hrs
                </span>
                <span className="text-[9px] font-bold text-slate-400 block mt-1">
                  Completed out of {viewType === 'MONTH' ? Math.round(totalMinutesScheduled / 60) : Math.round(totalThirtyDaysMinutesScheduled / 60)}h scheduled
                </span>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-150 dark:border-slate-850 rounded-2xl input-3d">
                <span className="text-[8px] font-black font-mono text-slate-400 dark:text-slate-500 block uppercase">HIGH PRIORITY ACTION</span>
                <span className="text-lg font-black text-slate-800 dark:text-white font-mono mt-0.5 block">
                  {highPriorityMonthTasks.length > 0
                    ? Math.round((completedHighPriorityMonthTasks.length / highPriorityMonthTasks.length) * 100)
                    : 0}%
                </span>
                <span className="text-[9px] font-bold text-slate-400 block mt-1">
                  {completedHighPriorityMonthTasks.length}/{highPriorityMonthTasks.length} Completed
                </span>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-150 dark:border-slate-850 rounded-2xl input-3d">
                <span className="text-[8px] font-black font-mono text-slate-400 dark:text-slate-500 block uppercase">PERFORMANCE STATUS</span>
                <span className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-black mt-1.5 badge-3d ${currentRank.color}`}>
                  {currentRank.title}
                </span>
              </div>

            </div>

            {/* Smart Coaching Advice Prompt */}
            <div className="md:col-span-4 p-3.5 rounded-2xl input-3d flex flex-col justify-between space-y-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-850">
              <div className="space-y-1">
                <span className="text-[8px] font-black font-mono text-slate-400 dark:text-slate-500 block uppercase">AI SPRINT ADVICE</span>
                <h4 className="text-[11px] font-black text-slate-800 dark:text-slate-100 flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-indigo-500" />
                  {coachAdvice.title}
                </h4>
                <p className="text-[10px] text-slate-550 dark:text-slate-450 leading-relaxed font-semibold">
                  {coachAdvice.desc}
                </p>
              </div>

              {overloadedDays.length > 0 && (
                <div className="flex items-center gap-1 bg-amber-500/10 text-amber-650 px-2 py-0.5 rounded-lg text-[9px] font-black border border-amber-500/20 w-fit uppercase font-mono">
                  🚨 {overloadedDays.length} Dense Backlog Day(s) Detected
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Calendar Core Section (Left / Top) */}
        <div className="lg:col-span-8 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4 card-3d">
          
          {/* View Mode Toggle & General Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-3">
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-950 p-1 rounded-2xl border border-slate-200 dark:border-slate-850 input-3d">
              <button
                id="calendar-month-view-btn"
                onClick={() => setViewType('MONTH')}
                className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  viewType === 'MONTH'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-450 shadow-sm border border-slate-200 dark:border-slate-800 font-black'
                    : 'text-slate-400 hover:text-slate-650'
                }`}
              >
                Month Layout
              </button>
              <button
                id="calendar-thirty-view-btn"
                onClick={() => setViewType('THIRTY_DAYS')}
                className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  viewType === 'THIRTY_DAYS'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-450 shadow-sm border border-slate-200 dark:border-slate-800 font-black'
                    : 'text-slate-400 hover:text-slate-650'
                }`}
              >
                Continuous 30 Days
              </button>
            </div>

            {/* Custom Daily Focus Tracker Goal */}
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-2xl border border-slate-150 dark:border-slate-800 badge-3d">
              <span className="text-[9px] font-black font-mono text-slate-400 uppercase tracking-wider shrink-0">
                Daily Focus Target:
              </span>
              <input
                id="daily-focus-goal-input"
                type="number"
                min={15}
                max={480}
                step={15}
                value={dailyFocusGoal}
                onChange={(e) => setDailyFocusGoal(Number(e.target.value))}
                className="w-14 px-2 py-0.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-black text-center text-indigo-600 font-mono input-3d focus:outline-none"
              />
              <span className="text-[9px] font-bold text-slate-400 font-mono">mins</span>
            </div>
          </div>

          {viewType === 'MONTH' ? (
            <>
              {/* Calendar Month Navigation Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button
                    onClick={handlePrevMonth}
                    className="p-1.5 text-slate-500 hover:text-slate-850 hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-xl transition-all cursor-pointer btn-3d"
                    title="Previous Month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <h3 className="text-xs md:text-sm font-black text-slate-800 dark:text-slate-200 font-mono tracking-tight select-none px-3 bg-slate-50 dark:bg-slate-950 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800/80 uppercase">
                    📅 {monthNames[month]} {year}
                  </h3>
                  <button
                    onClick={handleNextMonth}
                    className="p-1.5 text-slate-500 hover:text-slate-850 hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-xl transition-all cursor-pointer btn-3d"
                    title="Next Month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={handleToday}
                  className="px-3.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl text-[10px] font-black tracking-wider uppercase transition-all cursor-pointer btn-3d"
                >
                  📅 Jump to Today
                </button>
              </div>

              {/* Days of week header */}
              <div className="grid grid-cols-7 gap-1 md:gap-2 text-center">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div key={day} className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono py-1">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar grid cells */}
              <div className="grid grid-cols-7 gap-1 md:gap-2">
                {allCalendarDays.map((dayObj, idx) => {
                  const dayTasks = getTasksForDate(dayObj.year, dayObj.month, dayObj.day);
                  const isTodayCell = isToday(dayObj.year, dayObj.month, dayObj.day);
                  const isSelectedCell = isCellSelected(dayObj.year, dayObj.month, dayObj.day);

                  return (
                    <div
                      key={`${dayObj.year}-${dayObj.month}-${dayObj.day}-${idx}`}
                      onClick={() => {
                        setSelectedCalendarDate(new Date(dayObj.year, dayObj.month, dayObj.day));
                      }}
                      className={`min-h-[84px] md:min-h-[100px] p-1.5 md:p-2 border rounded-2xl flex flex-col justify-between transition-all group cursor-pointer ${
                        dayObj.isCurrentMonth
                          ? 'bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-850'
                          : 'bg-slate-50/50 dark:bg-slate-900/10 text-slate-400 dark:text-slate-600 border-slate-100/50 dark:border-slate-850/50'
                      } ${
                        isTodayCell 
                          ? 'ring-2 ring-indigo-500 bg-indigo-500/5 dark:bg-indigo-500/3 shadow-sm' 
                          : ''
                      } ${
                        isSelectedCell 
                          ? 'ring-2 ring-indigo-600 dark:ring-indigo-500 bg-indigo-600/5 dark:bg-indigo-950/20 border-indigo-300 dark:border-indigo-800' 
                          : 'hover:border-indigo-400 hover:shadow-xs'
                      }`}
                    >
                      {/* Day number block */}
                      <div className="flex justify-between items-center">
                        <span
                          className={`text-[10px] font-extrabold font-mono w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                            isTodayCell
                              ? 'bg-indigo-600 text-white font-black'
                              : isSelectedCell
                              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-400 font-black'
                              : 'text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400'
                          }`}
                        >
                          {dayObj.day}
                        </span>
                        {dayTasks.length > 0 && (
                          <span className="text-[8px] font-mono text-slate-400 dark:text-slate-500 font-black px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 hidden sm:inline-block">
                            {dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'}
                          </span>
                        )}
                      </div>

                      {/* Day items micro listing */}
                      <div className="mt-1 space-y-1">
                        {/* Desktop list */}
                        <div className="hidden md:block space-y-0.5">
                          {dayTasks.slice(0, 3).map((task) => {
                            let badgeStyle = 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-900 dark:text-slate-400';
                            if (task.status === 'COMPLETED') {
                              badgeStyle = 'bg-emerald-500/5 text-emerald-700 border-emerald-500/10 line-through';
                            } else if (task.status === 'RISK') {
                              badgeStyle = 'bg-rose-500/5 text-rose-750 border-rose-500/10';
                            } else if (task.status === 'IN_PROGRESS') {
                              badgeStyle = 'bg-indigo-500/5 text-indigo-700 border-indigo-500/10';
                            } else if (task.urgency === 'HIGH') {
                              badgeStyle = 'bg-slate-100 text-indigo-650 border-slate-200';
                            }

                            return (
                              <div
                                key={task.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedTask(expandedTask === task.id ? null : task.id);
                                  setSelectedCalendarDate(new Date(dayObj.year, dayObj.month, dayObj.day));
                                }}
                                className={`text-[9px] px-1 py-0.5 rounded border font-black truncate max-w-full transition-all hover:scale-105 ${badgeStyle}`}
                                title={task.title}
                              >
                                {task.title}
                              </div>
                            );
                          })}
                          {dayTasks.length > 3 && (
                            <div className="text-[8px] font-mono font-black text-indigo-500 dark:text-indigo-400 text-right px-1 select-none">
                              + {dayTasks.length - 3} more
                            </div>
                          )}
                        </div>

                        {/* Mobile indicator dots */}
                        <div className="flex md:hidden flex-wrap gap-0.5 pt-1 items-center justify-center">
                          {dayTasks.slice(0, 4).map((task) => {
                            let dotStyle = 'bg-slate-300';
                            if (task.status === 'COMPLETED') dotStyle = 'bg-emerald-500';
                            else if (task.status === 'RISK') dotStyle = 'bg-rose-500 animate-pulse';
                            else if (task.status === 'IN_PROGRESS') dotStyle = 'bg-indigo-500';
                            else dotStyle = 'bg-indigo-400';

                            return (
                              <span
                                key={task.id}
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotStyle}`}
                                title={task.title}
                              />
                            );
                          })}
                          {dayTasks.length > 4 && (
                            <span className="text-[7px] font-black text-indigo-500 dark:text-indigo-400 font-mono">
                              +
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              {/* 30-Day Sprint Navigation Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setThirtyDaysOffset(thirtyDaysOffset - 30)}
                    className="p-1.5 text-slate-500 hover:text-slate-850 hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-[10px] font-black uppercase font-mono btn-3d"
                    title="Previous 30 Days"
                  >
                    <ChevronLeft className="w-4 h-4" /> -30 Days
                  </button>
                  <h3 className="text-xs md:text-sm font-black text-slate-800 dark:text-slate-200 font-mono tracking-tight select-none px-3 bg-slate-50 dark:bg-slate-950 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
                    📅 {thirtyDaysList[0].date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} to {thirtyDaysList[29].date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </h3>
                  <button
                    onClick={() => setThirtyDaysOffset(thirtyDaysOffset + 30)}
                    className="p-1.5 text-slate-500 hover:text-slate-850 hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-[10px] font-black uppercase font-mono btn-3d"
                    title="Next 30 Days"
                  >
                    +30 Days <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={() => setThirtyDaysOffset(0)}
                  className="px-3.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-300 hover:bg-slate-100 rounded-xl text-[10px] font-black tracking-wider uppercase transition-all cursor-pointer btn-3d"
                >
                  📅 Reset View
                </button>
              </div>

              {/* 30 continuous cells */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
                {thirtyDaysList.map((dayObj, index) => {
                  const dayTasks = getTasksForDate(dayObj.year, dayObj.month, dayObj.day);
                  const isTodayCell = isToday(dayObj.year, dayObj.month, dayObj.day);
                  const isSelectedCell = isCellSelected(dayObj.year, dayObj.month, dayObj.day);

                  const dayCompletedMinutes = dayTasks
                    .filter(t => t.status === 'COMPLETED')
                    .reduce((acc, t) => acc + (t.durationMinutes || 0), 0);
                  const dayScheduledMinutes = dayTasks.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);
                  const metGoal = dayCompletedMinutes >= dailyFocusGoal && dayTasks.length > 0;

                  return (
                    <div
                      key={index}
                      onClick={() => {
                        setSelectedCalendarDate(new Date(dayObj.year, dayObj.month, dayObj.day));
                      }}
                      className={`p-3 border rounded-2xl flex flex-col justify-between transition-all cursor-pointer min-h-[96px] ${
                        isTodayCell
                          ? 'ring-2 ring-indigo-500 bg-indigo-500/5 dark:bg-indigo-500/3 shadow-sm'
                          : isSelectedCell
                          ? 'ring-2 ring-indigo-600 dark:ring-indigo-500 bg-indigo-600/5 dark:bg-indigo-950/20 border-indigo-300 dark:border-indigo-800'
                          : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-850 hover:border-indigo-400'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black font-mono text-slate-800 dark:text-slate-100">
                          {dayObj.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                        {isTodayCell && (
                          <span className="text-[7.5px] font-black font-mono text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-950/60 px-1 py-0.5 rounded uppercase">
                            Today
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-slate-500 font-semibold font-mono">Tasks: {dayTasks.length}</span>
                          <span className="text-slate-500 font-bold font-mono">
                            {dayCompletedMinutes}m/{dayScheduledMinutes}m
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-slate-100 dark:bg-slate-900 rounded-full h-1.5 overflow-hidden border border-slate-200 dark:border-slate-800">
                          <div
                            className="bg-indigo-600 h-full rounded-full transition-all"
                            style={{ width: `${dayScheduledMinutes > 0 ? Math.round((dayCompletedMinutes / dayScheduledMinutes) * 100) : 0}%` }}
                          />
                        </div>

                        {metGoal && (
                          <div className="flex items-center gap-0.5 text-[8px] font-black font-mono text-emerald-600 dark:text-emerald-400 uppercase tracking-wider pt-0.5">
                            <Flame className="w-2.5 h-2.5 fill-current animate-pulse text-amber-500" />
                            Goal Met
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Selected Day Task Detail Sidebar (Right) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4 card-3d">
            <div className="border-b border-slate-100 dark:border-slate-800/80 pb-3 flex items-center justify-between">
              <div>
                <span className="text-[8px] font-black font-mono text-slate-400 dark:text-slate-550 block uppercase">METRIC SEGMENT</span>
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider font-mono">
                  {selectedCalendarDate ? selectedCalendarDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : 'No Day Selected'}
                </h4>
              </div>
              {selectedCalendarDate && (
                <span className="text-[10px] font-black text-indigo-650 hover:text-indigo-600 underline font-mono cursor-pointer" onClick={() => setSelectedCalendarDate(new Date())}>
                  Go to Today
                </span>
              )}
            </div>

            {/* Daily stats summary */}
            {selectedCalendarDate && (
              <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-900 p-3 rounded-2xl border border-slate-150 dark:border-slate-850 input-3d">
                <div className="space-y-0.5">
                  <span className="text-[8px] font-black font-mono text-slate-400 block uppercase">FOCUS ALLOCATED</span>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 font-mono block">
                    {selectedDateCompletedDuration}m <span className="text-[10px] text-slate-400">/ {selectedDateDuration}m</span>
                  </span>
                </div>
                <div className="space-y-0.5 text-right">
                  <span className="text-[8px] font-black font-mono text-slate-400 block uppercase">GOAL PROGRESS</span>
                  <span className={`text-xs font-black font-mono block ${isSelectedDateGoalMet ? 'text-emerald-600' : 'text-slate-700 dark:text-slate-350'}`}>
                    {selectedDateProgressPercent}%
                  </span>
                </div>

                {/* Progress bar inside stats */}
                <div className="col-span-2 w-full bg-slate-250 dark:bg-slate-950 rounded-full h-2 mt-1 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${isSelectedDateGoalMet ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                    style={{ width: `${selectedDateProgressPercent}%` }}
                  />
                </div>
              </div>
            )}

            {/* Micro task checklist */}
            <div className="space-y-2.5">
              <span className="text-[8px] font-black font-mono text-slate-400 dark:text-slate-500 block uppercase tracking-wider">
                Milestones for Selected Date ({selectedDateTasks.length})
              </span>

              {selectedDateTasks.length === 0 ? (
                <div className="text-center py-8 text-slate-450 dark:text-slate-500 text-xs font-semibold uppercase tracking-wider font-mono">
                  No deliverables scheduled
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {selectedDateTasks.map((task) => {
                    const isExpanded = expandedTask === task.id;
                    const progress = calculateProgress(task);
                    const timeLeft = formatTimeLeft(task.dueDate);

                    return (
                      <div
                        key={task.id}
                        className={`p-3 border rounded-2xl transition-all card-3d ${
                          task.status === 'RISK' ? 'border-rose-300 bg-rose-500/5 hover:border-rose-400' : 'border-slate-150 dark:border-slate-850 bg-white dark:bg-[#0f172a]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <button
                            onClick={() => onCompleteTask(task.id)}
                            className="mt-0.5 shrink-0 transition-transform active:scale-95 cursor-pointer"
                          >
                            {getStatusIcon(task.status)}
                          </button>

                          <div className="flex-1 min-w-0" onClick={() => setExpandedTask(isExpanded ? null : task.id)}>
                            <h4 className={`text-xs font-black truncate text-slate-800 dark:text-slate-200 transition-all ${task.status === 'COMPLETED' ? 'line-through text-slate-400 dark:text-slate-650' : ''}`}>
                              {task.title}
                            </h4>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span className={`px-1.5 py-0.2 text-[8px] font-bold rounded badge-3d ${getPriorityBadgeColor(task.urgency)}`}>
                                {task.urgency}
                              </span>
                              <span className="text-[9px] font-mono font-bold text-slate-400">{task.durationMinutes}m</span>
                              {task.status === 'RISK' && (
                                <span className="text-[8px] font-mono font-black text-rose-500 uppercase tracking-wider animate-pulse">At Risk</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-3 animate-fadeIn">
                            {/* Description */}
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal font-semibold">
                              {task.description}
                            </p>

                            {/* Subtasks */}
                            {task.subTasks.length > 0 && (
                              <div className="space-y-1.5">
                                <span className="text-[8px] font-black font-mono text-slate-400 block uppercase">Sub-task milestones</span>
                                <div className="space-y-1">
                                  {task.subTasks.map((st) => (
                                    <button
                                      key={st.id}
                                      onClick={() => onToggleSubTask(task.id, st.id)}
                                      className={`w-full flex items-center justify-between p-2 rounded-lg border text-left transition-all btn-3d cursor-pointer ${
                                        st.completed
                                          ? 'bg-emerald-500/5 border-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-black'
                                          : 'bg-white dark:bg-slate-900 border-slate-150 dark:border-slate-800 text-slate-800 dark:text-slate-350 font-bold'
                                      }`}
                                    >
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                          st.completed ? 'border-emerald-500 bg-emerald-500 text-white text-[8px]' : 'border-slate-300 bg-white dark:bg-slate-950'
                                        }`}>
                                          {st.completed && '✓'}
                                        </span>
                                        <span className="text-[10px] truncate">{st.title}</span>
                                      </div>
                                      <span className="text-[8px] font-mono text-slate-400 font-bold">{st.durationMinutes}m</span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Trigger buttons */}
                            <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-850/80">
                              <button
                                onClick={() => onDeleteTask(task.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 border border-transparent hover:border-rose-150 transition-all cursor-pointer btn-3d"
                                title="Delete Milestone"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>

                              <div className="flex items-center gap-1.5">
                                {task.status === 'RISK' && (
                                  <button
                                    onClick={() => onTriggerGuardian(task)}
                                    className="p-1.5 text-rose-600 hover:text-rose-700 rounded-lg hover:bg-rose-50 border border-transparent hover:border-rose-250 transition-all cursor-pointer btn-3d"
                                    title="Mitigate Milestone Risk"
                                  >
                                    <ShieldAlert className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
                                  </button>
                                )}
                                <button
                                  onClick={() => onGeneratePlan(task)}
                                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black rounded-lg uppercase tracking-wider flex items-center gap-1.5 shadow-sm btn-3d-indigo"
                                >
                                  <Play className="w-3 h-3 fill-current" />
                                  Sprint Plan
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
