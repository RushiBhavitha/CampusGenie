import React, { useState, useEffect } from 'react';
import {
  Users,
  UserCheck,
  BookOpen,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Clock,
  Sparkles,
  PenLine,
  Send
} from 'lucide-react';

const FacultyDashboard = ({ facultyId, activeTab }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Attendance form
  const [attRoll, setAttRoll] = useState('');
  const [attSubject, setAttSubject] = useState('');
  const [attPercentage, setAttPercentage] = useState('');
  const [attSuccess, setAttSuccess] = useState('');
  const [attError, setAttError] = useState('');

  // Assignment form
  const [assignSubject, setAssignSubject] = useState('');
  const [assignDueDate, setAssignDueDate] = useState('');
  const [assignSuccess, setAssignSuccess] = useState('');
  const [assignError, setAssignError] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`http://localhost:8000/api/faculty/dashboard-data?faculty_id=${facultyId}`);
      if (!res.ok) throw new Error('Failed to load faculty portal data.');
      const val = await res.json();
      setData(val);
      if (val.profile) {
        setAssignSubject(val.profile.subject);
        setAttSubject(val.profile.subject);
      }
    } catch (err) {
      setError(err.message || 'Connection error.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [facultyId]);

  const handleUpdateAttendance = async (e) => {
    e.preventDefault();
    if (!attRoll || !attSubject || !attPercentage) return;
    setAttSuccess('');
    setAttError('');
    try {
      const res = await fetch('http://localhost:8000/api/faculty/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roll_number: attRoll,
          subject: attSubject,
          attendance_percentage: parseFloat(attPercentage)
        })
      });
      if (!res.ok) throw new Error('Could not update attendance. Verify roll number.');
      const response = await res.json();
      setAttSuccess(response.message);
      setAttRoll('');
      setAttPercentage('');
      fetchData();
    } catch (err) {
      setAttError(err.message);
    }
  };

  const handlePostAssignment = async (e) => {
    e.preventDefault();
    if (!assignSubject || !assignDueDate) return;
    setAssignSuccess('');
    setAssignError('');
    try {
      const res = await fetch('http://localhost:8000/api/faculty/assignment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: assignSubject,
          due_date: assignDueDate,
          department: data.profile.department
        })
      });
      if (!res.ok) throw new Error('Could not post assignment.');
      const response = await res.json();
      setAssignSuccess(response.message);
      setAssignDueDate('');
      fetchData();
    } catch (err) {
      setAssignError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-indigo-400 gap-3">
        <Clock className="w-8 h-8 animate-spin" />
        <span className="font-semibold">Loading faculty portal...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex-1 p-8 text-center text-rose-400">
        <AlertTriangle className="w-12 h-12 mx-auto mb-4" />
        <p className="text-lg font-bold">{error || 'Failed to retrieve faculty details.'}</p>
        <button onClick={fetchData} className="mt-4 px-4 py-2 bg-indigo-600 rounded-xl text-white">Retry</button>
      </div>
    );
  }

  const { profile, students, assignments } = data;

  // Calculate at-risk count
  const atRiskCount = students.filter(s => s.risk_status !== 'Low Risk').length;

  return (
    <div className="flex-1 p-6 overflow-y-auto relative space-y-6 max-w-7xl mx-auto w-full">
      {/* Background accents */}
      <div className="glow-bg-indigo top-1/4 right-0 pointer-events-none" />
      <div className="glow-bg-emerald bottom-0 left-0 pointer-events-none" />

      {/* ── Profile Header ── */}
      <div className="glass-panel rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 border border-white/10 glow-card-indigo">
        <div>
          <span className="text-xs uppercase tracking-widest text-indigo-400 font-extrabold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Welcome back, Professor Portal
          </span>
          <h1 className="text-3xl font-extrabold text-white mt-1 leading-none">{profile.name}</h1>
          <p className="text-slate-400 text-sm mt-2 font-medium">
            Faculty ID: <span className="text-indigo-300 font-bold">{profile.faculty_id}</span>
            {' '}| Dept: <span className="text-white">{profile.department}</span>
            {' '}| Subject: <span className="text-white">{profile.subject}</span>
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <div className="glass-panel p-4 rounded-2xl text-center border border-white/5 w-28">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">My Students</span>
            <span className="text-2xl font-extrabold text-emerald-400 block mt-1">{students.length}</span>
          </div>
          <div className="glass-panel p-4 rounded-2xl text-center border border-white/5 w-28">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">At-Risk</span>
            <span className={`text-2xl font-extrabold block mt-1 ${atRiskCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {atRiskCount}
            </span>
          </div>
        </div>
      </div>

      {/* ══ DASHBOARD TAB ══ */}
      {activeTab === 'dashboard' && (
        <div className="glass-panel rounded-3xl p-6 border border-white/10">
          <h2 className="text-lg font-bold text-white font-heading mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            Students Performance — {profile.department} Department
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead>
                <tr className="border-b border-white/5 text-slate-400 uppercase font-bold text-[10px] tracking-wider">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Roll Number</th>
                  <th className="py-3 px-4">CGPA</th>
                  <th className="py-3 px-4">Avg Attendance</th>
                  <th className="py-3 px-4 text-center">Risk Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {students.map((student, idx) => (
                  <tr key={idx} className="hover:bg-white/2 transition-colors">
                    <td className="py-4 px-4 font-bold text-white">{student.name}</td>
                    <td className="py-4 px-4 font-bold text-indigo-300">{student.roll_number}</td>
                    <td className="py-4 px-4 font-semibold">{student.cgpa}</td>
                    <td className={`py-4 px-4 font-bold ${student.average_attendance < 75 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {student.average_attendance}%
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full uppercase text-[9px] font-bold tracking-wide ${
                        student.risk_status === 'High Risk' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                        student.risk_status === 'Medium Risk' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                        'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}>
                        {student.risk_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══ ATTENDANCE TAB ══ */}
      {activeTab === 'manage-attendance' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="glass-panel rounded-3xl p-6 border border-white/10 lg:col-span-1">
            <h2 className="text-base font-bold text-white font-heading mb-4 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-indigo-400" /> Record Attendance
            </h2>

            {attSuccess && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" /> {attSuccess}
              </div>
            )}
            {attError && (
              <div className="p-3 mb-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" /> {attError}
              </div>
            )}

            <form onSubmit={handleUpdateAttendance} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Select Student</label>
                <select
                  value={attRoll}
                  onChange={e => setAttRoll(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                >
                  <option value="">-- Choose Student --</option>
                  {students.map((s, idx) => (
                    <option key={idx} value={s.roll_number}>{s.name} ({s.roll_number})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Subject</label>
                <input
                  type="text"
                  value={attSubject}
                  onChange={e => setAttSubject(e.target.value)}
                  placeholder="e.g., Machine Learning"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Attendance %</label>
                <input
                  type="number" min="0" max="100" step="0.1"
                  value={attPercentage}
                  onChange={e => setAttPercentage(e.target.value)}
                  placeholder="e.g., 85"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button type="submit" className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 cursor-pointer flex items-center justify-center gap-2">
                <Send className="w-3.5 h-3.5" /> Log Attendance
              </button>
            </form>
          </div>

          {/* Student Attendance Quick-View */}
          <div className="glass-panel rounded-3xl p-6 border border-white/10 lg:col-span-2">
            <h2 className="text-base font-bold text-white font-heading mb-4">Student Attendance Overview</h2>
            <div className="space-y-3">
              {students.map((s, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-slate-950/20 border border-white/5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-white block">{s.name}</span>
                    <span className="text-slate-400 text-[10px] block mt-0.5">{s.roll_number}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className={`font-extrabold text-sm ${s.average_attendance < 75 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {s.average_attendance}%
                      </span>
                      {s.average_attendance < 75 && (
                        <span className="text-rose-400 block text-[10px]">⚠ Below 75%</span>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        setAttRoll(s.roll_number);
                        setAttPercentage(s.average_attendance.toString());
                      }}
                      className="px-3 py-1.5 bg-white/5 hover:bg-indigo-600 rounded-lg font-semibold text-slate-300 hover:text-white transition-all cursor-pointer text-[10px] flex items-center gap-1"
                    >
                      <PenLine className="w-3 h-3" /> Update
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ══ ASSIGNMENTS TAB ══ */}
      {activeTab === 'manage-assignments' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Post form */}
          <div className="glass-panel rounded-3xl p-6 border border-white/10 lg:col-span-1">
            <h2 className="text-base font-bold text-white font-heading mb-4 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-400" /> Post New Assignment
            </h2>

            {assignSuccess && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" /> {assignSuccess}
              </div>
            )}
            {assignError && (
              <div className="p-3 mb-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" /> {assignError}
              </div>
            )}

            <form onSubmit={handlePostAssignment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Subject</label>
                <input
                  type="text"
                  value={assignSubject}
                  onChange={e => setAssignSubject(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Submission Due Date</label>
                <input
                  type="date"
                  value={assignDueDate}
                  onChange={e => setAssignDueDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button type="submit" className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 cursor-pointer flex items-center justify-center gap-2">
                <Send className="w-3.5 h-3.5" /> Post Assignment
              </button>
            </form>
          </div>

          {/* Assignment Tracker */}
          <div className="glass-panel rounded-3xl p-6 border border-white/10 lg:col-span-2">
            <h2 className="text-base font-bold text-white font-heading mb-4">Posted Assignments Tracker</h2>
            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {assignments.length === 0 && (
                <div className="text-center py-10 text-slate-400 text-xs font-semibold">No assignments posted yet.</div>
              )}
              {assignments.map((a, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-slate-950/20 border border-white/5 flex items-center justify-between text-xs hover:border-indigo-500/20 transition-all">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white">{a.subject}</span>
                      <span className="text-[10px] text-slate-400">→ {a.student_name} ({a.student_roll})</span>
                    </div>
                    <span className="text-slate-400 text-[10px] block mt-1">Due: {a.due_date}</span>
                  </div>
                  <span className={`px-2.5 py-1 text-[9px] rounded-full uppercase tracking-wider font-extrabold shrink-0 ${
                    a.status.toLowerCase() === 'completed'
                      ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                  }`}>
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacultyDashboard;
