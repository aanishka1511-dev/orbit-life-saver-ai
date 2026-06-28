import { useState, useEffect } from 'react';
import { Sparkles, ArrowRight, Loader2, AlertCircle, Calendar, Shield, Clock, Mic, MicOff, Check, X, Tag } from 'lucide-react';
import { Task } from '../types';
import { parseVoiceTask } from '../geminiService.js';

interface TaskBrainDumpProps {
  onTaskCreated: (task: Task) => void;
}

const SAMPLE_INPUTS = [
  {
    label: "📊 Q3 Strategy Slide Deck",
    text: "I need to finish the slide deck for the Q3 strategy review. Sarah wants it by tomorrow noon, but I still have to summarize the support pain points which will take 30 minutes and draft the actual slide templates for another hour. Urgent but big impact, high effort."
  },
  {
    label: "⚙️ High Index Latency Audit",
    text: "The database is lagging. I need to check read index latency spikes first (15 mins), document the schema change in the blueprint (15 mins) and then submit a pull request. Must do it within 2 hours or we miss Friday freeze!! Super high impact, high effort, high urgency."
  },
  {
    label: "🚗 Automobile Maintenance Scheduling",
    text: "Need to call the dealership to schedule car service and check warranty docs. Probably do it in 3 days, takes like 15 mins total, low impact, low effort, low urgency."
  }
];

export default function TaskBrainDump({ onTaskCreated }: TaskBrainDumpProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<Partial<Task> | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [useClientEngine, setUseClientEngine] = useState(false);
  const [recognitionInstance, setRecognitionInstance] = useState<any>(null);

  const clientKey = import.meta.env.VITE_GEMINI_API_KEY;
  const hasClientKey = !!(clientKey && clientKey !== 'your_key_here' && clientKey.trim() !== '');

  useEffect(() => {
    if (hasClientKey) {
      setUseClientEngine(true);
    }
  }, [hasClientKey]);

  const startSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsRecording(true);
        setError(null);
      };

      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          }
        }
        if (finalTranscript) {
          setInput(prev => prev + finalTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error", event);
        setError("Microphone error: " + (event.error || "Please check browser microphone permissions."));
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
      setRecognitionInstance(recognition);
    } catch (err: any) {
      console.error(err);
      setError("Failed to start speech recognition.");
    }
  };

  const stopSpeechRecognition = () => {
    if (recognitionInstance) {
      recognitionInstance.stop();
    }
    setIsRecording(false);
  };

  const handleParse = async (textToParse = input) => {
    if (!textToParse.trim()) return;
    setLoading(true);
    setError(null);
    setParsedResult(null);

    try {
      let result: any;
      if (useClientEngine) {
        // Parse with client engine in geminiService.js
        result = await parseVoiceTask(textToParse);
      } else {
        // Call backend server proxy endpoint
        const response = await fetch('/api/tasks/parse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: textToParse })
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || 'Server parsing failed');
        }

        result = await response.json();
      }

      setParsedResult(result);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to process unstructured text. Please refine input or verify API key.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (!parsedResult) return;
    
    const finalizedTask: Task = {
      id: parsedResult.id || `task-${Date.now()}`,
      title: parsedResult.title || 'Untitled Deliverable',
      description: parsedResult.description || '',
      category: parsedResult.category || 'General',
      dueDate: parsedResult.dueDate || new Date(Date.now() + 86400000).toISOString(),
      durationMinutes: parsedResult.durationMinutes || 60,
      urgency: parsedResult.urgency || 'MEDIUM',
      impact: parsedResult.impact || 'MEDIUM',
      effort: parsedResult.effort || 'MEDIUM',
      status: parsedResult.status || 'PENDING',
      subTasks: parsedResult.subTasks || [],
      notes: parsedResult.notes || '',
      createdAt: parsedResult.createdAt || new Date().toISOString()
    };

    onTaskCreated(finalizedTask);
    setParsedResult(null);
    setInput('');
  };

  const getPriorityBadgeColor = (level: string | undefined) => {
    switch (level) {
      case 'HIGH':
        return 'bg-rose-50 text-rose-700 border-rose-150 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30';
      case 'LOW':
        return 'bg-slate-50 text-slate-600 border-slate-150 dark:bg-slate-900/40 dark:text-slate-400 dark:border-slate-800/50';
      default:
        return 'bg-indigo-50 text-indigo-700 border-indigo-150 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30';
    }
  };

  return (
    <div className="card-3d p-5 md:p-6 space-y-5">
      <div className="space-y-1.5">
        <h2 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
          <Sparkles className="w-4.5 h-4.5 text-indigo-500 fill-indigo-500/10 animate-pulse" />
          Unstructured Sprint Parser
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal font-medium">
          Type, paste, or dictate raw plans below. Our neural engine will automatically synthesize tags, subtasks, impact weights, and due dates.
        </p>
      </div>

      <div className="space-y-4">
        {/* Sample Quick Inputs */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold text-slate-450 font-mono uppercase tracking-wider">Demo Prompts:</span>
          {SAMPLE_INPUTS.map((sample, index) => (
            <button
              key={index}
              type="button"
              onClick={() => { setInput(sample.text); handleParse(sample.text); }}
              className="px-2.5 py-1 text-[11px] font-bold bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-850 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-lg transition-all duration-250 cursor-pointer btn-3d"
            >
              {sample.label}
            </button>
          ))}
        </div>

        {/* Engine and Microphone Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-150 dark:border-slate-800 p-3 rounded-xl input-3d">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 font-mono">PARSING ENGINE:</span>
            <button
              onClick={() => setUseClientEngine(false)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black font-mono border transition-all cursor-pointer btn-3d ${
                !useClientEngine
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-xs btn-3d-indigo'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-850'
              }`}
            >
              Orbit Cloud 🪐
            </button>
            <button
              onClick={() => {
                if (!hasClientKey) {
                  setError("Client Gemini API key is not configured in settings! Defaulting to Orbit Cloud proxy.");
                }
                setUseClientEngine(true);
              }}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black font-mono border transition-all flex items-center gap-1 cursor-pointer btn-3d ${
                useClientEngine
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-xs btn-3d-indigo'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-850'
              }`}
              title="Uses workspace geminiService.js directly"
            >
              geminiService.js {hasClientKey ? "⚡" : "⚙️"}
            </button>
          </div>

          <div className="text-[10px] text-slate-400 dark:text-slate-500 font-bold font-mono uppercase tracking-wider">
            Dictation capture enabled
          </div>
        </div>

        {/* Brain Dump Input Area */}
        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder="Dictate or type unstructured goals here... (e.g., 'need to build db indexes before Friday freeze, take 30 mins, super high urgency...')"
            className={`w-full h-32 px-4 pt-3.5 pb-14 bg-white dark:bg-slate-950 border rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none transition-all resize-none font-semibold input-3d ${
              isRecording 
                ? 'border-rose-500 ring-2 ring-rose-500/10 bg-rose-50/5' 
                : 'border-slate-200 dark:border-slate-800 focus:border-indigo-500'
            }`}
          />
          
          {/* Bottom Interactive Tray */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
            {/* Voice-to-Text Controller */}
            <div className="flex items-center gap-2 pointer-events-auto">
              {isRecording ? (
                <button
                  type="button"
                  onClick={stopSpeechRecognition}
                  className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all cursor-pointer btn-3d-rose"
                  title="Stop recording"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                  <MicOff className="w-3.5 h-3.5" /> Stop Dictation 🎙️
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startSpeechRecognition}
                  className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10px] font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-all cursor-pointer btn-3d"
                  title="Speak into your microphone to dictate!"
                >
                  <Mic className="w-3.5 h-3.5 text-indigo-500 animate-pulse" /> Voice Type 🎤
                </button>
              )}
              {isRecording && (
                <span className="text-[9px] text-rose-500 font-bold font-mono animate-pulse flex items-center gap-1">
                  Capturing voice...
                </span>
              )}
            </div>

            {/* Action Buttons (Right) */}
            <div className="flex items-center gap-2 pointer-events-auto">
              <span className="text-[10px] text-slate-400 font-mono font-black hidden sm:inline">
                {input.length} Chars
              </span>
              <button
                onClick={() => handleParse()}
                disabled={loading || !input.trim()}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 rounded-lg text-xs font-bold text-white flex items-center gap-1.5 shadow-sm transition-all cursor-pointer btn-3d-indigo"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    Parse & Extract
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 rounded-xl text-xs text-rose-700 dark:text-rose-400 flex items-start gap-2 input-3d">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="font-semibold">{error}</p>
          </div>
        )}

        {/* Parsed Output Review Panel */}
        {parsedResult && (
          <div className="p-5 bg-slate-50/50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4 animate-fadeIn relative input-3d">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <span className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-mono flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 fill-current animate-pulse" /> Structured Priorities Synthesized
              </span>
              <span className="text-xs text-indigo-600 dark:text-indigo-400 font-mono font-black uppercase bg-indigo-50 dark:bg-indigo-950/30 px-2 py-0.5 rounded-md border border-indigo-200/30 flex items-center gap-1 badge-3d">
                <Tag className="w-3 h-3" /> {parsedResult.category}
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{parsedResult.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">{parsedResult.description}</p>
            </div>

            {/* Category Customizer */}
            <div className="space-y-2 bg-white dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 card-3d" style={{ borderBottomWidth: '2px' }}>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-black font-mono block uppercase">Customize Category Tag</span>
              <div className="flex flex-wrap gap-2 pt-0.5">
                {['Study', 'Personal', 'Work', 'General'].map((cat) => {
                  const isSelected = parsedResult.category === cat;
                  
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setParsedResult(prev => prev ? { ...prev, category: cat } : null)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wider uppercase border transition-all duration-300 cursor-pointer btn-3d ${
                        isSelected
                          ? 'bg-indigo-600 border-indigo-500 text-white font-black shadow-sm btn-3d-indigo'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-slate-350'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
                
                {/* Custom category input */}
                <input
                  type="text"
                  value={['Study', 'Personal', 'Work', 'General'].includes(parsedResult.category || '') ? '' : (parsedResult.category || '')}
                  onChange={(e) => {
                    const val = e.target.value;
                    setParsedResult(prev => prev ? { ...prev, category: val || 'General' } : null);
                  }}
                  placeholder="Or type custom tag..."
                  className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-850 hover:border-slate-300 dark:hover:border-slate-750 focus:border-indigo-500 focus:bg-white rounded-lg text-[10px] text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none transition-all font-black min-w-[130px] flex-1 input-3d"
                />
              </div>
            </div>

            {/* Badges details */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-white dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 card-3d" style={{ borderBottomWidth: '2px' }}>
              <div className="space-y-1">
                <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold font-mono block uppercase">Due Date</span>
                <span className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1 font-extrabold">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {parsedResult.dueDate ? new Date(parsedResult.dueDate).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  }) : 'Not computed'}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold font-mono block uppercase">Estimated Effort</span>
                <span className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1 font-extrabold">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {parsedResult.durationMinutes} Mins
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold font-mono block uppercase">Urgency</span>
                <span className={`inline-block px-2 py-0.5 text-[9px] font-black border rounded-lg badge-3d ${getPriorityBadgeColor(parsedResult.urgency)}`}>
                  {parsedResult.urgency}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold font-mono block uppercase">Impact & Size</span>
                <div className="flex items-center gap-1">
                  <span className={`inline-block px-1.5 py-0.5 text-[9px] font-black border rounded-lg badge-3d ${getPriorityBadgeColor(parsedResult.impact)}`}>
                    I: {parsedResult.impact}
                  </span>
                  <span className={`inline-block px-1.5 py-0.5 text-[9px] font-black border rounded-lg badge-3d ${getPriorityBadgeColor(parsedResult.effort)}`}>
                    E: {parsedResult.effort}
                  </span>
                </div>
              </div>
            </div>

            {/* Sub-tasks review */}
            {parsedResult.subTasks && parsedResult.subTasks.length > 0 && (
              <div className="space-y-2 bg-white dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 card-3d" style={{ borderBottomWidth: '2px' }}>
                <h4 className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider font-mono">Sprint Action Steps</h4>
                <div className="space-y-2">
                  {parsedResult.subTasks.map((st: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-extrabold">
                      <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse"></span>
                        {st.title}
                      </span>
                      <span className="text-slate-400 dark:text-slate-500 font-mono text-[10px] font-bold">{st.durationMinutes} mins</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setParsedResult(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs font-bold text-slate-500 dark:text-slate-400 rounded-xl transition-all cursor-pointer btn-3d"
              >
                Clear
              </button>
              <button
                onClick={handleConfirm}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer btn-3d-indigo"
              >
                <Shield className="w-3.5 h-3.5" />
                Confirm & Add Task
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
