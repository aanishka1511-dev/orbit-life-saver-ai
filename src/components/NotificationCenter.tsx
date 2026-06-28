import { useState, useEffect } from 'react';
import { 
  Bell, 
  Mail, 
  Smartphone, 
  Clock, 
  Sparkles, 
  ShieldAlert, 
  Send, 
  Volume2, 
  VolumeX, 
  Check, 
  Trash2,
  BellRing,
  Info,
  X
} from 'lucide-react';
import { Task } from '../types';

interface NotificationCenterProps {
  tasks: Task[];
}

interface NotificationSettings {
  emailEnabled: boolean;
  emailAddress: string;
  browserEnabled: boolean;
  warningThresholdHours: number; // e.g. 1, 3, 12, 24
  soundEnabled: boolean;
}

export default function NotificationCenter({ tasks }: NotificationCenterProps) {
  const [settings, setSettings] = useState<NotificationSettings>({
    emailEnabled: false,
    emailAddress: '',
    browserEnabled: false,
    warningThresholdHours: 3,
    soundEnabled: true
  });

  const [notificationHistory, setNotificationHistory] = useState<Array<{
    id: string;
    taskTitle: string;
    type: 'EMAIL' | 'BROWSER';
    timestamp: string;
    status: string;
    message: string;
  }>>([]);

  const [simulatedEmail, setSimulatedEmail] = useState<{
    to: string;
    subject: string;
    body: string;
    sentAt: string;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'SUCCESS' | 'ERROR'; text: string } | null>(null);
  const [browserPermissionStatus, setBrowserPermissionStatus] = useState<NotificationPermission>('default');

  // Load saved settings & history
  useEffect(() => {
    const savedSettings = localStorage.getItem('orbit-notification-settings');
    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings));
      } catch (e) {
        console.error(e);
      }
    }

    const savedHistory = localStorage.getItem('orbit-notification-history');
    if (savedHistory) {
      try {
        setNotificationHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error(e);
      }
    }

    if ('Notification' in window) {
      setBrowserPermissionStatus(Notification.permission);
    }
  }, []);

  const saveSettings = (newSettings: NotificationSettings) => {
    setSettings(newSettings);
    localStorage.setItem('orbit-notification-settings', JSON.stringify(newSettings));
  };

  const addHistoryItem = (taskTitle: string, type: 'EMAIL' | 'BROWSER', message: string, status = 'Dispatched') => {
    const newItem = {
      id: `notif-${Date.now()}`,
      taskTitle,
      type,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      status,
      message
    };
    const updatedHistory = [newItem, ...notificationHistory].slice(0, 30);
    setNotificationHistory(updatedHistory);
    localStorage.setItem('orbit-notification-history', JSON.stringify(updatedHistory));
  };

  const clearHistory = () => {
    setNotificationHistory([]);
    localStorage.removeItem('orbit-notification-history');
  };

  // Request browser notifications permission
  const handleRequestBrowserPermission = async () => {
    if (!('Notification' in window)) {
      setStatusMessage({ type: 'ERROR', text: 'This browser environment does not support desktop notifications.' });
      return;
    }

    const permission = await Notification.requestPermission();
    setBrowserPermissionStatus(permission);
    
    if (permission === 'granted') {
      saveSettings({ ...settings, browserEnabled: true });
      new Notification('Orbit Notification System 🪐', {
        body: 'System initialized. Active sprint deadlines will be tracked and highlighted as they approach.',
        icon: '/favicon.ico'
      });
      playAlertSound();
      addHistoryItem('System Config', 'BROWSER', 'Granted permission for local push indicators.');
      setStatusMessage({ type: 'SUCCESS', text: 'Browser push notifications successfully authorized.' });
    } else {
      saveSettings({ ...settings, browserEnabled: false });
    }
  };

  const playAlertSound = () => {
    if (!settings.soundEnabled) return;
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-84.wav');
    audio.volume = 0.2;
    audio.play().catch(() => {});
  };

  // Check which tasks are approaching deadline based on threshold hours
  const getApproachingTasks = () => {
    const now = Date.now();
    const thresholdMs = settings.warningThresholdHours * 60 * 60 * 1000;
    
    return tasks.filter(t => {
      if (t.status === 'COMPLETED') return false;
      const dueTime = new Date(t.dueDate).getTime();
      const diff = dueTime - now;
      return diff > 0 && diff <= thresholdMs;
    });
  };

  const approachingTasks = getApproachingTasks();

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);
    
    try {
      const response = await fetch('/api/notifications/configure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });

      if (!response.ok) {
        throw new Error('Failed to synchronize alert settings with the backend.');
      }

      saveSettings(settings);
      setStatusMessage({ type: 'SUCCESS', text: 'Alert thresholds synchronized with the active node.' });
      playAlertSound();
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (err: any) {
      console.error(err);
      setStatusMessage({ type: 'ERROR', text: err.message || 'Failed to save settings.' });
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerTestEmail = async (task: Task) => {
    if (!settings.emailAddress || !settings.emailAddress.includes('@')) {
      setStatusMessage({ type: 'ERROR', text: 'Please configure a valid email address first.' });
      return;
    }

    setLoading(true);
    setSimulatedEmail(null);
    setStatusMessage(null);
    try {
      const response = await fetch('/api/notifications/test-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: settings.emailAddress,
          taskTitle: task.title,
          dueDate: new Date(task.dueDate).toLocaleString(),
          urgency: task.urgency,
          category: task.category,
          thresholdHours: settings.warningThresholdHours
        })
      });

      if (!response.ok) {
        throw new Error('Failed to dispatch test notification.');
      }

      const data = await response.json();
      setSimulatedEmail({
        to: settings.emailAddress,
        subject: data.subject,
        body: data.body,
        sentAt: new Date().toLocaleTimeString()
      });
      
      addHistoryItem(task.title, 'EMAIL', `Simulated warning bulletin routed to ${settings.emailAddress}`);
      playAlertSound();
      setStatusMessage({ type: 'SUCCESS', text: 'Simulated email routed successfully.' });
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err: any) {
      console.error(err);
      setStatusMessage({ type: 'ERROR', text: err.message || 'Simulation dispatch failed.' });
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerTestBrowser = (task: Task) => {
    if (browserPermissionStatus !== 'granted') {
      setStatusMessage({ type: 'ERROR', text: 'Please authorize browser permissions first.' });
      return;
    }

    const title = `Deadline Alert: ${task.title}`;
    const options = {
      body: `Your "${task.category}" deliverable is due within ${settings.warningThresholdHours} hours. Please check your workspace.`,
      icon: '/favicon.ico',
      tag: task.id
    };

    new Notification(title, options);
    playAlertSound();
    addHistoryItem(task.title, 'BROWSER', `Local desktop push notification dispatched.`);
  };

  return (
    <div className="space-y-6 select-none">
      
      {/* Inline Banner / Status Box */}
      {statusMessage && (
        <div className={`p-4 rounded-2xl flex items-center justify-between shadow-sm border animate-fadeIn card-3d ${
          statusMessage.type === 'SUCCESS' 
            ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 text-emerald-850 dark:text-emerald-400' 
            : 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 text-rose-850 dark:text-rose-450'
        }`}>
          <div className="flex items-center gap-2.5">
            <Info className="w-5 h-5 shrink-0" />
            <span className="text-xs font-semibold select-text">{statusMessage.text}</span>
          </div>
          <button 
            onClick={() => setStatusMessage(null)}
            className="p-1 hover:bg-slate-500/10 dark:hover:bg-white/10 rounded cursor-pointer transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Dynamic Notification Banner / Top Stats */}
      <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 card-3d">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 rounded-xl text-indigo-600 dark:text-indigo-400 badge-3d">
            <BellRing className="w-5 h-5 text-indigo-500" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-850 dark:text-slate-100 uppercase tracking-tight">
              Notification & Alert Center
            </h3>
            <p className="text-[11px] text-slate-450 dark:text-slate-500 font-bold font-mono uppercase tracking-wider">
              Manage real-time browser chimes and automated email dispatch simulators.
            </p>
          </div>
        </div>

        {/* State Indicators */}
        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-2 input-3d">
            <div className={`w-2 h-2 rounded-full ${settings.emailEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-700'}`} />
            <span className="text-[10px] font-bold font-mono text-slate-600 dark:text-slate-300 uppercase">
              EMAIL: {settings.emailEnabled ? 'ACTIVE' : 'OFF'}
            </span>
          </div>

          <div className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-2 input-3d">
            <div className={`w-2 h-2 rounded-full ${settings.browserEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-700'}`} />
            <span className="text-[10px] font-bold font-mono text-slate-600 dark:text-slate-300 uppercase">
              BROWSER: {settings.browserEnabled ? 'ACTIVE' : 'OFF'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Settings Panel (Left/Main) */}
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleSaveSettings} className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5 card-3d">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
              <h4 className="text-xs font-black text-slate-850 dark:text-slate-200 uppercase tracking-wider">Alert Configurations</h4>
            </div>

            {/* Email Setting */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer">
                  <Mail className="w-4 h-4 text-indigo-500" />
                  Email Warning Bulletins
                </label>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, emailEnabled: !settings.emailEnabled })}
                  className={`w-11 h-6 rounded-full p-1 transition-colors cursor-pointer btn-3d ${
                    settings.emailEnabled ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                >
                  <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    settings.emailEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>
              <p className="text-[11px] text-slate-450 dark:text-slate-500">
                Receive warning emails with actionable recommendations and mitigation checklists as deadlines approach.
              </p>

              {settings.emailEnabled && (
                <div className="flex gap-2 animate-fadeIn mt-2">
                  <input
                    type="email"
                    value={settings.emailAddress}
                    onChange={(e) => setSettings({ ...settings, emailAddress: e.target.value })}
                    placeholder="Enter your email (e.g. executive@example.com)..."
                    required={settings.emailEnabled}
                    className="flex-1 px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none focus:border-indigo-500 transition-all font-mono input-3d"
                  />
                </div>
              )}
            </div>

            <hr className="border-slate-100 dark:border-slate-800/80" />

            {/* Browser Push Alerts */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-indigo-500" />
                  Desktop Push Notifications
                </label>
                <div className="flex items-center gap-2">
                  {browserPermissionStatus === 'default' && (
                    <button
                      type="button"
                      onClick={handleRequestBrowserPermission}
                      className="px-2.5 py-1 text-[9px] font-black tracking-wider uppercase border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 rounded-lg transition-all cursor-pointer btn-3d"
                    >
                      Authorize
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={browserPermissionStatus !== 'granted'}
                    onClick={() => {
                      if (browserPermissionStatus === 'granted') {
                        saveSettings({ ...settings, browserEnabled: !settings.browserEnabled });
                      }
                    }}
                    className={`w-11 h-6 rounded-full p-1 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed btn-3d ${
                      settings.browserEnabled ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  >
                    <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                      settings.browserEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-455 dark:text-slate-500">
                Launches system native notifications when milestones approach.
                {browserPermissionStatus === 'granted' ? (
                  <span className="text-emerald-500 font-extrabold block mt-1">✓ Local browser permissions active</span>
                ) : browserPermissionStatus === 'denied' ? (
                  <span className="text-rose-500 font-extrabold block mt-1">✗ Browser denied permission. Modify configuration in your URL bar.</span>
                ) : (
                  <span className="text-amber-500 font-extrabold block mt-1">⚠ Local push permissions are currently default.</span>
                )}
              </p>
            </div>

            <hr className="border-slate-100 dark:border-slate-800/80" />

            {/* Threshold & Sound Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-500" /> Warning Threshold:
                </label>
                <select
                  value={settings.warningThresholdHours}
                  onChange={(e) => setSettings({ ...settings, warningThresholdHours: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:border-indigo-500 transition-all font-mono input-3d"
                >
                  <option value="1">1 Hour before due</option>
                  <option value="3">3 Hours before due</option>
                  <option value="6">6 Hours before due</option>
                  <option value="12">12 Hours before due</option>
                  <option value="24">24 Hours (1 Day) before</option>
                  <option value="48">48 Hours (2 Days) before</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  {settings.soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-indigo-500" /> : <VolumeX className="w-3.5 h-3.5 text-indigo-550" />}
                  Alert Audio Chimes:
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const sound = !settings.soundEnabled;
                    setSettings({ ...settings, soundEnabled: sound });
                    if (sound) {
                      setTimeout(() => {
                        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-84.wav');
                        audio.volume = 0.2;
                        audio.play().catch(() => {});
                      }, 100);
                    }
                  }}
                  className={`w-full py-2 border rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 btn-3d ${
                    settings.soundEnabled 
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/20 dark:border-indigo-900/40 dark:text-indigo-400' 
                      : 'bg-slate-50 border-slate-200 text-slate-400 dark:bg-slate-900 dark:border-slate-800'
                  }`}
                >
                  {settings.soundEnabled ? 'Enabled (System Tone 🔔)' : 'Muted (No audio chimes)'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex-1" />
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center gap-2 cursor-pointer shrink-0 disabled:opacity-50 btn-3d-indigo"
              >
                {loading ? 'Syncing...' : 'Save Configuration'}
              </button>
            </div>
          </form>

          {/* Simulated Email Envelope View */}
          {simulatedEmail && (
            <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-3 relative overflow-hidden animate-fadeIn card-3d">
              <div className="absolute top-0 right-0 p-8 text-indigo-100 dark:text-indigo-950/20 opacity-10 pointer-events-none transform translate-x-4 -translate-y-4">
                <Mail className="w-32 h-32 rotate-12" />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[9px] font-black text-slate-400 uppercase tracking-widest font-mono">
                  <Mail className="w-4 h-4 text-indigo-500" /> Outgoing Alert Simulator
                </div>
                <button
                  onClick={() => setSimulatedEmail(null)}
                  className="text-[9px] font-black text-slate-500 hover:text-slate-850 dark:text-slate-400 dark:hover:text-white font-mono bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-250 dark:border-slate-700 cursor-pointer btn-3d"
                >
                  Close Envelope
                </button>
              </div>

              <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 text-xs space-y-3 shadow-inner relative z-10 select-text input-3d">
                <div className="border-b border-slate-100 dark:border-slate-850 pb-2 space-y-1">
                  <div className="flex text-slate-400 font-mono text-[10px]">
                    <span className="w-16 font-bold uppercase">To:</span> 
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold font-sans">{simulatedEmail.to}</span>
                  </div>
                  <div className="flex text-slate-450 font-mono text-[10px]">
                    <span className="w-16 font-bold uppercase">Subject:</span> 
                    <span className="text-slate-850 dark:text-slate-200 font-bold font-sans">{simulatedEmail.subject}</span>
                  </div>
                  <div className="flex text-slate-450 font-mono text-[10px]">
                    <span className="w-16 font-bold uppercase">Sent:</span> 
                    <span>{simulatedEmail.sentAt} (Instant Mock Server dispatch)</span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-700 dark:text-slate-350 leading-relaxed whitespace-pre-wrap font-mono bg-slate-50 dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-850">
                  {simulatedEmail.body}
                </div>
              </div>

              <p className="text-[9px] text-center text-slate-450 font-black font-mono uppercase tracking-wider">
                Webhook test verified. Direct API integration is fully compiled.
              </p>
            </div>
          )}
        </div>

        {/* Approaching Milestones (Right/Sidebar) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Active alerts warnings */}
          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-4 shadow-sm card-3d">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4.5 h-4.5 text-indigo-500 shrink-0" />
              <div>
                <h4 className="text-xs font-black text-slate-850 dark:text-slate-100 uppercase tracking-wider">
                  Approaching Deadlines
                </h4>
                <p className="text-[9px] text-slate-400 dark:text-slate-500 font-mono">
                  Due in &lt; {settings.warningThresholdHours} hours
                </p>
              </div>
            </div>

            {approachingTasks.length === 0 ? (
              <div className="text-center py-8 bg-white dark:bg-slate-950 border border-dashed border-slate-200 dark:border-slate-850 rounded-2xl p-4">
                <span className="text-xl block mb-2">⏱️</span>
                <p className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-550 font-mono tracking-wider">All Clear</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">No deliverables are currently approaching their deadline threshold.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {approachingTasks.map((task) => (
                  <div
                    key={task.id}
                    className="p-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-2 hover:border-slate-300 dark:hover:border-slate-750 transition-all card-3d"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[9px] font-black px-1.5 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-md font-mono uppercase tracking-wider border border-indigo-200/20 badge-3d">
                          {task.category}
                        </span>
                        <h5 className="text-xs font-extrabold text-slate-850 dark:text-slate-100 truncate mt-1">{task.title}</h5>
                      </div>
                      <span className="text-[8px] font-black px-1.5 py-0.5 bg-rose-50 border border-rose-100 text-rose-600 dark:bg-rose-950/20 dark:border-rose-900/30 dark:text-rose-400 rounded font-mono animate-pulse uppercase tracking-wider">
                        Due Soon
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 border-t border-slate-100 dark:border-slate-850/80 pt-2 select-text">
                      <p className="text-[9px] text-slate-400 dark:text-slate-500 font-mono">
                        Due: {new Date(task.dueDate).toLocaleString()}
                      </p>
                    </div>

                    {/* Test alert buttons */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => handleTriggerTestBrowser(task)}
                        className="py-1 px-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10px] font-black rounded-lg transition-all text-center flex items-center justify-center gap-1 cursor-pointer btn-3d"
                        title="Simulate push notice"
                      >
                        <Bell className="w-3 h-3 text-indigo-500" />
                        Test Push
                      </button>
                      <button
                        onClick={() => handleTriggerTestEmail(task)}
                        disabled={!settings.emailEnabled || !settings.emailAddress}
                        className="py-1 px-2 bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-black rounded-lg transition-all text-center flex items-center justify-center gap-1 cursor-pointer btn-3d"
                        title="Simulate email alert"
                      >
                        <Send className="w-3 h-3" />
                        Test Email
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Real-time event log */}
          <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-3.5 shadow-sm card-3d">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <span className="text-[10px] font-black text-slate-450 uppercase tracking-wider font-mono">
                Recent Alert Logs
              </span>
              {notificationHistory.length > 0 && (
                <button
                  onClick={clearHistory}
                  className="text-[9px] font-black text-rose-600 hover:text-rose-700 flex items-center gap-1 uppercase font-mono cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Clear Log
                </button>
              )}
            </div>

            {notificationHistory.length === 0 ? (
              <div className="text-center py-6 text-[10px] text-slate-400 dark:text-slate-550 font-mono">
                No active alert dispatches recorded.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[190px] overflow-y-auto pr-1 select-text">
                {notificationHistory.map((log) => (
                  <div key={log.id} className="text-[11px] leading-relaxed border-b border-slate-100 dark:border-slate-850/80 pb-2 last:border-b-0">
                    <div className="flex justify-between font-mono text-[9px] text-slate-400 dark:text-slate-500">
                      <span>[{log.timestamp}] {log.type}</span>
                      <span className="text-emerald-500 font-bold uppercase">{log.status}</span>
                    </div>
                    <p className="font-extrabold text-slate-700 dark:text-slate-300 truncate">{log.taskTitle}</p>
                    <p className="text-indigo-650 dark:text-indigo-400 font-semibold font-sans text-[10px]">{log.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
