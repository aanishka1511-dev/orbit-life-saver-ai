import { useState } from 'react';
import { 
  Calendar, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Play, 
  ShieldAlert, 
  Circle, 
  Filter, 
  Search, 
  Trash2, 
  ArrowRight, 
  ListTodo,
  FileText,
  Edit2,
  Eye,
  Check,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Task } from '../types';
import DailyHabits from './DailyHabits';

interface TaskWorkspaceProps {
  tasks: Task[];
  onToggleSubTask: (taskId: string, subTaskId: string) => void;
  onCompleteTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onGeneratePlan: (task: Task) => void;
  onTriggerGuardian: (task: Task) => void;
  onUpdateNotes: (taskId: string, notes: string) => void;
}

const CircularProgress = ({ value, size = 36, strokeWidth = 3.5 }: { value: number; size?: number; strokeWidth?: number }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (value / 100) * circumference;

  let progressColor = 'stroke-indigo-500'; // Default professional indigo
  let textAccent = 'text-slate-800 dark:text-slate-200';
  if (value === 100) {
    progressColor = 'stroke-emerald-500'; // Success emerald
    textAccent = 'text-emerald-600 dark:text-emerald-400';
  } else if (value > 0) {
    progressColor = 'stroke-indigo-400';
    textAccent = 'text-indigo-600 dark:text-indigo-450';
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

export default function TaskWorkspace({
  tasks,
  onToggleSubTask,
  onCompleteTask,
  onDeleteTask,
  onGeneratePlan,
  onTriggerGuardian,
  onUpdateNotes
}: TaskWorkspaceProps) {
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'RISK'>('ALL');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [notesTabs, setNotesTabs] = useState<Record<string, 'edit' | 'preview'>>({});

  const handleInsertFormat = (taskId: string, startTag: string, endTag: string = '') => {
    const textarea = document.getElementById(`notes-textarea-${taskId}`) as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    
    const selectedText = text.substring(start, end);
    const replacement = startTag + (selectedText || '') + endTag;
    const newNotes = text.substring(0, start) + replacement + text.substring(end);
    
    onUpdateNotes(taskId, newNotes);
    
    // Refocus and place cursor properly
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + startTag.length,
        start + startTag.length + (selectedText ? selectedText.length : 0)
      );
    }, 50);
  };

  const [sortBy, setSortBy] = useState<'PRIORITY' | 'DUE_DATE' | 'TITLE'>('PRIORITY');

  const priorityWeight: Record<string, number> = {
    'HIGH': 3,
    'MEDIUM': 2,
    'LOW': 1
  };

  // Derive unique categories dynamically
  const standardCategories = ['Study', 'Personal', 'Work', 'General'];
  const uniqueCategories = Array.from(new Set([
    ...standardCategories,
    ...tasks.map(t => t.category).filter(Boolean)
  ]));

  const filteredTasks = tasks.filter(t => {
    const matchesFilter = filter === 'ALL' || t.status === filter;
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) || 
                          t.description.toLowerCase().includes(search.toLowerCase()) ||
                          (t.category && t.category.toLowerCase().includes(search.toLowerCase())) ||
                          (t.notes && t.notes.toLowerCase().includes(search.toLowerCase()));
    const matchesCategory = !selectedCategory || t.category === selectedCategory;
    return matchesFilter && matchesSearch && matchesCategory;
  });

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (sortBy === 'PRIORITY') {
      const weightA = priorityWeight[a.urgency] || 0;
      const weightB = priorityWeight[b.urgency] || 0;
      if (weightB !== weightA) {
        return weightB - weightA; // High priority first
      }
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime(); // secondary sort by due date
    }
    if (sortBy === 'DUE_DATE') {
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }
    return a.title.localeCompare(b.title);
  });

  const getPriorityBadgeColor = (val?: string) => {
    switch (val) {
      case 'HIGH': 
        return 'bg-rose-50 text-rose-700 border border-rose-100 dark:bg-rose-950/25 dark:text-rose-400 dark:border-rose-900/30';
      case 'MEDIUM': 
        return 'bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-950/25 dark:text-amber-400 dark:border-amber-900/30';
      case 'LOW': 
        return 'bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/25 dark:text-emerald-400 dark:border-emerald-900/30';
      default: 
        return 'bg-slate-50 text-slate-650 border border-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800';
    }
  };

  const getStatusIcon = (status: Task['status']) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500 font-bold" />;
      case 'RISK':
        return <AlertTriangle className="w-5 h-5 text-rose-500 animate-pulse" />;
      case 'IN_PROGRESS':
        return <Clock className="w-5 h-5 text-indigo-500 animate-pulse" />;
      default:
        return <Circle className="w-5 h-5 text-slate-350 dark:text-slate-650 hover:text-indigo-500 transition-all" />;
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
    <div className="space-y-6">
      {/* Search Console Input Bar */}
      <div className="relative w-full bg-white dark:bg-[#0f172a] border border-slate-250 dark:border-slate-800 rounded-2xl p-3 card-3d flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            id="top-workspace-search-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search deliverables, brief descriptions, notes, or tags..."
            className="w-full pl-10 pr-12 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-250 placeholder-slate-400 focus:outline-none transition-all input-3d"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-2 px-2.5 py-0.5 text-[10px] font-black text-slate-500 hover:text-slate-800 bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 rounded-lg border border-slate-200 dark:border-slate-700 transition-all cursor-pointer btn-3d"
            >
              Clear
            </button>
          )}
        </div>
        {search && (
          <div className="flex items-center gap-1.5 text-[10px] font-black text-indigo-650 dark:text-indigo-400 font-mono bg-indigo-50/50 dark:bg-indigo-950/20 px-3 py-1.5 rounded-xl border border-indigo-100/30 shrink-0 self-end sm:self-auto badge-3d">
            <span>RESULTS FOUND:</span>
            <span className="bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 px-1.5 py-0.5 rounded-md">{filteredTasks.length}</span>
          </div>
        )}
      </div>

      {/* Workspace Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 card-3d">
        <div className="space-y-0.5">
          <h2 className="text-sm md:text-base font-black font-mono uppercase text-indigo-600 dark:text-indigo-400 tracking-wider flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-indigo-500" /> Task Board & Sprint Deliverables
          </h2>
          <p className="text-[10px] md:text-xs text-slate-500 dark:text-slate-400 font-semibold font-mono uppercase tracking-wider">
            Plan milestones, brain-dump goals, and track focus velocity outcomes!
          </p>
        </div>
      </div>

      {/* Daily Habits & Repeatable Routines Section */}
      <DailyHabits />

      {/* Filter and Sorting Control Deck */}
      <div className="flex flex-col lg:flex-row gap-4 items-center justify-between bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 card-3d">
        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            id="workspace-search-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Quick filter text..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs text-slate-850 dark:text-slate-200 focus:outline-none transition-all font-semibold input-3d"
          />
        </div>

        {/* Sorting Dropdown */}
        <div className="flex items-center gap-2 shrink-0 w-full lg:w-auto">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono flex items-center gap-1.5 shrink-0">
            Sort By:
          </span>
          <select
            id="workspace-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 tracking-wide focus:outline-none transition-all font-mono"
          >
            <option value="PRIORITY">⚠️ Priority Level</option>
            <option value="DUE_DATE">📅 Due Soonest</option>
            <option value="TITLE">🔤 Alphabetical</option>
          </select>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto pb-1 lg:pb-0">
          <Filter className="w-3.5 h-3.5 text-indigo-500 shrink-0 mr-1" />
          {(['ALL', 'PENDING', 'IN_PROGRESS', 'RISK', 'COMPLETED'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`text-[10px] font-bold tracking-wider uppercase px-3 py-1.5 rounded-xl border transition-all shrink-0 btn-3d ${
                filter === st
                  ? 'bg-indigo-600 border-indigo-500 text-white font-black shadow-sm btn-3d-indigo'
                  : 'bg-white dark:bg-slate-900 border-slate-250 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-850'
              }`}
            >
              {st === 'ALL' ? '📋 ALL' : st === 'RISK' ? '⚠️ RISK' : st === 'COMPLETED' ? '✓ DONE' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Category Tag Filters */}
      <div className="flex flex-wrap items-center gap-2 py-2 px-3 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl p-3 card-3d">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono mr-1.5 shrink-0 flex items-center gap-1">
          Filter by Category:
        </span>
        <button
          onClick={() => setSelectedCategory(null)}
          className={`px-3 py-1.5 rounded-xl text-[10px] font-black tracking-wider uppercase border transition-all duration-300 shrink-0 cursor-pointer btn-3d ${
            !selectedCategory
              ? 'bg-indigo-600 border-indigo-500 text-white font-bold shadow-sm btn-3d-indigo'
              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
          }`}
        >
          ★ All Categories
        </button>
        {uniqueCategories.map((cat) => {
          const isSelected = selectedCategory === cat;
          let icon = '📁';
          if (cat.toLowerCase() === 'study') icon = '📖';
          else if (cat.toLowerCase() === 'personal') icon = '🏠';
          else if (cat.toLowerCase() === 'work') icon = '💼';
          else if (cat.toLowerCase() === 'voice capture') icon = '🎙️';

          let bgSelectedClass = 'bg-indigo-600 border-indigo-500 text-white btn-3d-indigo';
          if (cat.toLowerCase() === 'study') bgSelectedClass = 'bg-indigo-600 border-indigo-500 text-white btn-3d-indigo';
          else if (cat.toLowerCase() === 'work') bgSelectedClass = 'bg-teal-650 border-teal-600 text-white btn-3d-teal';
          else if (cat.toLowerCase() === 'personal') bgSelectedClass = 'bg-slate-700 border-slate-650 text-white';

          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(isSelected ? null : cat)}
              className={`px-3 py-1.5 rounded-xl text-[10px] font-black tracking-wider uppercase border transition-all duration-300 shrink-0 cursor-pointer btn-3d ${
                isSelected
                  ? `${bgSelectedClass} shadow-sm`
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              {icon} {cat}
            </button>
          );
        })}
      </div>

      {/* Task List Workspace */}
      <div className="space-y-3">
        {sortedTasks.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm card-3d">
            <Calendar className="w-8 h-8 text-slate-400 mx-auto mb-3 animate-pulse" />
            <p className="text-sm text-slate-850 dark:text-slate-250 font-black font-mono">No tasks found</p>
            <p className="text-xs text-slate-450 dark:text-slate-500 mt-1 font-semibold">
              Dictate or type raw plans in the Unstructured Sprint Parser to automatically synthesize deliverables!
            </p>
          </div>
        ) : (
          sortedTasks.map((task) => {
            const progress = calculateProgress(task);
            const isExpanded = expandedTask === task.id;
            const timeLeft = formatTimeLeft(task.dueDate);

            return (
              <div
                key={task.id}
                className={`border rounded-2xl transition-all card-3d group ${
                  task.status === 'RISK' 
                    ? 'border-rose-300 bg-rose-500/5 hover:border-rose-400' 
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a]'
                }`}
              >
                {/* Collapsible main bar */}
                <div className="p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    {/* Status Circle Button */}
                    <button
                      onClick={() => onCompleteTask(task.id)}
                      className="mt-1 transition-transform active:scale-95 shrink-0 cursor-pointer"
                    >
                      {getStatusIcon(task.status)}
                    </button>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`text-sm md:text-base font-extrabold text-slate-800 dark:text-slate-100 transition-all ${
                          task.status === 'COMPLETED' ? 'line-through text-slate-400 dark:text-slate-600' : ''
                        }`}>
                          {task.title}
                        </h3>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCategory(selectedCategory === task.category ? null : task.category);
                          }}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border font-mono transition-all duration-350 cursor-pointer hover:scale-105 active:scale-95 btn-3d ${
                            selectedCategory === task.category
                              ? 'bg-indigo-600 text-white border-indigo-500 font-black shadow-sm btn-3d-indigo'
                              : 'bg-slate-50 dark:bg-slate-900 text-slate-650 dark:text-slate-450 border border-slate-200 dark:border-slate-800 hover:bg-slate-100/50'
                          }`}
                          title="Filter by this category"
                        >
                          🏷️ {task.category}
                        </button>
                        {task.status === 'RISK' && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-250 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30 font-mono flex items-center gap-1 animate-pulse badge-3d">
                            ⚠️ AT RISK
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold line-clamp-1 max-w-2xl">
                        {task.description}
                      </p>
                    </div>
                  </div>

                  {/* Badges and deadline summaries */}
                  <div className="flex items-center justify-between md:justify-end gap-3.5 border-t md:border-t-0 border-slate-100 dark:border-slate-800/60 pt-3 md:pt-0">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-md badge-3d ${getPriorityBadgeColor(task.urgency)}`}>
                        {task.urgency}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700 font-mono text-xs">|</span>
                      <span className="text-slate-500 dark:text-slate-400 text-xs font-mono flex items-center gap-1 shrink-0 font-extrabold">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {task.durationMinutes}m
                      </span>
                      <span className="text-slate-300 dark:text-slate-700 font-mono text-xs">|</span>
                      <span className={`text-xs font-mono flex items-center gap-1 shrink-0 ${
                        timeLeft.critical ? 'text-rose-600 dark:text-rose-400 font-black' : 'text-indigo-600 dark:text-indigo-400 font-extrabold'
                      }`}>
                        <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                        {timeLeft.text}
                      </span>
                      {task.subTasks.length > 0 && (
                        <>
                          <span className="text-slate-300 dark:text-slate-700 font-mono text-xs">|</span>
                          <div className="flex items-center gap-1.5" title={`${task.subTasks.filter(st => st.completed).length}/${task.subTasks.length} checkpoints completed`}>
                            <CircularProgress value={progress} />
                            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase font-mono hidden sm:inline">
                              Steps
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setExpandedTask(isExpanded ? null : task.id)}
                        className="text-xs text-slate-650 dark:text-slate-350 hover:text-slate-850 font-black font-mono px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-900 bg-white dark:bg-slate-950 transition-all shrink-0 cursor-pointer btn-3d flex items-center gap-1"
                      >
                        <span>Workspace</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Task expansion area */}
                {isExpanded && (
                  <div className="px-5 pb-5 border-t border-slate-200 dark:border-slate-800 pt-4 bg-slate-50/50 dark:bg-slate-950/40 rounded-b-2xl space-y-4">
                    {/* Progress details */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 font-mono font-black uppercase">
                        <span>Milestone Progress Tracker</span>
                        <span>{progress}% Completed</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-200 dark:border-slate-800 input-3d">
                        <div
                          className="bg-indigo-600 dark:bg-indigo-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Sub-tasks lists */}
                    {task.subTasks.length > 0 && (
                      <div className="space-y-2.5">
                        <h4 className="text-[10px] font-black tracking-wider text-slate-400 dark:text-slate-500 uppercase font-mono">
                          Sprint Milestones Checklist
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {task.subTasks.map((st) => (
                            <button
                              key={st.id}
                              onClick={() => onToggleSubTask(task.id, st.id)}
                              className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all btn-3d cursor-pointer ${
                                st.completed
                                  ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-extrabold shadow-sm'
                                  : 'bg-white dark:bg-[#0f172a] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-350 font-bold'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                  st.completed ? 'border-emerald-500 bg-emerald-500 text-white text-[9px] font-black' : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950'
                                }`}>
                                  {st.completed && '✓'}
                                </span>
                                <span className="text-xs truncate">{st.title}</span>
                              </div>
                              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono font-black shrink-0 ml-2">
                                ⏳ {st.durationMinutes}m
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Notes & Reminders */}
                    <div className="space-y-3 p-4 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl card-3d" style={{ borderBottomWidth: '2.5px' }}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800/80">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-indigo-500" />
                          <div>
                            <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider font-mono">
                              Briefings & Implementation Notes
                            </h4>
                            <p className="text-[10px] text-slate-450 dark:text-slate-450 font-semibold uppercase tracking-wider">
                              Draft markdown briefings, reference codes, or links.
                            </p>
                          </div>
                        </div>

                        {/* Tab selectors */}
                        <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-xl shrink-0 border border-slate-200 dark:border-slate-800 input-3d">
                          <button
                            id={`notes-tab-edit-${task.id}`}
                            onClick={() => setNotesTabs(prev => ({ ...prev, [task.id]: 'edit' }))}
                            className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
                              (notesTabs[task.id] || (task.notes ? 'preview' : 'edit')) === 'edit'
                                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200 dark:border-slate-800 font-black'
                                : 'text-slate-400 hover:text-slate-650'
                            }`}
                          >
                            <Edit2 className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            id={`notes-tab-preview-${task.id}`}
                            onClick={() => setNotesTabs(prev => ({ ...prev, [task.id]: 'preview' }))}
                            className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
                              (notesTabs[task.id] || (task.notes ? 'preview' : 'edit')) === 'preview'
                                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200 dark:border-slate-800 font-black'
                                : 'text-slate-400 hover:text-slate-650'
                            }`}
                          >
                            <Eye className="w-3 h-3" />
                            Preview
                          </button>
                        </div>
                      </div>

                      {/* Note Edit Tab Content */}
                      {(notesTabs[task.id] || (task.notes ? 'preview' : 'edit')) === 'edit' ? (
                        <div className="space-y-2">
                          {/* Toolbar */}
                          <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 dark:bg-slate-950 p-1.5 rounded-xl border border-slate-200 dark:border-slate-850 input-3d">
                            <button
                              type="button"
                              onClick={() => handleInsertFormat(task.id, '**', '**')}
                              className="px-2.5 py-1 bg-white dark:bg-[#11192e] hover:bg-slate-50 border border-slate-250 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-black font-mono transition-all cursor-pointer btn-3d"
                              title="Bold Text"
                            >
                              <strong>B</strong>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleInsertFormat(task.id, '*', '*')}
                              className="px-2.5 py-1 bg-white dark:bg-[#11192e] hover:bg-slate-50 border border-slate-250 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] italic font-serif font-black transition-all cursor-pointer btn-3d"
                              title="Italic Text"
                            >
                              <em>I</em>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleInsertFormat(task.id, '### ')}
                              className="px-2.5 py-1 bg-white dark:bg-[#11192e] hover:bg-slate-50 border border-slate-250 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-black font-mono transition-all cursor-pointer btn-3d"
                              title="H3 Section Title"
                            >
                              H3
                            </button>
                            <button
                              type="button"
                              onClick={() => handleInsertFormat(task.id, '`', '`')}
                              className="px-2.5 py-1 bg-white dark:bg-[#11192e] hover:bg-slate-50 border border-slate-250 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-bold font-mono transition-all cursor-pointer btn-3d"
                              title="Code Block"
                            >
                              Code
                            </button>
                            <button
                              type="button"
                              onClick={() => handleInsertFormat(task.id, '- ')}
                              className="px-2.5 py-1 bg-white dark:bg-[#11192e] hover:bg-slate-50 border border-slate-250 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-bold transition-all cursor-pointer btn-3d"
                              title="Bullet List"
                            >
                              List
                            </button>
                            <button
                              type="button"
                              onClick={() => handleInsertFormat(task.id, '- [ ] ')}
                              className="px-2.5 py-1 bg-white dark:bg-[#11192e] hover:bg-slate-50 border border-slate-250 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-black flex items-center gap-1 transition-all cursor-pointer btn-3d"
                              title="Checklist Item"
                            >
                              <ListTodo className="w-3 h-3 text-indigo-500" />
                              Todo
                            </button>
                            
                            <div className="ml-auto flex items-center gap-1 text-[9px] font-black font-mono text-slate-400 uppercase">
                              <Check className="w-3 h-3 text-emerald-500" />
                              Auto-saved
                            </div>
                          </div>

                          {/* Textarea */}
                          <textarea
                            id={`notes-textarea-${task.id}`}
                            value={task.notes || ''}
                            onChange={(e) => onUpdateNotes(task.id, e.target.value)}
                            placeholder="Draft implementation notes... (Pro-tip: markdown syntax like **bold**, *italic*, ### headers, and bullet lists/checklist items are supported!)"
                            className="w-full h-28 p-3 text-xs font-semibold rounded-xl bg-slate-50 dark:bg-[#0b0f19] border border-slate-200 dark:border-slate-850 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none transition-all resize-none leading-relaxed input-3d"
                          />
                        </div>
                      ) : (
                        /* Preview Tab Content */
                        <div className="p-4 bg-slate-50 dark:bg-[#0b0f19] rounded-xl border border-slate-200 dark:border-slate-850 min-h-[112px] input-3d">
                          {renderMarkdown(task.notes || '')}
                        </div>
                      )}
                    </div>

                    {/* Operational Triggers Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onDeleteTask(task.id)}
                          className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl border border-transparent hover:border-rose-200 transition-all cursor-pointer btn-3d"
                          title="Delete task"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {task.status === 'RISK' && (
                          <button
                            onClick={() => onTriggerGuardian(task)}
                            className="px-3.5 py-2 bg-rose-50 border border-rose-200 hover:border-rose-500 text-rose-700 dark:bg-rose-950/20 dark:text-rose-450 dark:border-rose-900/35 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-sm btn-3d-rose"
                          >
                            <ShieldAlert className="w-3.5 h-3.5 animate-pulse text-rose-500" />
                            Trigger Mitigation Protocol
                          </button>
                        )}
                        <button
                          onClick={() => onGeneratePlan(task)}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-md btn-3d-indigo"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Execute Action Blueprint
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// Markdown parser helper for rich notes
function renderMarkdown(text: string) {
  if (!text) {
    return (
      <p className="text-slate-450 dark:text-slate-500 italic text-xs font-semibold">
        No custom outlines or briefings written yet. Click the Edit tab to draft an implementation brief. 📝
      </p>
    );
  }

  // Escape HTML to prevent basic XSS while rendering custom styles
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

  const lines = escaped.split('\n');

  return (
    <div className="space-y-1.5 text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-sans select-text">
      {lines.map((line, idx) => {
        // Heading ###
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-xs md:text-sm font-black text-indigo-700 dark:text-indigo-400 pt-2 border-b border-slate-100 dark:border-slate-800/80 pb-1 uppercase tracking-wider font-mono">
              {line.slice(4)}
            </h4>
          );
        }

        // Checklist complete - [x] or - [X]
        if (line.match(/^-\s*\[[xX]\]\s+/)) {
          return (
            <div key={idx} className="flex items-start gap-2 text-slate-400 dark:text-slate-550 line-through font-medium pl-1">
              <input type="checkbox" checked disabled className="mt-0.5 rounded border-slate-300 dark:border-slate-700 text-indigo-500 focus:ring-0 cursor-default shrink-0" />
              <span>{parseInlineMarkdown(line.replace(/^-\s*\[[xX]\]\s+/, ''))}</span>
            </div>
          );
        }

        // Checklist incomplete - [ ]
        if (line.match(/^-\s*\[\s*\]\s+/)) {
          return (
            <div key={idx} className="flex items-start gap-2 text-slate-800 dark:text-slate-350 font-bold pl-1">
              <input type="checkbox" disabled className="mt-0.5 rounded border-slate-300 dark:border-slate-700 text-indigo-500 focus:ring-0 cursor-default shrink-0" />
              <span>{parseInlineMarkdown(line.replace(/^-\s*\[\s*\]\s+/, ''))}</span>
            </div>
          );
        }

        // Bullet list - or *
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 text-slate-800 dark:text-slate-300 pl-3">
              <span className="text-indigo-550 dark:text-indigo-400 font-extrabold shrink-0">•</span>
              <span>{parseInlineMarkdown(line.slice(2))}</span>
            </div>
          );
        }

        // Standard paragraph
        return (
          <p key={idx} className="min-h-[1.2em] font-semibold">
            {parseInlineMarkdown(line)}
          </p>
        );
      })}
    </div>
  );
}

// Simple regex parser for inline markdown items (Bold, Italic, Code)
function parseInlineMarkdown(text: string): React.ReactNode[] {
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  const parts = text.split(regex);
  
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-extrabold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index} className="italic text-slate-750 dark:text-slate-300">{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={index} className="bg-slate-100 dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded font-mono text-[10px] mx-0.5 font-bold badge-3d">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}
