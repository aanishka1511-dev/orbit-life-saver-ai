import { useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';
import { 
  Search, 
  Filter, 
  Undo, 
  Trash2, 
  Calendar, 
  Clock, 
  Award, 
  TrendingUp, 
  CheckCircle2, 
  ListChecks,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Task } from '../types';

interface TaskHistoryProps {
  tasks: Task[];
  onToggleTaskStatus: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

export default function TaskHistory({ tasks, onToggleTaskStatus, onDeleteTask }: TaskHistoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Get Completed Tasks
  const completedTasks = tasks
    .filter(t => t.status === 'COMPLETED')
    .sort((a, b) => {
      const aTime = a.completedAt ? new Date(a.completedAt).getTime() : new Date(a.createdAt).getTime();
      const bTime = b.completedAt ? new Date(b.completedAt).getTime() : new Date(b.createdAt).getTime();
      return bTime - aTime; // Newest completed first
    });

  // Extract Categories for Filtering
  const categories = ['ALL', ...Array.from(new Set(tasks.map(t => t.category).filter(Boolean)))];

  // Filter Completed Tasks
  const filteredCompletedTasks = completedTasks.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === 'ALL' || t.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Pagination
  const totalPages = Math.ceil(filteredCompletedTasks.length / itemsPerPage);
  const paginatedTasks = filteredCompletedTasks.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Generate Last 7 Days of Completion & Total Stats for Chart
  const getWeeklyChartData = () => {
    const today = new Date();
    const daysData = [];

    for (let i = 6; i >= 0; i--) {
      const targetDate = new Date();
      targetDate.setDate(today.getDate() - i);
      const targetDateStr = targetDate.toDateString();

      // Tasks completed on this day
      const compOnDay = tasks.filter(t => {
        if (t.status !== 'COMPLETED') return false;
        const compDate = t.completedAt ? new Date(t.completedAt) : new Date(t.createdAt);
        return compDate.toDateString() === targetDateStr;
      });

      // Total tasks created or due or active on this day
      const activeOnDay = tasks.filter(t => {
        if (t.status === 'COMPLETED') return false;
        const refDate = t.dueDate ? new Date(t.dueDate) : new Date(t.createdAt);
        return refDate.toDateString() === targetDateStr;
      });

      const dayName = targetDate.toLocaleDateString('en-US', { weekday: 'short' });
      const dateLabel = `${targetDate.getMonth() + 1}/${targetDate.getDate()}`;

      daysData.push({
        dateStr: targetDateStr,
        name: `${dayName} ${dateLabel}`,
        Completed: compOnDay.length,
        Total: compOnDay.length + activeOnDay.length,
        Active: activeOnDay.length
      });
    }
    return daysData;
  };

  const chartData = getWeeklyChartData();

  // Aggregate Metrics
  const totalTasksCount = tasks.length;
  const completedCount = completedTasks.length;
  const completionRate = totalTasksCount > 0 ? Math.round((completedCount / totalTasksCount) * 100) : 0;
  
  // Total focused minutes calculation for completed tasks
  const totalMinutesFocused = completedTasks.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);

  // Most productive day calculation (highest completed tasks in last 7 days)
  const bestDay = [...chartData].sort((a, b) => b.Completed - a.Completed)[0];

  return (
    <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6 card-3d">
      
      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100/30 dark:border-indigo-900/35 rounded-xl text-indigo-600 dark:text-indigo-400 shadow-sm badge-3d">
            <ListChecks className="w-5 h-5 text-indigo-500" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-800 dark:text-slate-255 flex items-center gap-1.5 font-sans tracking-tight">
              Sprint History & Analytics 📊
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider font-mono">
              Trace completed milestones, monitor weekly productivity patterns, and review historical performance.
            </p>
          </div>
        </div>
      </div>

      {/* Core Summary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850/80 text-center space-y-1 input-3d">
          <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 font-mono block uppercase">TOTAL COMPLETED</span>
          <span className="text-2xl font-black text-slate-800 dark:text-white font-mono block">{completedCount}</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-450 font-bold block">Milestones achieved</span>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850/80 text-center space-y-1 input-3d">
          <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 font-mono block uppercase">COMPLETION RATIO</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-450 font-mono block">{completionRate}%</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-450 font-bold block">Execution efficiency</span>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850/80 text-center space-y-1 input-3d">
          <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 font-mono block uppercase">FOCUS ACCUMULATION</span>
          <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono block">
            {totalMinutesFocused} <span className="text-xs font-bold text-slate-400">mins</span>
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-450 font-bold block">Total logged focus time</span>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850/80 text-center space-y-1 input-3d">
          <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 font-mono block uppercase">PEAK PRODUCTIVITY</span>
          <span className="text-xs font-black text-slate-800 dark:text-white font-mono truncate block py-1.5 uppercase tracking-wide">
            {bestDay && bestDay.Completed > 0 ? `${bestDay.name} (${bestDay.Completed} tasks)` : 'None recorded yet'}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-450 font-bold block">Day with most completions</span>
        </div>
      </div>

      {/* Recharts Analytics Visualization */}
      <div className="p-5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl space-y-4 input-3d">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-250 uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <TrendingUp className="w-4 h-4 text-indigo-500" />
              Weekly Milestones Log (Completed vs. Total Allocated)
            </h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider font-mono">
              Metrics displaying completed milestones against total assigned sprint velocity.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[10px] font-black font-mono">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-indigo-500 rounded border border-indigo-650" />
              <span className="text-slate-600 dark:text-slate-400 uppercase">COMPLETED</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-slate-300 dark:bg-slate-750 rounded border border-slate-400 dark:border-slate-800" />
              <span className="text-slate-600 dark:text-slate-400 uppercase">TOTAL</span>
            </div>
          </div>
        </div>

        {/* Recharts Component Container */}
        <div className="h-64 w-full text-[10px] font-mono">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -25, bottom: 5 }}
            >
              <defs>
                <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.95}/>
                  <stop offset="95%" stopColor="#818cf8" stopOpacity={0.6}/>
                </linearGradient>
                <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#cbd5e1" stopOpacity={0.4}/>
                </linearGradient>
                {/* Dark Mode Gradients */}
                <linearGradient id="completedGradDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.95}/>
                  <stop offset="95%" stopColor="#312e81" stopOpacity={0.6}/>
                </linearGradient>
                <linearGradient id="totalGradDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#475569" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#1e293b" stopOpacity={0.4}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:hidden" />
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" className="hidden dark:block" />
              <XAxis 
                dataKey="name" 
                tick={{ fill: '#64748b', fontSize: 9, fontWeight: 'bold' }}
                tickLine={{ stroke: '#cbd5e1' }}
                axisLine={{ stroke: '#cbd5e1' }}
              />
              <YAxis 
                allowDecimals={false}
                tick={{ fill: '#64748b', fontSize: 9, fontWeight: 'bold' }}
                tickLine={{ stroke: '#cbd5e1' }}
                axisLine={{ stroke: '#cbd5e1' }}
              />
              <Tooltip
                cursor={{ fill: 'rgba(99,102,241,0.04)' }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="p-3 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-xl shadow-md font-mono text-[10px] text-slate-800 dark:text-slate-200">
                        <p className="font-black text-slate-800 dark:text-white text-[11px] mb-1">{data.name}</p>
                        <div className="flex items-center gap-3 justify-between">
                          <span className="text-slate-400 dark:text-slate-500 uppercase">Completed count:</span>
                          <span className="font-extrabold text-emerald-600 dark:text-emerald-400">{data.Completed}</span>
                        </div>
                        <div className="flex items-center gap-3 justify-between">
                          <span className="text-slate-400 dark:text-slate-500 uppercase">Backlog workload:</span>
                          <span className="font-extrabold text-rose-500 dark:text-rose-400">{data.Active}</span>
                        </div>
                        <div className="h-[1px] bg-slate-100 dark:bg-slate-850 my-1.5" />
                        <div className="flex items-center gap-3 justify-between">
                          <span className="text-slate-600 dark:text-slate-350 font-bold uppercase">Total workload:</span>
                          <span className="font-black text-indigo-600 dark:text-indigo-400">{data.Total}</span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar 
                dataKey="Completed" 
                fill="url(#completedGrad)" 
                className="dark:fill-[url(#completedGradDark)]"
                radius={[4, 4, 0, 0]} 
                maxBarSize={45}
              />
              <Bar 
                dataKey="Total" 
                fill="url(#totalGrad)" 
                className="dark:fill-[url(#totalGradDark)]"
                radius={[4, 4, 0, 0]} 
                maxBarSize={45}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Interactive Completed Tasks Logger List */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5 font-mono">
            <Calendar className="w-4 h-4 text-indigo-500" />
            Archive Deliverables Checklist ({filteredCompletedTasks.length})
          </h3>
          
          {/* Controls: Search and Filter */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Search Bar */}
            <div className="relative shrink-0">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
              <input
                id="history-search"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Filter milestones..."
                className="pl-8.5 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-bold text-slate-750 dark:text-slate-250 focus:outline-none input-3d w-48 transition-all"
              />
            </div>

            {/* Category Select Dropdown */}
            <div className="relative shrink-0">
              <Filter className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-550 pointer-events-none" />
              <select
                id="history-category-filter"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-8.5 pr-5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-black font-mono text-slate-700 dark:text-slate-350 focus:outline-none cursor-pointer appearance-none input-3d"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat === 'ALL' ? 'All Categories' : cat}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* List Content viewport */}
        {paginatedTasks.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 rounded-2xl p-6 text-center text-slate-400 dark:text-slate-500">
            <Award className="w-10 h-10 text-slate-300 dark:text-slate-700 mb-2" />
            <p className="text-xs font-black uppercase tracking-wider font-mono mb-1">No Achievements Located</p>
            <p className="text-[11px] font-semibold max-w-xs leading-normal">
              {searchQuery || categoryFilter !== 'ALL' 
                ? 'Try modifying search strings or categories to locate matching milestones.'
                : 'Complete scheduled deliverables in your Workspace to generate historical metrics.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {paginatedTasks.map(task => {
              const completedTimeStr = task.completedAt 
                ? new Date(task.completedAt).toLocaleString('en-US', { 
                    month: 'short', 
                    day: 'numeric', 
                    hour: 'numeric', 
                    minute: '2-digit', 
                    hour12: true 
                  })
                : new Date(task.createdAt).toLocaleString('en-US', { 
                    month: 'short', 
                    day: 'numeric' 
                  });

              return (
                <div 
                  key={task.id} 
                  id={`history-task-${task.id}`}
                  className="p-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 hover:border-slate-300 dark:hover:border-slate-750 rounded-2xl shadow-xs transition-all duration-300 hover:shadow-sm flex flex-col justify-between space-y-3 card-3d"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md text-[8px] font-black font-mono bg-slate-150 dark:bg-slate-900 text-slate-650 dark:text-slate-350 border border-slate-200 dark:border-slate-800 uppercase badge-3d">
                          {task.category || 'General'}
                        </span>
                        {task.durationMinutes && (
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold font-mono flex items-center gap-0.5">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {task.durationMinutes}m focus
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {/* Revert to Pending action */}
                        <button
                          id={`revert-task-${task.id}`}
                          onClick={() => onToggleTaskStatus(task.id)}
                          className="p-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 border border-transparent hover:border-slate-200 dark:hover:border-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-350 cursor-pointer transition-all active:scale-90 btn-3d"
                          title="Restore to Active Workspace"
                        >
                          <Undo className="w-3.5 h-3.5" />
                        </button>
                        {/* Delete permanently */}
                        <button
                          id={`delete-history-task-${task.id}`}
                          onClick={() => onDeleteTask(task.id)}
                          className="p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 border border-transparent hover:border-rose-200 dark:hover:border-rose-900/30 text-rose-450 hover:text-rose-600 cursor-pointer transition-all active:scale-90 btn-3d"
                          title="Permanently remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 line-clamp-1 flex items-center gap-1.5 font-sans">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      {task.title}
                    </h4>

                    {task.description && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 font-semibold">
                        {task.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-dashed border-slate-100 dark:border-slate-850/80 flex items-center justify-between text-[9px] font-black font-mono text-slate-400 dark:text-slate-500">
                    <span className="flex items-center gap-1 uppercase">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      COMPLETED:
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-450 uppercase">{completedTimeStr}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-850/80">
            <span className="text-[10px] text-slate-450 dark:text-slate-500 font-bold font-mono uppercase tracking-wider">
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                id="history-prev-page"
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-500 dark:text-slate-350 disabled:opacity-40 transition-all cursor-pointer btn-3d"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                id="history-next-page"
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-500 dark:text-slate-350 disabled:opacity-40 transition-all cursor-pointer btn-3d"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
