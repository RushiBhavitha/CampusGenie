import React, { useState, useEffect } from 'react';
import Login from './pages/Login';
import Sidebar from './components/Sidebar';
import ChatBot from './components/ChatBot';
import StudentDashboard from './pages/StudentDashboard';
import FacultyDashboard from './pages/FacultyDashboard';
import AdminDashboard from './pages/AdminDashboard';
import { AlertCircle } from 'lucide-react';

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('campus_genie_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [backendStatus, setBackendStatus] = useState('checking');

  // Ping backend on mount
  useEffect(() => {
    const checkBackend = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'ping', password: 'ping' })
        });
        // 401 = server is up but credentials wrong — that's fine
        setBackendStatus(res.status === 401 || res.ok ? 'online' : 'offline');
      } catch {
        setBackendStatus('offline');
      }
    };
    checkBackend();
  }, []);

  const handleLoginSuccess = (userData) => {
    localStorage.setItem('campus_genie_user', JSON.stringify(userData));
    setUser(userData);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('campus_genie_user');
    setUser(null);
  };

  // Reset active tab when role changes
  useEffect(() => {
    setActiveTab('dashboard');
  }, [user?.role]);

  return (
    <div style={{ minHeight: '100vh', background: 'radial-gradient(circle at top, #111827 0%, #030712 100%)', color: '#f3f4f6', display: 'flex', flexDirection: 'column' }}>

      {/* ── Backend Offline Banner ── */}
      {backendStatus === 'offline' && (
        <div className="bg-rose-500/20 border-b border-rose-500/30 px-4 py-2.5 text-center text-xs text-rose-300 font-semibold flex items-center justify-center gap-2 relative z-50">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>
            Backend is offline. Run:{' '}
            <code className="font-mono bg-rose-500/10 px-1.5 py-0.5 rounded text-rose-200">
              python -m uvicorn backend.main:app --port 8000
            </code>
          </span>
        </div>
      )}

      {!user ? (
        <Login onLoginSuccess={handleLoginSuccess} />
      ) : (
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', height: '100vh' }}>

          {/* Sidebar */}
          <Sidebar
            user={user}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onLogout={handleLogout}
          />

          {/* Main Content */}
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            {user.role === 'student' && (
              <StudentDashboard rollNumber={user.id} activeTab={activeTab} />
            )}
            {user.role === 'faculty' && (
              <FacultyDashboard facultyId={user.id} activeTab={activeTab} />
            )}
            {user.role === 'admin' && (
              <AdminDashboard activeTab={activeTab} />
            )}
          </div>

          {/* Floating AI Chatbot */}
          <ChatBot
            studentRoll={user.role === 'student' ? user.id : '21031A0501'}
            activeTab={activeTab}
          />
        </div>
      )}
    </div>
  );
}

export default App;
