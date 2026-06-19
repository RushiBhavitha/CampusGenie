import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { 
  Users, 
  TrendingUp, 
  AlertTriangle, 
  UserPlus, 
  FileText, 
  Database,
  Clock,
  Sparkles,
  Building,
  CheckCircle2
} from 'lucide-react';

const AdminDashboard = ({ activeTab }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Student Form State
  const [sRoll, setSRoll] = useState("");
  const [sName, setSName] = useState("");
  const [sDept, setSDept] = useState("CSE");
  const [sYear, setSYear] = useState(1);
  const [sSem, setSSem] = useState(1);
  const [sSec, setSSec] = useState("A");
  const [sCgpa, setSCgpa] = useState("");
  const [sEmail, setSEmail] = useState("");
  const [sSuccess, setSSuccess] = useState("");

  // Faculty Form State
  const [fId, setFId] = useState("");
  const [fName, setFName] = useState("");
  const [fDept, setFDept] = useState("CSE");
  const [fSubject, setFSubject] = useState("");
  const [fSuccess, setFSuccess] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:8000/api/admin/dashboard-data");
      if (!res.ok) throw new Error("Failed to load Administrator reports.");
      const val = await res.json();
      setData(val);
    } catch (err) {
      setError(err.message || "Connection failure.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    if (!sRoll || !sName || !sCgpa || !sEmail) return;

    setSSuccess("");
    try {
      const res = await fetch("http://localhost:8000/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roll_number: sRoll,
          name: sName,
          department: sDept,
          year: parseInt(sYear),
          semester: parseInt(sSem),
          section: sSec,
          cgpa: parseFloat(sCgpa),
          email: sEmail
        })
      });
      if (!res.ok) {
        const errorVal = await res.json();
        throw new Error(errorVal.detail || "Failed to create student profile.");
      }
      const response = await res.json();
      setSSuccess(response.message);
      // Reset forms
      setSRoll("");
      setSName("");
      setSCgpa("");
      setSEmail("");
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateFaculty = async (e) => {
    e.preventDefault();
    if (!fId || !fName || !fSubject) return;

    setFSuccess("");
    try {
      const res = await fetch("http://localhost:8000/api/admin/faculty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          faculty_id: fId,
          name: fName,
          department: fDept,
          subject: fSubject
        })
      });
      if (!res.ok) {
        const errorVal = await res.json();
        throw new Error(errorVal.detail || "Failed to register faculty member.");
      }
      const response = await res.json();
      setFSuccess(response.message);
      setFId("");
      setFName("");
      setFSubject("");
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-indigo-400">
        <Clock className="w-8 h-8 animate-spin mr-2" />
        <span>Loading Admin Registry systems...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex-1 p-8 text-center text-rose-400">
        <AlertTriangle className="w-12 h-12 mx-auto mb-4" />
        <p className="text-lg font-bold">{error || "Failed to connect admin services."}</p>
        <button onClick={fetchData} className="mt-4 px-4 py-2 bg-indigo-600 rounded-xl text-white">Retry</button>
      </div>
    );
  }

  const { metrics, at_risk_students, departments, students, faculty } = data;
  
  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899'];

  return (
    <div className="flex-1 p-8 overflow-y-auto relative space-y-8 max-w-7xl mx-auto w-full">
      {/* Background accents */}
      <div className="glow-bg-indigo top-1/4 right-0"></div>
      <div className="glow-bg-emerald bottom-0 left-0"></div>

      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 border border-white/10 glow-card-indigo">
        <div>
          <span className="text-xs uppercase tracking-widest text-indigo-400 font-extrabold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> University System Core
          </span>
          <h1 className="text-3xl font-extrabold text-white mt-1 leading-none">Administration Hub</h1>
          <p className="text-slate-400 text-sm mt-2 font-medium">
            CampusGenie Global Directory | System Health Diagnostics | Analytics and Enrolment Services
          </p>
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <>
          {/* Aggregated Metric Blocks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="glass-panel p-6 rounded-3xl border border-white/8 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                <Users className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">Total Enrolled</span>
                <span className="text-2xl font-extrabold text-white block mt-1">{metrics.total_students} Students</span>
              </div>
            </div>

            <div className="glass-panel p-6 rounded-3xl border border-white/8 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <Building className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">Academic Staff</span>
                <span className="text-2xl font-extrabold text-white block mt-1">{metrics.total_faculty} Faculty</span>
              </div>
            </div>

            <div className="glass-panel p-6 rounded-3xl border border-white/8 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">Avg Attendance</span>
                <span className="text-2xl font-extrabold text-white block mt-1">{metrics.average_attendance}%</span>
              </div>
            </div>

            <div className="glass-panel p-6 rounded-3xl border border-white/8 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-rose-400" />
              </div>
              <div>
                <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">At Academic Risk</span>
                <span className="text-2xl font-extrabold text-rose-400 block mt-1">{metrics.at_risk_count} Flags</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* At Risk Students Table Panel */}
            <div className="glass-panel rounded-3xl p-6 border border-white/8 lg:col-span-2 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-white font-heading mb-3 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  Academic Risk Student Register
                </h3>
                <p className="text-xs text-slate-400 mb-4">
                  Flagged profiles showing low attendance ratings or failed subject marks.
                </p>
              </div>

              <div className="space-y-3 overflow-y-auto max-h-80 pr-2 flex-1">
                {at_risk_students.map((rs, idx) => (
                  <div key={idx} className="p-3.5 rounded-2xl bg-slate-950/30 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="font-bold text-white block">{rs.name} ({rs.roll_number})</span>
                      <span className="text-[10px] text-slate-500 mt-0.5 block">Department: {rs.department}</span>
                    </div>
                    <div className="text-left sm:text-right max-w-xs space-y-1">
                      {rs.warnings.map((w, wi) => (
                        <span key={wi} className="block text-[10px] text-rose-300 font-medium">⚠️ {w}</span>
                      ))}
                    </div>
                  </div>
                ))}
                {at_risk_students.length === 0 && (
                  <div className="text-center py-12 text-slate-400 font-semibold">
                    ✅ Outstanding! No academic failures logged globally.
                  </div>
                )}
              </div>
            </div>

            {/* Department spread visualization chart */}
            <div className="glass-panel rounded-3xl p-6 border border-white/8 flex flex-col justify-between">
              <h3 className="text-sm font-bold text-white font-heading mb-4">Department Student Distribution</h3>
              <div className="h-60 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={departments}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="count"
                    >
                      {departments.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: 'rgba(255,255,255,0.1)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 text-[10px] font-semibold text-slate-400 mt-2">
                {departments.map((d, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span>{d.name}: {d.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'student-registry' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Create form */}
          <div className="glass-panel rounded-3xl p-6 border border-white/10 lg:col-span-1">
            <h2 className="text-base font-bold text-white font-heading mb-4 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-indigo-400" /> Enroll Student
            </h2>
            
            {sSuccess && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold">
                {sSuccess}
              </div>
            )}

            <form onSubmit={handleCreateStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Student Name</label>
                <input 
                  type="text" 
                  value={sName} 
                  onChange={(e) => setSName(e.target.value)} 
                  placeholder="e.g., Ramesh Babu"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Roll Number</label>
                  <input 
                    type="text" 
                    value={sRoll} 
                    onChange={(e) => setSRoll(e.target.value)} 
                    placeholder="21031A05..."
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Department</label>
                  <select 
                    value={sDept} 
                    onChange={(e) => setSDept(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                  >
                    <option value="CSE">CSE</option>
                    <option value="ECE">ECE</option>
                    <option value="EEE">EEE</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Year</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="4" 
                    value={sYear} 
                    onChange={(e) => setSYear(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Semester</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="2" 
                    value={sSem} 
                    onChange={(e) => setSSem(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Section</label>
                  <input 
                    type="text" 
                    value={sSec} 
                    onChange={(e) => setSSec(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Initial CGPA</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    min="0" 
                    max="10" 
                    value={sCgpa} 
                    onChange={(e) => setSCgpa(e.target.value)} 
                    placeholder="8.50"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                  <input 
                    type="email" 
                    value={sEmail} 
                    onChange={(e) => setSEmail(e.target.value)} 
                    placeholder="ramesh@..."
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 cursor-pointer"
              >
                Create Student Profile
              </button>
            </form>
          </div>

          {/* Directory list */}
          <div className="glass-panel rounded-3xl p-6 border border-white/10 lg:col-span-2">
            <h2 className="text-base font-bold text-white font-heading mb-4">University Student Registry</h2>
            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {students.map((s, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-slate-950/20 border border-white/5 flex items-center justify-between text-xs hover:border-indigo-500/20 transition-all">
                  <div>
                    <span className="font-bold text-white block">{s.name}</span>
                    <span className="text-slate-400 text-[10px] block mt-0.5">{s.roll_number} | {s.department} Department</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-indigo-400 block">CGPA: {s.cgpa}</span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">Year {s.year}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'faculty-registry' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Create form */}
          <div className="glass-panel rounded-3xl p-6 border border-white/10 lg:col-span-1">
            <h2 className="text-base font-bold text-white font-heading mb-4 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-indigo-400" /> Onboard Faculty
            </h2>
            
            {fSuccess && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold">
                {fSuccess}
              </div>
            )}

            <form onSubmit={handleCreateFaculty} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Faculty Name</label>
                <input 
                  type="text" 
                  value={fName} 
                  onChange={(e) => setFName(e.target.value)} 
                  placeholder="e.g., Dr. Radhakrishnan"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Faculty ID</label>
                  <input 
                    type="text" 
                    value={fId} 
                    onChange={(e) => setFId(e.target.value)} 
                    placeholder="e.g., F201"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Department</label>
                  <select 
                    value={fDept} 
                    onChange={(e) => setFDept(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                  >
                    <option value="CSE">CSE</option>
                    <option value="ECE">ECE</option>
                    <option value="EEE">EEE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Subject Specialization</label>
                <input 
                  type="text" 
                  value={fSubject} 
                  onChange={(e) => setFSubject(e.target.value)} 
                  placeholder="e.g., Embedded Systems"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 cursor-pointer"
              >
                Onboard Faculty
              </button>
            </form>
          </div>

          {/* Directory list */}
          <div className="glass-panel rounded-3xl p-6 border border-white/10 lg:col-span-2">
            <h2 className="text-base font-bold text-white font-heading mb-4">University Faculty Directory Hub</h2>
            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {faculty.map((f, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-slate-950/20 border border-white/5 flex items-center justify-between text-xs hover:border-indigo-500/20 transition-all">
                  <div>
                    <span className="font-bold text-white block">{f.name}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Specialization: {f.subject}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-emerald-400 block">{f.department}</span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">ID: {f.faculty_id}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
