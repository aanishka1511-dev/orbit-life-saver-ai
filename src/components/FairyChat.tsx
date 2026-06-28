import { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Loader2, Wand2, Plus, Brain, RefreshCw, Star, Info, X } from 'lucide-react';
import { Task, SubTask } from '../types';

interface FairyChatProps {
  onTaskCreated: (task: Task) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  isStructured?: boolean;
}

export default function FairyChat({ onTaskCreated }: FairyChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hello! I am your AI Executive Assistant. I can help you structure complex thoughts, generate structured sprint actions, and automatically synchronize them to your active workspace. What deliverables can we outline today?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [parsingId, setParsingId] = useState<string | null>(null);
  const [errorNotification, setErrorNotification] = useState<string | null>(null);

  // Suggested Task State (temporary container before adding to workspace)
  const [suggestedTask, setSuggestedTask] = useState<Partial<Task> | null>(null);
  const [addingTask, setAddingTask] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    setErrorNotification(null);
    const userMsgId = `user-${Date.now()}`;
    const newMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, newMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role,
        text: m.text
      }));

      const response = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history,
          message: textToSend
        })
      });

      if (!response.ok) {
        throw new Error("Connection timed out. Please retry your transmission.");
      }

      const data = await response.json();
      
      const replyMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, replyMsg]);
    } catch (err: any) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: `model-error-${Date.now()}`,
        role: 'model',
        text: "The server is temporarily unreachable. " + (err.message || "Failed to establish a secure gateway connection."),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(input);
  };

  // Convert a message to a structured workspace task
  const handleConvertToTask = async (messageId: string, text: string) => {
    setParsingId(messageId);
    setSuggestedTask(null);
    setErrorNotification(null);
    try {
      const response = await fetch('/api/tasks/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: text,
          currentTime: new Date().toISOString()
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to structure task');
      }

      const parsedData = await response.json();
      
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, isStructured: true } : m));
      setSuggestedTask(parsedData);
    } catch (err: any) {
      console.error(err);
      setErrorNotification("System could not analyze request: " + err.message);
    } finally {
      setParsingId(null);
    }
  };

  const handleAddSuggestedToWorkspace = () => {
    if (!suggestedTask) return;
    setAddingTask(true);
    setErrorNotification(null);
    
    try {
      const uniqueId = `task-${Date.now()}`;
      
      const mappedSubTasks: SubTask[] = (suggestedTask.subTasks || []).map((st: any, idx: number) => ({
        id: `st-${uniqueId}-${idx}`,
        title: st.title || 'Micro Step',
        completed: false,
        durationMinutes: st.durationMinutes || 15
      }));

      const fullTask: Task = {
        id: uniqueId,
        title: suggestedTask.title || 'Task Suggestion',
        description: suggestedTask.description || 'Generated task via AI Assistant Chat.',
        dueDate: suggestedTask.dueDate || new Date(Date.now() + 86400000).toISOString(),
        durationMinutes: suggestedTask.durationMinutes || 45,
        urgency: (suggestedTask.urgency || 'MEDIUM') as Task['urgency'],
        impact: (suggestedTask.impact || 'MEDIUM') as Task['impact'],
        effort: (suggestedTask.effort || 'MEDIUM') as Task['effort'],
        category: suggestedTask.category || 'Work',
        status: 'PENDING',
        subTasks: mappedSubTasks,
        createdAt: new Date().toISOString()
      };

      onTaskCreated(fullTask);
      setSuggestedTask(null);
    } catch (err) {
      console.error(err);
      setErrorNotification("Could not commit task to workspace.");
    } finally {
      setAddingTask(false);
    }
  };

  const quickPrompts = [
    { label: "Sprint Motivation 🚀", q: "Sprint guidance", text: "I am feeling stuck on my current sprint backlog. Could you give me some structured focus guidance to help me start?" },
    { label: "Task Structure ⚙️", q: "Task structure", text: "Help me break down a complex project deliverable into clear chronological milestones." },
    { label: "Load Optimization ⚖️", q: "Load balance", text: "I have high cognitive load today. What is an optimal strategy to prioritize my backlog?" },
    { label: "Brain Dump Goal 📝", q: "Brain dump goal", text: "Let's structure a goal together: 'Deploy the new corporate dashboard architecture'." }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative select-none">
      
      {/* Non-blocking error notification popup */}
      {errorNotification && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-rose-600 text-white text-xs font-semibold py-2 px-4 rounded-xl shadow-lg z-50 flex items-center gap-2 animate-fadeIn">
          <Info className="w-4 h-4 shrink-0" />
          <span>{errorNotification}</span>
          <button 
            onClick={() => setErrorNotification(null)}
            className="p-1 hover:bg-white/10 rounded cursor-pointer text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Sidebar Info & Suggested Task Card (Left / Top) */}
      <div className="lg:col-span-4 space-y-6">
        
        {/* Status Card */}
        <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3.5 text-center relative overflow-hidden card-3d">
          <div className="absolute top-0 right-0 w-16 h-16 bg-indigo-500/5 rounded-full blur-xl pointer-events-none" />
          
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-850 flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-2xl shadow-inner badge-3d">
            🤖
          </div>

          <div>
            <h3 className="text-sm font-black text-slate-850 dark:text-slate-100 flex items-center justify-center gap-1.5">
              Executive AI Coach <span className="text-[9px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/30 px-1.5 py-0.5 rounded-md font-mono uppercase font-black badge-3d">Online ⚡</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-1 leading-normal select-text">
              Your intelligent system agent for tactical sprint planning, structured deliverable breakdown, and priority alignment.
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-2 gap-2 text-left">
            <div className="p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl input-3d">
              <span className="text-[8px] font-black text-slate-400 dark:text-slate-500 block uppercase font-mono">Specialty</span>
              <span className="text-[10px] text-slate-700 dark:text-slate-350 font-extrabold font-sans">Task Strategy</span>
            </div>
            <div className="p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl input-3d">
              <span className="text-[8px] font-black text-slate-400 dark:text-slate-500 block uppercase font-mono">Core System</span>
              <span className="text-[10px] text-slate-700 dark:text-slate-350 font-extrabold font-sans">Priority Logic</span>
            </div>
          </div>
        </div>

        {/* Structured Task Preview */}
        {suggestedTask && (
          <div className="bg-gradient-to-br from-white to-indigo-50/10 dark:from-[#0f172a] dark:to-indigo-950/10 border border-indigo-200 dark:border-indigo-850 rounded-3xl p-5 shadow-sm space-y-4 animate-fadeIn card-3d">
            <div className="flex items-center gap-2.5 border-b border-indigo-100/40 pb-3">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-850 rounded-xl text-indigo-600 dark:text-indigo-400 badge-3d">
                <Brain className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider font-sans">Proposed Deliverable</h4>
                <p className="text-[10px] text-slate-450 dark:text-slate-500 font-semibold font-mono">SYNTHESIZED OUTLINE</p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-800 dark:text-slate-200 select-text">
              <div>
                <span className="text-[9px] font-bold text-slate-400 dark:text-slate-550 block uppercase font-mono">Title</span>
                <p className="font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5">{suggestedTask.title}</p>
              </div>

              <div>
                <span className="text-[9px] font-bold text-slate-400 dark:text-slate-550 block uppercase font-mono">Description</span>
                <p className="font-semibold text-slate-550 dark:text-slate-400 leading-normal text-[11px] mt-0.5">{suggestedTask.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 dark:text-slate-550 block uppercase font-mono">Duration</span>
                  <span className="px-2 py-0.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[10px] font-black rounded-lg text-slate-700 dark:text-slate-300 font-mono inline-block mt-0.5 badge-3d">
                    {suggestedTask.durationMinutes} mins
                  </span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 dark:text-slate-550 block uppercase font-mono">Category</span>
                  <span className="px-2 py-0.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[10px] font-black rounded-lg text-slate-700 dark:text-slate-300 font-mono inline-block mt-0.5 badge-3d">
                    {suggestedTask.category}
                  </span>
                </div>
              </div>

              {suggestedTask.subTasks && suggestedTask.subTasks.length > 0 && (
                <div className="pt-2">
                  <span className="text-[9px] font-bold text-slate-400 dark:text-slate-550 block uppercase font-mono mb-1">Sub-tasks ({suggestedTask.subTasks.length})</span>
                  <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                    {suggestedTask.subTasks.map((st: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between p-1.5 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg text-[10px] font-bold input-3d">
                        <span className="truncate text-slate-650 dark:text-slate-400">{st.title}</span>
                        <span className="text-[9px] font-mono text-slate-450 shrink-0">{st.durationMinutes}m</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={handleAddSuggestedToWorkspace}
              disabled={addingTask}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 dark:disabled:bg-slate-900 disabled:text-slate-400 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer btn-3d-indigo"
            >
              {addingTask ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Adding to Backlog...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Add to Active Backlog
                </>
              )}
            </button>
          </div>
        )}

        {/* Quick Prompts Box */}
        <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3 card-3d">
          <span className="text-[10px] font-black text-slate-400 uppercase font-mono tracking-wider flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-indigo-500" /> Strategic Templates
          </span>
          <div className="grid grid-cols-2 gap-2">
            {quickPrompts.map((qp, index) => (
              <button
                key={index}
                type="button"
                onClick={() => {
                  setInput(qp.text);
                  handleSendMessage(qp.text);
                }}
                disabled={loading}
                className="p-2.5 text-left bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl text-[10px] font-black text-slate-650 dark:text-slate-400 leading-normal transition-all duration-200 shadow-xs cursor-pointer btn-3d"
              >
                {qp.label}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Main Interactive Chat Panel (Right / Bottom) */}
      <div className="lg:col-span-8 flex flex-col h-[520px] bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm relative card-3d">
        
        {/* Chat header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800/85 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-850 flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-sm badge-3d">
              🤖
            </div>
            <div>
              <span className="text-xs font-black text-slate-850 dark:text-slate-100 block">AI Executive Strategy Companion</span>
              <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold block font-mono">POWERED BY GEMINI AI</span>
            </div>
          </div>
          <button
            onClick={() => setMessages([
              {
                id: 'welcome',
                role: 'model',
                text: "Hello! I am your AI Executive Assistant. I can help you structure complex thoughts, generate structured sprint actions, and automatically synchronize them to your active workspace. What deliverables can we outline today?",
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              }
            ])}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-all cursor-pointer btn-3d"
            title="Reset conversation"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Message Stream */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-slate-50/10 dark:bg-[#0b0f19]/30 select-text">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col max-w-[85%] ${isUser ? 'ml-auto items-end' : 'mr-auto items-start'}`}
              >
                <div
                  className={`p-3.5 rounded-2xl text-xs font-semibold leading-relaxed shadow-xs border card-3d ${
                    isUser
                      ? 'bg-indigo-600 border-indigo-500 text-white rounded-tr-none'
                      : 'bg-white dark:bg-[#0f172a] text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-850 rounded-tl-none'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>

                  {/* Actions for User messages: Structure them! */}
                  {isUser && !msg.isStructured && (
                    <div className="mt-2.5 pt-2 border-t border-indigo-500/20 dark:border-slate-800 flex justify-end">
                      <button
                        onClick={() => handleConvertToTask(msg.id, msg.text)}
                        disabled={parsingId !== null}
                        className="px-2.5 py-1 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-850 dark:text-slate-200 text-[10px] font-black rounded-lg border border-slate-200 dark:border-slate-800 flex items-center gap-1.5 transition-all cursor-pointer shadow-xs btn-3d"
                      >
                        {parsingId === msg.id ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin text-slate-500" />
                            Structuring...
                          </>
                        ) : (
                          <>
                            <Wand2 className="w-3 h-3 text-indigo-500" />
                            Structure Task
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {isUser && msg.isStructured && (
                    <div className="mt-1.5 text-[9px] text-emerald-500 dark:text-emerald-400 font-bold font-mono flex items-center gap-1 justify-end uppercase tracking-wider">
                      ✓ Structured into active backlog
                    </div>
                  )}
                </div>
                
                {/* Timestamp */}
                <span className="text-[9px] font-mono font-black text-slate-400 mt-1 px-1">
                  {isUser ? 'You' : 'Advisor'} • {msg.timestamp}
                </span>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-2 mr-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 p-3 rounded-xl rounded-tl-none max-w-[50px] shadow-xs">
              <Loader2 className="w-4 h-4 text-indigo-500 animate-spin" />
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input panel */}
        <form onSubmit={handleFormSubmit} className="p-3 border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0f172a] flex gap-2 items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder="Outline a complex deliverable or request roadmap planning assistance..."
            className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-950 rounded-xl text-xs font-black text-slate-800 dark:text-slate-200 outline-none transition-all input-3d"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-50 dark:disabled:bg-slate-900 disabled:text-slate-450 border border-indigo-500 dark:border-indigo-900 text-white rounded-xl flex items-center justify-center transition-all shadow-sm cursor-pointer shrink-0 btn-3d-indigo"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

      </div>

    </div>
  );
}
