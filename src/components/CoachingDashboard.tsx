import { useState } from 'react';
import { Award, Brain, Loader2, RefreshCw, Zap, TrendingUp, Sparkles } from 'lucide-react';
import { Task, WeeklyCoachingReport } from '../types';

interface CoachingDashboardProps {
  tasks: Task[];
  onTriggerCoaching: (tasks: Task[]) => Promise<WeeklyCoachingReport | null>;
}

export default function CoachingDashboard({ tasks, onTriggerCoaching }: CoachingDashboardProps) {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<WeeklyCoachingReport | null>(null);

  const handleCoachingSession = async () => {
    setLoading(true);
    setReport(null);
    try {
      const generatedReport = await onTriggerCoaching(tasks);
      if (generatedReport) {
        setReport(generatedReport);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Stats calculations
  const totalCount = tasks.length;
  const completedCount = tasks.filter(t => t.status === 'COMPLETED').length;
  const riskCount = tasks.filter(t => t.status === 'RISK').length;
  const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6 card-3d">
      
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100/30 dark:border-indigo-900/35 rounded-xl text-indigo-600 shadow-sm badge-3d">
            <Brain className="w-5 h-5 text-indigo-500" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-800 dark:text-slate-200 font-sans tracking-tight">AI Executive Consulting Lab 📊</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider font-mono">Cognitive bias analysis, productivity index metrics, and actionable schedule optimization.</p>
          </div>
        </div>

        <button
          onClick={handleCoachingSession}
          disabled={loading || tasks.length === 0}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 dark:disabled:bg-slate-900 disabled:text-slate-400 border border-indigo-500 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-sm shrink-0 btn-3d-indigo cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Conducting Habit Audit...
            </>
          ) : (
            <>
              <RefreshCw className="w-3.5 h-3.5" />
              Audit Sprint Habits
            </>
          )}
        </button>
      </div>

      {/* Habits overview statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850/80 text-center space-y-1 input-3d">
          <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 font-mono block uppercase">WORKSPACE VOLUME</span>
          <span className="text-2xl font-black text-slate-800 dark:text-white font-mono block">{totalCount}</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-450 font-bold block">Total active tasks</span>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850/80 text-center space-y-1 input-3d">
          <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 font-mono block uppercase">COMPLETION RATE</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono block">{completionRate}%</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-450 font-bold block">Tasks finished</span>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850/80 text-center space-y-1 input-3d">
          <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 font-mono block uppercase">AT RISK THREATS</span>
          <span className={`text-2xl font-black font-mono block ${riskCount > 0 ? 'text-rose-500 animate-pulse' : 'text-slate-800 dark:text-slate-200'}`}>
            {riskCount}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-450 font-bold block">Flagged overdue/critical</span>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850/80 text-center space-y-1 input-3d">
          <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 font-mono block uppercase">PRODUCTIVITY GRADE</span>
          <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono block">
            {completionRate >= 80 ? 'A' : completionRate >= 50 ? 'B' : totalCount === 0 ? 'N/A' : 'C'}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-450 font-bold block">Relative performance</span>
        </div>
      </div>

      {/* Main session result */}
      {!report && !loading && (
        <div className="py-12 flex flex-col items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/20 dark:bg-slate-900/10 rounded-2xl p-6 text-center text-slate-400 dark:text-slate-500">
          <Brain className="w-10 h-10 text-slate-300 dark:text-slate-700 mb-2" />
          <p className="text-xs font-black uppercase tracking-wider font-mono mb-1">Verify Sprint Execution Tectonic Shifts</p>
          <p className="text-[11px] text-slate-450 dark:text-slate-500 max-w-sm font-semibold leading-normal">
            We will scan your workspace structure, priority matrices, and milestones to generate an objective AI cognitive audit.
          </p>
        </div>
      )}

      {loading && (
        <div className="py-16 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
          <p className="text-xs text-slate-500 dark:text-slate-450 font-mono animate-pulse font-black uppercase tracking-wider">Analyzing priority distributions and estimating planning biases...</p>
        </div>
      )}

      {report && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fadeIn">
          
          {/* Productivity Score Indicator (Left) */}
          <div className="lg:col-span-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 p-5 flex flex-col items-center justify-center text-center space-y-4 input-3d">
            <span className="text-[9px] font-black text-slate-400 dark:text-slate-550 font-mono uppercase tracking-wider">Productivity Index Rating</span>
            
            {/* Circle gauge representation */}
            <div className="relative flex items-center justify-center">
              <svg className="w-32 h-32 transform -rotate-90">
                <circle cx="64" cy="64" r="54" className="stroke-slate-100 dark:stroke-slate-850 stroke-[8px] fill-transparent" />
                <circle
                  cx="64"
                  cy="64"
                  r="54"
                  className="stroke-indigo-600 dark:stroke-indigo-500 stroke-[8px] fill-transparent transition-all duration-1000"
                  strokeDasharray={2 * Math.PI * 54}
                  strokeDashoffset={2 * Math.PI * 54 * (1 - report.productivityScore / 100)}
                />
              </svg>
              <div className="absolute text-center">
                <span className="text-3xl font-black font-mono text-slate-850 dark:text-white">{report.productivityScore}</span>
                <span className="text-slate-400 block text-[9px] font-mono font-black uppercase">Grade</span>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center justify-center gap-1">
                <Award className="w-4 h-4 text-indigo-500" />
                {report.productivityScore >= 80 ? 'Excellent Execution Speed' : report.productivityScore >= 50 ? 'Velocity Friction Detected' : 'Resource Stalling Warning'}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-450 leading-relaxed font-semibold">
                Calculated on milestone completion ratio, category density, and critical mitigation counts.
              </p>
            </div>
          </div>

          {/* Diagnostics and Action Plan Adjustments (Right) */}
          <div className="lg:col-span-8 space-y-5">
            
            {/* Behavioral Analysis explanation */}
            <div className="space-y-2">
              <span className="text-[10px] font-black text-slate-450 dark:text-slate-550 uppercase font-mono tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Cognitive Biases & Habit Audit Report
              </span>
              <div className="bg-white dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-850 leading-relaxed text-[11px] text-slate-700 dark:text-slate-350 font-semibold shadow-inner font-sans select-text">
                {report.behavioralAnalysis}
              </div>
            </div>

            {/* Actionable Adjustments checklist */}
            {report.actionableAdjustments && report.actionableAdjustments.length > 0 && (
              <div className="space-y-2.5">
                <span className="text-[10px] font-black text-slate-450 dark:text-slate-550 uppercase font-mono tracking-wider flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-indigo-500" /> Actionable Schedule Adjustments
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {report.actionableAdjustments.map((adj, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl flex items-start gap-2.5 shadow-sm card-3d"
                    >
                      <Zap className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                      <p className="text-[11px] text-slate-750 dark:text-slate-300 leading-normal font-bold">{adj}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

        </div>
      )}

    </div>
  );
}
