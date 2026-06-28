import { useState } from 'react';
import { Shield, ShieldAlert, Loader2, Mail, MessageSquare, ListTodo, Copy, Check, Info, AlertOctagon } from 'lucide-react';
import { Task, DeadlineMitigationPlan } from '../types';

interface DeadlineGuardianProps {
  tasks: Task[];
  onTriggerMitigation: (task: Task) => Promise<DeadlineMitigationPlan | null>;
}

export default function DeadlineGuardian({ tasks, onTriggerMitigation }: DeadlineGuardianProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [mitigationPlan, setMitigationPlan] = useState<DeadlineMitigationPlan | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const riskTasks = tasks.filter(t => t.status === 'RISK');

  const handleMitigate = async () => {
    const task = tasks.find(t => t.id === selectedTaskId);
    if (!task) return;

    setLoading(true);
    setMitigationPlan(null);
    try {
      const plan = await onTriggerMitigation(task);
      if (plan) {
        setMitigationPlan(plan);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, type: 'email' | 'msg') => {
    navigator.clipboard.writeText(text);
    if (type === 'email') {
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } else {
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2000);
    }
  };

  return (
    <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-6 card-3d">
      
      {/* Title block */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100/35 dark:border-indigo-900/30 rounded-xl text-indigo-650 dark:text-indigo-400 badge-3d">
          <Shield className="w-5 h-5 fill-indigo-500/10 text-indigo-500" />
        </div>
        <div>
          <h2 className="text-sm md:text-base font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider font-mono flex items-center gap-1.5">
            Executive Deadline Guardian <span className="text-[9px] bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-450 px-1.5 py-0.5 rounded-full font-mono font-black animate-pulse">RISK CONTROL</span>
          </h2>
          <p className="text-[10px] md:text-xs text-slate-500 dark:text-slate-400 font-semibold font-mono uppercase tracking-wider">
            Automated threat mitigation and communication drafts for delayed or high-risk milestones.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Risk Tasks Selector (Left) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 input-3d">
            <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 font-mono tracking-wider block uppercase">ACTIVE DELIVERABLES AT RISK</span>
            
            {riskTasks.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500 dark:text-slate-400 font-semibold">
                No active task metrics are currently flagged at critical risk.
              </div>
            ) : (
              <div className="space-y-2">
                <label className="text-xs text-slate-700 dark:text-slate-350 block font-bold">Select high-risk deliverable:</label>
                <select
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-all font-mono"
                >
                  <option value="">-- Choose Task --</option>
                  {riskTasks.map(t => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>

                <button
                  onClick={handleMitigate}
                  disabled={!selectedTaskId || loading}
                  className="w-full mt-2 py-2 btn-3d-indigo text-xs font-black text-white flex items-center justify-center gap-1.5 rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-40"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Assessing Metrics...
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Analyze & Mitigate Risk
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          <div className="p-4 bg-slate-50/50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-start gap-2.5 input-3d">
            <Info className="w-4.5 h-4.5 text-indigo-500 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase font-mono block">Mitigation Protocol</span>
              <p className="text-[10px] text-slate-550 dark:text-slate-400 leading-relaxed font-semibold">
                This utility intercepts delivery slips proactively, auto-generating balanced, respectful stakeholder updates to reset expectations seamlessly before deadlines breach.
              </p>
            </div>
          </div>
        </div>

        {/* Generated Mitigation Output (Right) */}
        <div className="lg:col-span-8">
          {!mitigationPlan && !loading && (
            <div className="h-full min-h-[220px] flex flex-col items-center justify-center border border-dashed border-slate-350 dark:border-slate-800 bg-slate-50/10 dark:bg-[#0b0f19]/20 rounded-2xl p-6 text-center text-slate-450 dark:text-slate-500 input-3d">
              <Shield className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-2 animate-pulse" />
              <p className="text-xs font-black uppercase tracking-wider font-mono">No Active Assessment Drafted</p>
              <p className="text-[10px] font-semibold text-slate-400 mt-0.5">Select an active risk deliverable on the left to review threat mitigations.</p>
            </div>
          )}

          {loading && (
            <div className="h-full min-h-[220px] flex flex-col items-center justify-center space-y-3 bg-slate-50/10 dark:bg-[#0b0f19]/20 rounded-2xl border border-slate-200 dark:border-slate-800 input-3d">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono animate-pulse font-black uppercase tracking-wider">Evaluating Risk Indicators & Synthesizing Communications...</p>
            </div>
          )}

          {mitigationPlan && !loading && (
            <div className="space-y-5 animate-fadeIn">
              
              {/* Risk Assessment block */}
              <div className="p-4 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl space-y-1 card-3d">
                <span className="text-[10px] font-black text-rose-600 dark:text-rose-450 uppercase font-mono flex items-center gap-1.5">
                  <AlertOctagon className="w-4 h-4 text-rose-500" /> Dynamic Vulnerability Assessment
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold leading-relaxed">
                  {mitigationPlan.riskAssessment}
                </p>
              </div>

              {/* Communication draft selector / options */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Email Draft Card */}
                <div className="bg-white dark:bg-[#0f172a] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 relative flex flex-col justify-between card-3d">
                  <div className="space-y-2">
                    <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase font-mono tracking-wider flex items-center gap-1.5">
                      <Mail className="w-4 h-4 text-indigo-500" /> Executive Email update
                    </span>
                    <pre className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed font-semibold font-sans whitespace-pre-wrap max-h-[140px] overflow-y-auto bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-850 input-3d">
                      {mitigationPlan.emailDraft}
                    </pre>
                  </div>
                  <button
                    onClick={() => copyToClipboard(mitigationPlan.emailDraft, 'email')}
                    className="w-full mt-3.5 py-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 text-[11px] font-black rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer btn-3d"
                  >
                    {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedEmail ? 'Copied to Clipboard' : 'Copy Email update'}
                  </button>
                </div>

                {/* Instant Message Draft Card */}
                <div className="bg-white dark:bg-[#0f172a] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 relative flex flex-col justify-between card-3d">
                  <div className="space-y-2">
                    <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase font-mono tracking-wider flex items-center gap-1.5">
                      <MessageSquare className="w-4 h-4 text-indigo-500" /> Slack / Team Script
                    </span>
                    <pre className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed font-semibold font-sans whitespace-pre-wrap max-h-[140px] overflow-y-auto bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-850 input-3d">
                      {mitigationPlan.messageDraft}
                    </pre>
                  </div>
                  <button
                    onClick={() => copyToClipboard(mitigationPlan.messageDraft, 'msg')}
                    className="w-full mt-3.5 py-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 text-[11px] font-black rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer btn-3d"
                  >
                    {copiedMsg ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedMsg ? 'Copied to Clipboard' : 'Copy Message Script'}
                  </button>
                </div>

              </div>

              {/* Rescheduling strategy */}
              {mitigationPlan.reschedulingSuggestions && mitigationPlan.reschedulingSuggestions.length > 0 && (
                <div className="space-y-2.5 bg-white dark:bg-[#0f172a] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 card-3d">
                  <span className="text-[10px] font-black text-slate-800 dark:text-slate-200 uppercase font-mono tracking-wider flex items-center gap-1.5">
                    <ListTodo className="w-4 h-4 text-indigo-500" /> Recommended Strategic Rescheduling
                  </span>
                  <div className="space-y-2">
                    {mitigationPlan.reschedulingSuggestions.map((sug, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-650 dark:text-slate-350">
                        <span className="w-2 h-2 bg-indigo-500 rounded-full mt-1.5 shrink-0" />
                        <p className="leading-relaxed font-semibold font-sans">{sug}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}

        </div>

      </div>

    </div>
  );
}
