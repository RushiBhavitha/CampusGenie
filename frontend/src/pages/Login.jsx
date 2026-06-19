import React, { useState } from 'react';
import { Sparkles, GraduationCap, Users, UserCheck, Shield, AlertCircle } from 'lucide-react';

const Login = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e, demoUser = null) => {
    if (e) e.preventDefault();
    
    const loginUser = demoUser || username;
    if (!loginUser.trim()) {
      setError("Please enter a Roll Number, Faculty ID, or Admin.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://localhost:8000/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username: loginUser,
          password: password || "password"
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Authentication failed.");
      }

      const userData = await response.json();
      onLoginSuccess(userData);
    } catch (err) {
      setError(err.message || "Failed to connect to backend server.");
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { label: "Aditya (Student - CSE)", roll: "21031A0501", role: "student" },
    { label: "Bhavana (Student - CSE)", roll: "21031A0502", role: "student" },
    { label: "Chaitanya (Student - ECE)", roll: "22031A0401", role: "student" },
    { label: "Divya (At-Risk Student - EEE)", roll: "23031A0201", role: "student" },
    { label: "Dr. K. Srinivas (Faculty)", roll: "F101", role: "faculty" },
    { label: "Admin Portal", roll: "admin", role: "admin" }
  ];

  return (
    <div className="min-h-screen flex items-center justify-center relative px-4 py-12 overflow-hidden">
      {/* Background glowing decorations */}
      <div className="glow-bg-indigo -top-20 -left-20"></div>
      <div className="glow-bg-emerald -bottom-20 -right-20"></div>

      <div className="w-full max-w-md glass-panel rounded-3xl p-8 relative z-10 border border-white/10 glow-card-indigo">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 mx-auto mb-4">
            <Sparkles className="w-7 h-7 text-white animate-pulse" />
          </div>
          <h1 className="text-3xl font-extrabold font-heading text-white m-0 tracking-tight leading-none">
            CampusGenie
          </h1>
          <p className="text-sm text-slate-400 mt-2">
            AI-Powered Smart Campus Management Platform
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              University ID / Roll Number
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g., 21031A0501 or F101 or admin"
              className="w-full px-4 py-3 rounded-xl bg-slate-950/40 border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl bg-slate-950/40 border border-white/10 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-600/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Authenticating..." : "Sign In"}
          </button>
        </form>

        {/* Quick Demo Credentials Panel */}
        <div className="mt-8 pt-6 border-t border-white/5">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 text-center flex items-center justify-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-indigo-400" />
            Quick Demo Sandbox Credentials
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {demoAccounts.map((account, index) => (
              <button
                key={index}
                onClick={() => handleLogin(null, account.roll)}
                disabled={loading}
                className="w-full text-left px-4 py-2.5 rounded-xl bg-slate-900/40 hover:bg-slate-800/80 border border-white/5 hover:border-indigo-500/20 text-xs font-medium text-slate-300 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  {account.role === 'student' && <GraduationCap className="w-3.5 h-3.5 text-indigo-400" />}
                  {account.role === 'faculty' && <Users className="w-3.5 h-3.5 text-emerald-400" />}
                  {account.role === 'admin' && <Shield className="w-3.5 h-3.5 text-purple-400" />}
                  <span>{account.label}</span>
                </div>
                <span className="text-[10px] uppercase font-bold text-slate-500 group-hover:text-indigo-400">
                  {account.roll}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
