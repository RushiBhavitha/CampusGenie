import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, ReferenceLine
} from 'recharts';
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  Calendar,
  CreditCard,
  FileText,
  Award,
  Sparkles,
  BookOpen,
  Activity
} from 'lucide-react';

// Truncate long subject names for chart axes
const truncateLabel = (str, maxLen = 14) =>
  str && str.length > maxLen ? str.slice(0, maxLen) + '…' : str;

const CustomXAxisTick = ({ x, y, payload }) => (
  <g transform={`translate(${x},${y})`}>
    <text
      x={0} y={0} dy={14}
      textAnchor="end"
      fill="#9ca3af"
      fontSize={10}
      transform="rotate(-35)"
    >
      {truncateLabel(payload.value, 13)}
    </text>
  </g>
);

const StudentDashboard = ({ rollNumber, activeTab }) => {
  const [data, setData] = useState(null);
  const [scoreData, setScoreData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`http://localhost:8000/api/student/dashboard-data?roll_number=${rollNumber}`);
      if (!res.ok) throw new Error('Failed to load student ERP records.');
      const erpData = await res.json();
      setData(erpData);

      const scoreRes = await fetch(`http://localhost:8000/api/student/success-score?roll_number=${rollNumber}`);
      if (scoreRes.ok) {
        const analytics = await scoreRes.json();
        setScoreData(analytics);
      }
    } catch (err) {
      setError(err.message || 'Connection error to server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [rollNumber]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-indigo-400 gap-3">
        <Clock className="w-8 h-8 animate-spin" />
        <span className="font-semibold">Loading CampusGenie records...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex-1 p-8 text-center text-rose-400">
        <AlertTriangle className="w-12 h-12 mx-auto mb-4" />
        <p className="text-lg font-bold">{error || 'Failed to retrieve student dashboard records.'}</p>
        <button onClick={fetchData} className="mt-4 px-4 py-2 bg-indigo-600 rounded-xl text-white">Retry</button>
      </div>
    );
  }

  const { profile, attendance, marks, semester_results, timetable, assignments, exams, notifications, placements, events, fee, hall_ticket } = data;

  const getSuccessColor = (score) => {
    if (score >= 80) return 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5';
    if (score >= 65) return 'text-amber-400 border-amber-500/20 bg-amber-500/5';
    return 'text-rose-400 border-rose-500/20 bg-rose-500/5';
  };

  // Colour attendance bars by threshold
  const attendanceColoured = attendance.map(a => ({
    ...a,
    fill: a.percentage < 75 ? '#f43f5e' : '#10b981'
  }));

  const currentDay = 'Monday';

  return (
    <div className="flex-1 p-6 overflow-y-auto relative space-y-6 max-w-7xl mx-auto w-full">
      {/* Background accents */}
      <div className="glow-bg-indigo top-1/4 right-0 pointer-events-none" />
      <div className="glow-bg-emerald bottom-0 left-0 pointer-events-none" />

      {/* ── Profile Header ── */}
      <div className="glass-panel rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 border border-white/10 glow-card-indigo">
        <div>
          <span className="text-xs uppercase tracking-widest text-indigo-400 font-extrabold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Welcome back, Student Portal
          </span>
          <h1 className="text-3xl font-extrabold text-white mt-1 leading-none">{profile.name}</h1>
          <p className="text-slate-400 text-sm mt-2 font-medium">
            Roll: <span className="text-indigo-300 font-bold">{profile.roll_number}</span>
            {' '}| Dept: <span className="text-white">{profile.department}</span>
            {' '}| Section: <span className="text-white">{profile.section}</span>
            {' '}| Year: <span className="text-white">{profile.year} (Sem {profile.semester})</span>
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <div className="glass-panel p-4 rounded-2xl text-center border border-white/5 w-28">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">CGPA</span>
            <span className="text-2xl font-extrabold text-indigo-400 block mt-1">{profile.cgpa}</span>
          </div>
          <div className="glass-panel p-4 rounded-2xl text-center border border-white/5 w-28">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Attendance</span>
            <span className={`text-2xl font-extrabold block mt-1 ${(scoreData?.success?.avg_attendance ?? 100) < 75 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {scoreData?.success?.avg_attendance ?? '—'}%
            </span>
          </div>
        </div>
      </div>

      {/* ══ DASHBOARD TAB ══ */}
      {activeTab === 'dashboard' && (
        <>
          {/* Success Index + Risk Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Student Success Index */}
            {scoreData && (
              <div className="glass-panel rounded-3xl p-6 border border-white/8 flex flex-col justify-between min-h-[300px]">
                <div>
                  <h3 className="text-base font-bold text-white font-heading flex items-center gap-2">
                    <Award className="w-5 h-5 text-indigo-400 animate-bounce" />
                    Student Success Index
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Weighted measure: Attendance (30%) · CGPA (40%) · Assignments (15%) · Career (15%)
                  </p>
                </div>

                <div className="flex items-center justify-around my-6">
                  {/* SVG Gauge */}
                  <div className="relative w-36 h-36 flex items-center justify-center rounded-full bg-slate-950/40 border border-white/5">
                    <svg className="absolute w-full h-full -rotate-90">
                      <circle cx="72" cy="72" r="62" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="9" />
                      <circle
                        cx="72" cy="72" r="62" fill="none"
                        stroke={scoreData.success.success_index >= 80 ? '#10b981' : (scoreData.success.success_index >= 65 ? '#f59e0b' : '#f43f5e')}
                        strokeWidth="9"
                        strokeDasharray={2 * Math.PI * 62}
                        strokeDashoffset={2 * Math.PI * 62 * (1 - scoreData.success.success_index / 100)}
                        strokeLinecap="round"
                        style={{ transition: 'stroke-dashoffset 1s ease' }}
                      />
                    </svg>
                    <div className="text-center z-10">
                      <span className="text-4xl font-extrabold text-white">{scoreData.success.success_index}</span>
                      <span className="text-slate-500 text-xs block font-semibold">/ 100</span>
                    </div>
                  </div>
                  <div className="space-y-2 text-xs font-semibold text-slate-400">
                    <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-indigo-500" /><span>Attendance: {scoreData.success.attendance_score}</span></div>
                    <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-purple-500" /><span>CGPA Score: {scoreData.success.performance_score}</span></div>
                    <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500" /><span>Engagement: {scoreData.success.engagement_score}</span></div>
                    <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-amber-500" /><span>Career Ready: {scoreData.success.placement_score}</span></div>
                  </div>
                </div>

                <div className={`p-3 rounded-2xl border text-xs text-center font-medium ${getSuccessColor(scoreData.success.success_index)}`}>
                  {scoreData.success.success_index >= 80
                    ? '🏆 Excellent! Eligible for elite placements.'
                    : scoreData.success.success_index >= 65
                      ? '📈 Good rating. Focus on core subjects to improve.'
                      : '🚨 Alert: Low index. Immediate academic revision advised.'}
                </div>
              </div>
            )}

            {/* Academic Risk Assessment */}
            {scoreData && (
              <div className="glass-panel rounded-3xl p-6 border border-white/8 lg:col-span-2 flex flex-col justify-between min-h-[300px]">
                <div>
                  <h3 className="text-base font-bold text-white font-heading flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                    Academic Risk Assessment
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Real-time triggers for attendance shortfall, fail risk, and SGPA drops.
                  </p>
                </div>
                <div className="flex-1 my-4 space-y-3 overflow-y-auto max-h-48 pr-2">
                  {scoreData.risk.warnings.length > 0 ? (
                    scoreData.risk.warnings.map((warn, i) => (
                      <div key={i} className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2.5 leading-relaxed font-semibold">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                        <span>{warn}</span>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-3 font-semibold">
                      <CheckCircle className="w-5 h-5 text-emerald-400" />
                      <span>No attendance risk or fail warnings detected. Keep it up!</span>
                    </div>
                  )}
                </div>
                <div className="flex justify-between items-center text-xs font-semibold border-t border-white/5 pt-4">
                  <span className="text-slate-400">System Risk Flag:</span>
                  <span className={`px-3 py-1 rounded-full uppercase tracking-wider text-[10px] font-bold ${
                    scoreData.risk.status === 'High Risk' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                    scoreData.risk.status === 'Medium Risk' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                    'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}>
                    {scoreData.risk.status}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Marks Bar Chart */}
            <div className="glass-panel rounded-3xl p-6 border border-white/8">
              <h3 className="text-sm font-bold text-white font-heading mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-400" /> Subject Assessment Performance
              </h3>
              <div className="h-72 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={marks} margin={{ top: 10, right: 10, left: -20, bottom: 50 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="subject" tick={<CustomXAxisTick />} interval={0} />
                    <YAxis tick={{ fill: '#9ca3af', fontSize: 10 }} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(99,102,241,0.3)', borderRadius: 12 }}
                      labelStyle={{ color: '#e2e8f0', fontWeight: 700 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                    <Bar dataKey="internal" fill="#818cf8" name="Internals (/25)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="external" fill="#6366f1" name="Externals (/75)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="total" fill="#a855f7" name="Total (/100)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Attendance Bar Chart */}
            <div className="glass-panel rounded-3xl p-6 border border-white/8">
              <h3 className="text-sm font-bold text-white font-heading mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" /> Subject Attendance %
              </h3>
              <div className="h-72 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={attendanceColoured} margin={{ top: 10, right: 10, left: -20, bottom: 50 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="subject" tick={<CustomXAxisTick />} interval={0} />
                    <YAxis tick={{ fill: '#9ca3af', fontSize: 10 }} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(99,102,241,0.3)', borderRadius: 12 }}
                      labelStyle={{ color: '#e2e8f0', fontWeight: 700 }}
                      formatter={(v) => [`${v}%`, 'Attendance']}
                    />
                    <ReferenceLine y={75} stroke="#f43f5e" strokeDasharray="5 4" label={{ value: '75% Min', fill: '#f43f5e', fontSize: 10 }} />
                    {attendanceColoured.map((entry, index) => (
                      <Bar key={index} dataKey="percentage" fill={entry.fill} name="Attendance %" radius={[4, 4, 0, 0]} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* SGPA Trend + Timetable + Assignments */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* SGPA Trend Line Chart */}
            <div className="glass-panel rounded-3xl p-6 border border-white/8 lg:col-span-1">
              <h3 className="text-sm font-bold text-white font-heading mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-400" /> SGPA Progression
              </h3>
              <div className="h-52 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={semester_results} margin={{ top: 5, right: 10, left: -25, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="semester" tick={{ fill: '#9ca3af', fontSize: 10 }} tickFormatter={v => `Sem ${v}`} />
                    <YAxis tick={{ fill: '#9ca3af', fontSize: 10 }} domain={[5, 10]} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(99,102,241,0.3)', borderRadius: 12 }}
                      labelFormatter={v => `Semester ${v}`}
                      formatter={(v) => [v.toFixed(2), 'SGPA']}
                    />
                    <Line
                      type="monotone" dataKey="sgpa" stroke="#f59e0b" strokeWidth={2.5}
                      dot={{ fill: '#f59e0b', r: 4 }} activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Today's Timetable */}
            <div className="glass-panel rounded-3xl p-6 border border-white/8 lg:col-span-2">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-bold text-white font-heading flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-indigo-400" /> Monday's Lecture Schedule
                </h3>
                <span className="text-[10px] bg-indigo-500/10 text-indigo-300 font-bold px-2 py-0.5 rounded border border-indigo-500/25">
                  Sec {profile.section}
                </span>
              </div>
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {timetable.filter(t => t.day === currentDay).map((t, idx) => (
                  <div key={idx} className={`p-3.5 rounded-2xl flex items-center justify-between text-xs border ${
                    t.subject === 'Lunch Break' ? 'bg-white/2 border-white/5' : 'bg-slate-950/30 border-white/8 hover:border-indigo-500/20'
                  }`}>
                    <div className="flex items-center gap-3">
                      <span className="font-bold w-12 text-slate-400">Per {t.period}</span>
                      <div>
                        <span className="font-bold text-white block">{t.subject}</span>
                        {t.faculty !== '-' && <span className="text-slate-400 block text-[11px] mt-0.5">Faculty: {t.faculty}</span>}
                      </div>
                    </div>
                    {t.room !== '-' && (
                      <span className="text-[11px] font-bold bg-white/5 px-2 py-1 rounded border border-white/10 text-slate-300">
                        {t.room}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Placements + Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Placement Cards */}
            <div className="glass-panel rounded-3xl p-6 border border-white/8">
              <h3 className="text-sm font-bold text-white font-heading mb-4">💼 Active Campus Placements</h3>
              <div className="space-y-3">
                {placements.map((p, idx) => {
                  const eligible = profile.cgpa >= p.cgpa_required;
                  return (
                    <div key={idx} className={`p-3.5 rounded-2xl border text-xs flex justify-between items-center ${
                      eligible ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-slate-950/30 border-white/5'
                    }`}>
                      <div>
                        <span className="font-bold text-white block">{p.company}</span>
                        <span className="text-slate-400 block text-[10px] mt-0.5">{p.role} · CGPA ≥ {p.cgpa_required}</span>
                        <span className="text-slate-500 block text-[10px]">Deadline: {p.deadline}</span>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        eligible ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                      }`}>
                        {eligible ? '✅ Eligible' : '❌ Ineligible'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Notifications */}
            <div className="glass-panel rounded-3xl p-6 border border-white/8">
              <h3 className="text-sm font-bold text-white font-heading mb-4">🔔 Campus Notifications</h3>
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {notifications.map((n, idx) => (
                  <div key={idx} className="p-3.5 rounded-2xl bg-slate-950/30 border border-white/5 text-xs hover:border-indigo-500/20 transition-all">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-bold text-white">{n.title}</span>
                      <span className={`ml-2 shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        n.priority === 'High' ? 'bg-rose-500/20 text-rose-300' :
                        n.priority === 'Medium' ? 'bg-amber-500/20 text-amber-300' :
                        'bg-slate-700 text-slate-400'
                      }`}>{n.priority}</span>
                    </div>
                    <p className="text-slate-400 leading-relaxed">{n.description}</p>
                    <span className="text-slate-500 text-[10px] mt-1 block">{n.date}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Pending Assignments */}
          <div className="glass-panel rounded-3xl p-6 border border-white/8">
            <h3 className="text-sm font-bold text-white font-heading mb-4 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-indigo-400" /> Assignments Overview
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {assignments.map((a, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-slate-950/20 border border-white/5 text-xs flex justify-between items-center hover:border-indigo-500/20 transition-all">
                  <div>
                    <span className="font-bold text-white block">{a.subject}</span>
                    <span className={`block text-[10px] mt-1 ${a.status.toLowerCase() === 'pending' ? 'text-rose-300' : 'text-emerald-300'}`}>
                      {a.status.toLowerCase() === 'pending' ? `Due: ${a.due_date}` : '✔ Submitted'}
                    </span>
                  </div>
                  <span className={`px-2.5 py-1 text-[10px] rounded-full uppercase font-extrabold ${
                    a.status.toLowerCase() === 'pending'
                      ? 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                      : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                  }`}>
                    {a.status}
                  </span>
                </div>
              ))}
              {assignments.length === 0 && (
                <div className="text-center py-6 text-slate-400 text-xs font-semibold col-span-3">
                  🎉 No assignments found.
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ══ TIMETABLE TAB ══ */}
      {activeTab === 'timetable' && (
        <div className="glass-panel rounded-3xl p-6 border border-white/10">
          <h2 className="text-lg font-bold text-white font-heading mb-6 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-400" /> Weekly Class Schedule
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => (
              <div key={day} className="space-y-2">
                <h3 className="text-xs font-extrabold text-slate-300 border-b border-white/10 pb-2 text-center uppercase tracking-wider">
                  {day}
                </h3>
                {timetable.filter(t => t.day === day).map((t, tidx) => (
                  <div key={tidx} className={`p-2.5 rounded-xl border text-[11px] ${
                    t.subject === 'Lunch Break'
                      ? 'bg-white/2 border-white/5 text-slate-500 text-center'
                      : 'bg-slate-950/40 border-white/5 text-slate-300'
                  }`}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-extrabold text-indigo-400">P{t.period}</span>
                      {t.room !== '-' && <span className="text-slate-500 font-bold text-[10px]">{t.room}</span>}
                    </div>
                    <span className="font-bold block leading-tight" title={t.subject}>
                      {t.subject === 'Lunch Break' ? '🍽 Lunch' : t.subject}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══ EXAMS TAB ══ */}
      {activeTab === 'exams' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-panel rounded-3xl p-6 border border-white/10 lg:col-span-2">
            <h2 className="text-lg font-bold text-white font-heading mb-6 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-400" /> Exam Schedule
            </h2>
            <div className="space-y-4">
              {exams.map((e, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-950/30 border border-white/5 flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:border-indigo-500/20 transition-all">
                  <div>
                    <span className="font-bold text-sm text-white block">{e.subject}</span>
                    <span className="text-slate-400 text-xs mt-1 block">Hall: {e.hall}</span>
                  </div>
                  <div className="text-xs text-right">
                    <span className="block font-bold text-white">{e.date}</span>
                    <span className="block text-[11px] text-indigo-300 mt-1">{e.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6 border border-white/10 flex flex-col justify-between min-h-[300px]">
            <div>
              <h2 className="text-lg font-bold text-white font-heading mb-2 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-400" /> Hall Ticket
              </h2>
              <p className="text-xs text-slate-400">Generated admit card for Semester Examinations.</p>
            </div>

            {hall_ticket ? (
              <div className="my-6 p-4 rounded-2xl bg-slate-900 border border-indigo-500/25 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full filter blur-xl pointer-events-none" />
                <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest block">Admit Card</span>
                <h3 className="text-sm font-extrabold text-white mt-1 uppercase tracking-wide">{hall_ticket.number}</h3>
                <div className="mt-4 pt-4 border-t border-white/5 space-y-2 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Center:</span>
                    <span className="font-semibold text-slate-300 truncate w-36 text-right" title={hall_ticket.center}>{hall_ticket.center}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Roll No:</span>
                    <span className="font-semibold text-slate-300">{profile.roll_number}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="my-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
                <span>Hall ticket blocked due to fee dues or attendance shortage.</span>
              </div>
            )}

            <button
              onClick={() => window.print()}
              disabled={!hall_ticket}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs cursor-pointer shadow-lg shadow-indigo-600/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              Print Hall Ticket
            </button>
          </div>
        </div>
      )}

      {/* ══ FEES TAB ══ */}
      {activeTab === 'fees' && (
        <div className="glass-panel rounded-3xl p-6 border border-white/10 max-w-xl mx-auto">
          <h2 className="text-lg font-bold text-white font-heading mb-6 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-indigo-400" /> Tuition Fee & Dues Ledger
          </h2>

          {fee ? (
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-slate-950/40 border border-white/5 flex justify-between items-center">
                <div>
                  <span className="text-xs text-slate-500 uppercase tracking-wide block">Annual Tuition</span>
                  <span className="text-3xl font-extrabold text-white mt-1 block">₹{fee.tuition_fee.toLocaleString()}</span>
                </div>
                <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                  fee.payment_status.toLowerCase() === 'paid'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : fee.payment_status.toLowerCase() === 'pending'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                }`}>
                  {fee.payment_status}
                </span>
              </div>

              <div className="space-y-2 text-xs text-slate-400 leading-relaxed p-4 bg-white/2 rounded-2xl border border-white/5">
                <p>• Dues must be cleared before exam center allocation and hall ticket collection.</p>
                <p>• Bank transaction fees apply on online payments. Cash desk: 10:00 AM – 3:00 PM.</p>
              </div>

              {fee.payment_status.toLowerCase() !== 'paid' && (
                <button className="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 font-bold text-white text-xs cursor-pointer shadow-lg shadow-indigo-600/20 transition-all">
                  Proceed to Payment Gateway
                </button>
              )}
            </div>
          ) : (
            <div className="text-center py-10 text-slate-400">No fee records found.</div>
          )}
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
