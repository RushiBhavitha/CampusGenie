import React, { useState } from 'react';
import {
  GraduationCap,
  Calendar,
  FileText,
  CreditCard,
  LogOut,
  Users,
  UserCheck,
  BookOpen,
  ClipboardList,
  TrendingUp,
  Sparkles,
  Key,
  Save,
  X,
  ChevronDown
} from 'lucide-react';

const Sidebar = ({ user, activeTab, setActiveTab, onLogout }) => {
  const [showApiModal, setShowApiModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(localStorage.getItem('gemini_api_key') || '');
  const [savedKey, setSavedKey] = useState(!!localStorage.getItem('gemini_api_key'));

  if (!user) return null;

  const studentMenu = [
    { id: 'dashboard', label: 'Student Portal', icon: GraduationCap },
    { id: 'timetable', label: 'Class Schedule', icon: Calendar },
    { id: 'exams', label: 'Exams & Results', icon: FileText },
    { id: 'fees', label: 'Fees & Dues', icon: CreditCard },
  ];

  const facultyMenu = [
    { id: 'dashboard', label: 'Faculty Dashboard', icon: ClipboardList },
    { id: 'manage-attendance', label: 'Log Attendance', icon: UserCheck },
    { id: 'manage-assignments', label: 'Post Assignments', icon: BookOpen },
  ];

  const adminMenu = [
    { id: 'dashboard', label: 'Admin Analytics', icon: TrendingUp },
    { id: 'student-registry', label: 'Student Registry', icon: Users },
    { id: 'faculty-registry', label: 'Faculty Registry', icon: Users },
  ];

  const getMenu = () => {
    switch (user.role) {
      case 'student': return studentMenu;
      case 'faculty': return facultyMenu;
      case 'admin': return adminMenu;
      default: return [];
    }
  };

  const saveApiKey = () => {
    if (apiKeyInput.trim()) {
      localStorage.setItem('gemini_api_key', apiKeyInput.trim());
      setSavedKey(true);
    } else {
      localStorage.removeItem('gemini_api_key');
      setSavedKey(false);
    }
    setShowApiModal(false);
  };

  const clearApiKey = () => {
    localStorage.removeItem('gemini_api_key');
    setApiKeyInput('');
    setSavedKey(false);
    setShowApiModal(false);
  };

  const menuItems = getMenu();

  const roleColor = {
    student: 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10',
    faculty: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
    admin: 'text-purple-300 border-purple-500/30 bg-purple-500/10',
  }[user.role] || 'text-slate-300 border-white/10 bg-white/5';

  return (
    <>
      <div className="w-72 h-screen glass-panel flex flex-col justify-between border-r border-white/10 shrink-0 sticky top-0 overflow-y-auto">
        <div>
          {/* Brand Header */}
          <div className="p-6 flex items-center gap-3 border-b border-white/5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <h2 className="text-xl font-bold font-heading bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent m-0 p-0 leading-none">
                CampusGenie
              </h2>
              <span className="text-[10px] tracking-wider uppercase text-indigo-300 font-bold">
                Multi-Agent Portal
              </span>
            </div>
          </div>

          {/* User Card */}
          <div className="p-5 border-b border-white/5">
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-xl border flex items-center justify-center font-bold text-base uppercase font-heading ${roleColor}`}>
                {user.name ? user.name.slice(0, 2) : 'CG'}
              </div>
              <div className="overflow-hidden flex-1">
                <p className="text-sm font-bold text-white truncate">{user.name}</p>
                <p className="text-[11px] text-slate-400 capitalize font-medium mt-0.5">
                  {user.role} · {user.department}
                </p>
                {user.role === 'student' && (
                  <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-wide mt-0.5">
                    {user.id}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="p-4 space-y-1">
            <p className="text-[9px] uppercase tracking-widest text-slate-500 font-bold px-3 mb-2">Navigation</p>
            {menuItems.map((item) => {
              const IconComponent = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group text-left ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600/30 to-purple-600/10 text-white border-l-2 border-indigo-500 pl-3.5'
                      : 'text-slate-400 hover:text-white hover:bg-white/5 border-l-2 border-transparent'
                  }`}
                >
                  <IconComponent className={`w-4.5 h-4.5 transition-transform group-hover:scale-110 ${isActive ? 'text-indigo-400' : 'text-slate-400 group-hover:text-white'}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-white/5 space-y-1">
          {/* Gemini API Key Button */}
          <button
            onClick={() => setShowApiModal(true)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all group text-left ${
              savedKey
                ? 'text-indigo-300 hover:bg-indigo-500/10 border border-indigo-500/20'
                : 'text-amber-400 hover:bg-amber-500/10 border border-amber-500/20'
            }`}
          >
            <Key className="w-4 h-4" />
            <span>{savedKey ? '🔑 Gemini Key Active' : '⚠ Set Gemini API Key'}</span>
          </button>

          {/* Logout */}
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-rose-400 hover:bg-rose-500/5 rounded-xl text-sm font-medium transition-colors group text-left"
          >
            <LogOut className="w-4 h-4 group-hover:text-rose-400" />
            Sign Out
          </button>
        </div>
      </div>

      {/* API Key Modal */}
      {showApiModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowApiModal(false)}
          />
          {/* Modal */}
          <div className="relative w-full max-w-md glass-panel rounded-3xl p-6 border border-white/15 shadow-2xl glow-card-indigo z-10">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
                  <Key className="w-4 h-4 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Gemini API Key</h3>
                  <p className="text-[11px] text-slate-400">Enables AI-powered responses in the chatbot</p>
                </div>
              </div>
              <button
                onClick={() => setShowApiModal(false)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-400 mb-5 p-3 rounded-xl bg-white/3 border border-white/5 leading-relaxed">
              <p>🔒 Your key is stored <strong className="text-slate-300">only in your browser's localStorage</strong> and is never sent to our servers.</p>
              <p>📡 It's transmitted per-request in the <code className="text-indigo-300">X-Gemini-Key</code> header to the backend so Gemini can synthesize responses.</p>
              <p>Without a key, CampusGenie runs in rule-based fallback mode.</p>
            </div>

            <div className="space-y-3">
              <input
                type="password"
                value={apiKeyInput}
                onChange={e => setApiKeyInput(e.target.value)}
                placeholder="Paste your Gemini API Key here..."
                className="w-full px-4 py-3 rounded-xl bg-slate-950/60 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500 placeholder-slate-600"
              />
              <div className="flex gap-2">
                <button
                  onClick={saveApiKey}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
                >
                  <Save className="w-3.5 h-3.5" /> Save Key
                </button>
                {savedKey && (
                  <button
                    onClick={clearApiKey}
                    className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-bold hover:bg-rose-500/20 transition-all"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
