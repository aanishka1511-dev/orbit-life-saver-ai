import { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { initialTasks } from './data/mockData';
import { Task, TaskActionPlan, DeadlineMitigationPlan, WeeklyCoachingReport } from './types';
import StartPage from './components/StartPage';
import TaskBrainDump from './components/TaskBrainDump';
import TaskWorkspace from './components/TaskWorkspace';
import FocusSession from './components/FocusSession';
import DeadlineGuardian from './components/DeadlineGuardian';
import CoachingDashboard from './components/CoachingDashboard';
import FairyChat from './components/FairyChat';
import TaskHistory from './components/TaskHistory';
import NotificationCenter from './components/NotificationCenter';
import TaskCalendar from './components/TaskCalendar';
import MoodTracker from './components/MoodTracker';
import { Brain, ShieldAlert, ListTodo, Clock, Sparkles, Loader2, Calendar, LayoutDashboard, MessageSquare, Sun, Moon, History, Bell, SmilePlus, Menu, X } from 'lucide-react';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [hasEntered, setHasEntered] = useState(false);
  const [activeTab, setActiveTab] = useState<'workspace' | 'calendar' | 'mood' | 'focus' | 'guardian' | 'coach' | 'chat' | 'history' | 'alerts'>('workspace');
  const [selectedCalendarCategory, setSelectedCalendarCategory] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalAlert, setGlobalAlert] = useState<string | null>(null);
  
  // User controlled light/dark mode theme state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('orbit_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  // Apply dark mode theme class to document elements
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    if (theme === 'dark') {
      root.classList.add('dark');
      body.classList.add('dark');
    } else {
      root.classList.remove('dark');
      body.classList.remove('dark');
    }
    localStorage.setItem('orbit_theme', theme);
  }, [theme]);

  // Automated background polling checker for deadlines (every 60 seconds)
  useEffect(() => {
    if (!tasks || tasks.length === 0) return;

    const interval = setInterval(() => {
      // Load current settings
      const savedSettings = localStorage.getItem('orbit-notification-settings');
      if (!savedSettings) return;

      try {
        const settings = JSON.parse(savedSettings);
        if (!settings.browserEnabled || Notification.permission !== 'granted') return;

        const now = Date.now();
        const thresholdMs = settings.warningThresholdHours * 60 * 60 * 1000;

        tasks.forEach(task => {
          if (task.status === 'COMPLETED') return;
          const dueTime = new Date(task.dueDate).getTime();
          const diff = dueTime - now;

          // If due soon (within threshold) and we haven't already notified for this task ID in this session
          if (diff > 0 && diff <= thresholdMs) {
            const notifiedKey = `notified-task-${task.id}`;
            const alreadyNotified = sessionStorage.getItem(notifiedKey);
            if (!alreadyNotified) {
              // Trigger push
              const title = `Deadline Alert: ${task.title} ⚠️`;
              new Notification(title, {
                body: `Your "${task.category}" task is due in less than ${settings.warningThresholdHours} hours! Let's address this milestone. ⚡`,
                icon: 'https://cdn-icons-png.flaticon.com/512/3064/3064771.png'
              });
              
              if (settings.soundEnabled) {
                const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-84.wav');
                audio.volume = 0.2;
                audio.play().catch(() => {});
              }

              sessionStorage.setItem(notifiedKey, 'true');

              // Append to history log
              const savedHistory = localStorage.getItem('orbit-notification-history');
              let history = [];
              if (savedHistory) {
                try { history = JSON.parse(savedHistory); } catch (e) {}
              }
              const newItem = {
                id: `notif-${Date.now()}`,
                taskTitle: task.title,
                type: 'BROWSER' as const,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                status: 'Dispatched 🚀',
                message: 'Approaching deadline detected via background scanner!'
              };
              localStorage.setItem('orbit-notification-history', JSON.stringify([newItem, ...history].slice(0, 30)));
            }
          }
        });
      } catch (e) {
        console.error("Background scanner failure:", e);
      }
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [tasks]);
  
  // Plan states
  const [activeTaskForPlan, setActiveTaskForPlan] = useState<Task | null>(null);
  const [activePlan, setActivePlan] = useState<TaskActionPlan | null>(null);
  const [loadingPlan, setLoadingPlan] = useState(false);

  // Premium slate and indigo confetti explosion to reward focus sessions and task completion
  const triggerPremiumConfetti = (isHighPriority = false) => {
    const mainCount = isHighPriority ? 240 : 90;
    const mainSpread = isHighPriority ? 110 : 70;
    const sideCount = isHighPriority ? 100 : 45;
    const sideSpread = isHighPriority ? 90 : 60;

    // Fire central main burst (indigo, slate, emerald, amber, sky)
    confetti({
      particleCount: mainCount,
      spread: mainSpread,
      origin: { y: 0.65 },
      colors: ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#06b6d4', '#8b5cf6', '#475569']
    });

    // Left side fountain
    setTimeout(() => {
      confetti({
        particleCount: sideCount,
        angle: 60,
        spread: sideSpread,
        origin: { x: 0, y: 0.85 },
        colors: ['#6366f1', '#8b5cf6', '#3b82f6']
      });
    }, 150);

    // Right side fountain
    setTimeout(() => {
      confetti({
        particleCount: sideCount,
        angle: 120,
        spread: sideSpread,
        origin: { x: 1, y: 0.85 },
        colors: ['#10b981', '#06b6d4', '#f59e0b']
      });
    }, 300);

    // Additional intense confetti bursts if high priority
    if (isHighPriority) {
      setTimeout(() => {
        confetti({
          particleCount: 80,
          spread: 80,
          origin: { x: 0.25, y: 0.45 },
          colors: ['#4f46e5', '#2563eb', '#0891b2', '#059669']
        });
      }, 450);

      setTimeout(() => {
        confetti({
          particleCount: 80,
          spread: 80,
          origin: { x: 0.75, y: 0.45 },
          colors: ['#7c3aed', '#db2777', '#d97706', '#059669']
        });
      }, 600);
    }
  };

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('orbit_tasks');
    if (saved) {
      try {
        setTasks(JSON.parse(saved));
      } catch (e) {
        setTasks(initialTasks);
      }
    } else {
      setTasks(initialTasks);
    }
  }, []);

  // Save to local storage on change
  const saveTasks = (updatedTasks: Task[]) => {
    setTasks(updatedTasks);
    localStorage.setItem('orbit_tasks', JSON.stringify(updatedTasks));
  };

  // 1. Task Creation / Parsing callback
  const handleTaskCreated = (newTask: Task) => {
    const updated = [newTask, ...tasks];
    saveTasks(updated);
    setActiveTab('workspace');
  };

  // 2. Toggle SubTask status
  const handleToggleSubTask = (taskId: string, subTaskId: string) => {
    let triggeredConfetti = false;
    let isHighPriority = false;
    const updated = tasks.map(t => {
      if (t.id === taskId) {
        const subTasksUpdated = t.subTasks.map(st => {
          if (st.id === subTaskId) {
            return { ...st, completed: !st.completed };
          }
          return st;
        });

        // Auto transition status if sub-tasks change
        let newStatus = t.status;
        const allCompleted = subTasksUpdated.every(st => st.completed);
        const someCompleted = subTasksUpdated.some(st => st.completed);
        
        if (allCompleted) {
          newStatus = 'COMPLETED';
          if (t.status !== 'COMPLETED') {
            triggeredConfetti = true;
            if (t.urgency === 'HIGH') {
              isHighPriority = true;
            }
          }
        } else if (someCompleted) {
          newStatus = 'IN_PROGRESS';
        }

        return {
          ...t,
          subTasks: subTasksUpdated,
          status: newStatus as Task['status'],
          completedAt: allCompleted ? (t.completedAt || new Date().toISOString()) : undefined
        };
      }
      return t;
    });
    saveTasks(updated);
    if (triggeredConfetti) {
      triggerPremiumConfetti(isHighPriority);
    }
  };

  // 3. Complete main task status
  const handleCompleteTask = (taskId: string) => {
    let triggeredConfetti = false;
    let isHighPriority = false;
    const updated = tasks.map(t => {
      if (t.id === taskId) {
        const newStatus = t.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
        if (newStatus === 'COMPLETED') {
          triggeredConfetti = true;
          if (t.urgency === 'HIGH') {
            isHighPriority = true;
          }
        }
        // If completing, mark all subtasks complete as well
        const subTasksUpdated = t.subTasks.map(st => ({
          ...st,
          completed: newStatus === 'COMPLETED'
        }));
        return {
          ...t,
          status: newStatus as Task['status'],
          subTasks: subTasksUpdated,
          completedAt: newStatus === 'COMPLETED' ? (t.completedAt || new Date().toISOString()) : undefined
        };
      }
      return t;
    });
    saveTasks(updated);
    if (triggeredConfetti) {
      triggerPremiumConfetti(isHighPriority);
    }
  };

  // 4. Delete task
  const handleDeleteTask = (taskId: string) => {
    const updated = tasks.filter(t => t.id !== taskId);
    saveTasks(updated);
    if (activeTaskForPlan?.id === taskId) {
      setActiveTaskForPlan(null);
      setActivePlan(null);
    }
  };

  // Update task notes
  const handleUpdateTaskNotes = (taskId: string, notes: string) => {
    const updated = tasks.map(t => {
      if (t.id === taskId) {
        return { ...t, notes };
      }
      return t;
    });
    saveTasks(updated);
  };

  // 5. Generate action plan (calls /api/plans/generate)
  const handleGeneratePlan = async (task: Task, durationMinutes = 60) => {
    setActiveTaskForPlan(task);
    setLoadingPlan(true);
    setActivePlan(null);
    setActiveTab('focus');

    try {
      const response = await fetch('/api/plans/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task, durationMinutes })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to generate plan');
      }

      const data = await response.json();
      setActivePlan({
        taskId: task.id,
        totalDurationMinutes: data.totalDurationMinutes,
        steps: data.steps,
        coachingTips: data.coachingTips
      });
    } catch (err: any) {
      console.error(err);
      setGlobalAlert(err.message || 'Failed to compile action plan.');
    } finally {
      setLoadingPlan(false);
    }
  };

  const handlePlanStepCompleted = (stepId: string) => {
    // Optional additional telemetry tracking
  };

  const handleSessionFinish = () => {
    if (activeTaskForPlan) {
      handleCompleteTask(activeTaskForPlan.id);
    }
    setActiveTaskForPlan(null);
    setActivePlan(null);
    setActiveTab('workspace');
  };

  // 6. Trigger deadline guardian (calls /api/guardian/mitigate)
  const handleTriggerMitigation = async (task: Task): Promise<DeadlineMitigationPlan | null> => {
    try {
      const response = await fetch('/api/guardian/mitigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to calculate mitigation');
      }

      const data = await response.json();
      return {
        taskId: task.id,
        riskAssessment: data.riskAssessment,
        emailDraft: data.emailDraft,
        messageDraft: data.messageDraft,
        reschedulingSuggestions: data.reschedulingSuggestions
      };
    } catch (err: any) {
      console.error(err);
      setGlobalAlert(err.message || 'Failed to assemble mitigation guidelines.');
      return null;
    }
  };

  // 7. Trigger coaching (calls /api/coaching/weekly)
  const handleTriggerCoaching = async (currentTasks: Task[]): Promise<WeeklyCoachingReport | null> => {
    try {
      const response = await fetch('/api/coaching/weekly', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks: currentTasks })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to evaluate coaching review');
      }

      const data = await response.json();
      return {
        timestamp: new Date().toISOString(),
        completedCount: currentTasks.filter(t => t.status === 'COMPLETED').length,
        pendingCount: currentTasks.filter(t => t.status === 'PENDING').length,
        atRiskCount: currentTasks.filter(t => t.status === 'RISK').length,
        productivityScore: data.productivityScore,
        behavioralAnalysis: data.behavioralAnalysis,
        actionableAdjustments: data.actionableAdjustments
      };
    } catch (err: any) {
      console.error(err);
      setGlobalAlert(err.message || 'Failed to compile weekly coaching report.');
      return null;
    }
  };

  const handleEnterApp = (initialMood?: string) => {
    setHasEntered(true);
    if (initialMood === 'stressed') {
      setActiveTab('guardian');
    } else if (initialMood === 'scattered') {
      setActiveTab('focus');
    } else {
      setActiveTab('workspace');
    }
  };

  // Threat assessments count
  const activeRiskCount = tasks.filter(t => t.status === 'RISK').length;

  if (!hasEntered) {
    return <StartPage onEnter={handleEnterApp} />;
  }

  return (
    <div className="flex h-screen w-screen bg-slate-50 dark:bg-[#0b0f19] font-sans text-slate-800 dark:text-slate-100 overflow-hidden select-none relative">
      
      {/* Sidebar Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs md:hidden" 
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`fixed md:static inset-y-0 left-0 z-50 w-64 bg-slate-900 dark:bg-[#0f172a] flex flex-col border-r border-slate-800 shrink-0 shadow-xl transform transition-transform duration-300 ease-in-out md:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="p-6 flex-grow flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2.5 mb-8 px-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-base tracking-tight shadow-md">
                  🪐
                </div>
                <div>
                  <span className="text-base font-black tracking-tight text-white block">Orbit 🪐</span>
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block font-mono">Intelligent Planner</span>
                </div>
              </div>
              <button 
                onClick={() => setSidebarOpen(false)}
                className="md:hidden p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <nav className="space-y-1.5">
              <button
                onClick={() => { setActiveTab('workspace'); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                  activeTab === 'workspace'
                    ? 'text-white bg-slate-800 border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
                }`}
              >
                <LayoutDashboard className="w-4.5 h-4.5 text-indigo-400" />
                Active Workspace
              </button>

              <button
                onClick={() => { setActiveTab('calendar'); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                  activeTab === 'calendar'
                    ? 'text-white bg-slate-800 border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
                }`}
              >
                <Calendar className="w-4.5 h-4.5 text-sky-400" />
                Sprint Calendar
              </button>

              <button
                onClick={() => { setActiveTab('mood'); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                  activeTab === 'mood'
                    ? 'text-white bg-slate-800 border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
                }`}
              >
                <SmilePlus className="w-4.5 h-4.5 text-teal-400" />
                Cognitive Insights
              </button>
              
              <button
                onClick={() => { setActiveTab('focus'); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                  activeTab === 'focus'
                    ? 'text-white bg-slate-800 border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
                }`}
              >
                <Clock className="w-4.5 h-4.5 text-amber-400" />
                Action Plan
                {activePlan && <span className="w-2 h-2 bg-rose-500 rounded-full animate-pulse" />}
              </button>
              
              <button
                onClick={() => { setActiveTab('guardian'); setSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                  activeTab === 'guardian'
                    ? 'text-white bg-slate-800 border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <ShieldAlert className="w-4.5 h-4.5 text-rose-400" />
                  Risk Assessment
                </span>
                {activeRiskCount > 0 && (
                  <span className="px-1.5 py-0.5 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-full text-[9px] font-bold font-mono">
                    {activeRiskCount}
                  </span>
                )}
              </button>
              
              <button
                onClick={() => { setActiveTab('coach'); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                  activeTab === 'coach'
                    ? 'text-white bg-slate-800 border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
                }`}
              >
                <Brain className="w-4.5 h-4.5 text-indigo-400" />
                Executive AI Coach
              </button>

              <button
                onClick={() => { setActiveTab('chat'); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                  activeTab === 'chat'
                    ? 'text-white bg-slate-800 border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
                }`}
              >
                <MessageSquare className="w-4.5 h-4.5 text-emerald-400" />
                AI Planner Chat
              </button>

              <button
                id="sidebar-history-btn"
                onClick={() => { setActiveTab('history'); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                  activeTab === 'history'
                    ? 'text-white bg-slate-800 border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
                }`}
              >
                <History className="w-4.5 h-4.5 text-violet-400" />
                Sprint History
              </button>

              <button
                id="sidebar-alerts-btn"
                onClick={() => { setActiveTab('alerts'); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                  activeTab === 'alerts'
                    ? 'text-white bg-slate-800 border border-slate-700 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
                }`}
              >
                <Bell className="w-4.5 h-4.5 text-amber-400" />
                Alert Center
              </button>
            </nav>
          </div>
        </div>

        <div className="mt-auto p-6 border-t border-slate-800 bg-transparent">
          <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700/50 text-center">
            <p className="text-[9px] font-bold text-slate-500 font-mono tracking-wider uppercase mb-0.5">🪐 Intelligent Engine 🪐</p>
            <p className="text-[11px] text-slate-300 font-extrabold font-mono flex items-center justify-center gap-1">
              v4.2 PROFESSIONAL <span className="text-indigo-400">✨</span>
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-[#0b0f19]">
        
        {/* Header bar */}
        <header className="h-16 bg-white dark:bg-[#0f172a] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 sm:px-8 shrink-0 shadow-sm">
          <div className="flex items-center gap-2.5 md:gap-3">
            {/* Hamburger menu button for small screens */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 -ml-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
              title="Open Navigation Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <h2 className="text-xs font-black text-slate-600 dark:text-slate-300 uppercase tracking-wider hidden xs:block">Orbit Control Center 🪐</h2>
            <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800 hidden xs:block" />
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono truncate max-w-[120px] xs:max-w-none">
              {activeTab === 'workspace' ? 'Active Workspace' : activeTab === 'calendar' ? 'Sprint Calendar' : activeTab === 'mood' ? 'Cognitive Insights' : activeTab === 'focus' ? 'Action Plan' : activeTab === 'guardian' ? 'Risk Assessment' : activeTab === 'coach' ? 'Executive AI Coach' : activeTab === 'chat' ? 'AI Planner Chat' : activeTab === 'alerts' ? 'Alert Center' : 'Sprint History'}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Theme Toggle Button */}
            <button
              id="theme-toggle"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              className="px-2 py-1.5 sm:px-3 rounded-xl bg-slate-150 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 shadow-sm active:scale-95"
              title={theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-4 h-4 text-slate-600" />
                  <span className="text-[10px] font-black tracking-wider uppercase font-mono hidden sm:inline">DARK MODE</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-yellow-400" />
                  <span className="text-[10px] font-black tracking-wider uppercase font-mono hidden sm:inline">LIGHT MODE</span>
                </>
              )}
            </button>

            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-indigo-100 dark:bg-indigo-950/40 border-2 border-indigo-200 dark:border-indigo-800 flex items-center justify-center font-bold text-xs sm:text-sm text-indigo-700 dark:text-indigo-400 shadow-inner cursor-pointer font-mono" title="User Account Profile">
              OB
            </div>
          </div>
        </header>

        {/* Content body layout */}
        <div className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto space-y-6">
          
          {/* Global non-blocking alert banner */}
          {globalAlert && (
            <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-250 dark:border-rose-900/50 text-rose-850 dark:text-rose-400 p-4 rounded-2xl flex items-center justify-between shadow-sm animate-fadeIn card-3d">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <span className="text-xs font-semibold select-text">{globalAlert}</span>
              </div>
              <button 
                onClick={() => setGlobalAlert(null)}
                className="p-1 hover:bg-slate-500/10 dark:hover:bg-white/10 rounded cursor-pointer transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Always display Parser/Brain-dump in workspace, or keep it on top for direct capture */}
          {activeTab === 'workspace' && (
            <section className="animate-fadeIn">
              <TaskBrainDump onTaskCreated={handleTaskCreated} />
            </section>
          )}

          {/* Tab Router Container */}
          <div className="animate-fadeIn">
            {activeTab === 'workspace' && (
              <TaskWorkspace
                tasks={tasks}
                onToggleSubTask={handleToggleSubTask}
                onCompleteTask={handleCompleteTask}
                onDeleteTask={handleDeleteTask}
                onGeneratePlan={handleGeneratePlan}
                onTriggerGuardian={(t) => {
                  setActiveTab('guardian');
                }}
                onUpdateNotes={handleUpdateTaskNotes}
              />
            )}

            {activeTab === 'calendar' && (
              <TaskCalendar
                filteredTasks={selectedCalendarCategory ? tasks.filter(t => t.category === selectedCalendarCategory) : tasks}
                onToggleSubTask={handleToggleSubTask}
                onCompleteTask={handleCompleteTask}
                onDeleteTask={handleDeleteTask}
                onGeneratePlan={handleGeneratePlan}
                onTriggerGuardian={(t) => {
                  setActiveTab('guardian');
                }}
                selectedCategory={selectedCalendarCategory}
                setSelectedCategory={setSelectedCalendarCategory}
              />
            )}

            {activeTab === 'mood' && (
              <MoodTracker
                tasks={tasks}
              />
            )}

            {activeTab === 'focus' && (
              <FocusSession
                activeTask={activeTaskForPlan}
                actionPlan={activePlan}
                loading={loadingPlan}
                onGeneratePlan={handleGeneratePlan}
                onPlanStepCompleted={handlePlanStepCompleted}
                onSessionFinish={handleSessionFinish}
              />
            )}

            {activeTab === 'guardian' && (
              <DeadlineGuardian
                tasks={tasks}
                onTriggerMitigation={handleTriggerMitigation}
              />
            )}

            {activeTab === 'coach' && (
              <CoachingDashboard
                tasks={tasks}
                onTriggerCoaching={handleTriggerCoaching}
              />
            )}

            {activeTab === 'chat' && (
              <FairyChat
                onTaskCreated={handleTaskCreated}
              />
            )}

            {activeTab === 'history' && (
              <TaskHistory
                tasks={tasks}
                onToggleTaskStatus={handleCompleteTask} // reuse handleCompleteTask to toggle task completion back/forth
                onDeleteTask={handleDeleteTask}
              />
            )}

            {activeTab === 'alerts' && (
              <NotificationCenter
                tasks={tasks}
              />
            )}
          </div>
        </div>

      </main>

    </div>
  );
}
