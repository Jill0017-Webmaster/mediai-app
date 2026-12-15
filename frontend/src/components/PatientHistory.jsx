import React, { useState, useEffect } from 'react';
import { History, Search, RefreshCw, Eye, ShieldAlert, CheckCircle, AlertTriangle, Calendar, User } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function PatientHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/history`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } catch (err) {
      console.error('Failed to fetch history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const filteredHistory = history.filter(
    (item) =>
      item.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.patient_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.risk_status?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const diagnosisMap = {
    0: 'Cardiovascular',
    1: 'Respiratory',
    2: 'Diabetes / Metabolic',
    3: 'Renal (Kidney)',
    4: 'Other',
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="glass-card rounded-2xl p-6 border border-sky-500/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
            <History className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">SQLite Patient Clinical History Database</h2>
            <p className="text-xs text-slate-400">Recorded 30-day readmission risk assessments logged in SQLite</p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search Name, ID or Risk..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <button
            onClick={fetchHistory}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
            title="Refresh DB Records"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* History Table */}
      <div className="glass-card rounded-2xl border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-sky-400" />
            <span className="text-xs font-semibold">Loading patient history from SQLite...</span>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <User className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold">No historical patient records found.</p>
            <p className="text-xs text-slate-500">Run a clinical assessment in the first tab to automatically save patient records here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
                <tr>
                  <th className="py-3.5 px-4">Patient ID</th>
                  <th className="py-3.5 px-4">Patient Name</th>
                  <th className="py-3.5 px-4">Age</th>
                  <th className="py-3.5 px-4">Diagnosis</th>
                  <th className="py-3.5 px-4">Risk Status</th>
                  <th className="py-3.5 px-4">Probability</th>
                  <th className="py-3.5 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredHistory.map((row, idx) => {
                  const isHigh = row.risk_status === 'HIGH';
                  const isMed = row.risk_status === 'MEDIUM';

                  return (
                    <tr key={idx} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-mono text-sky-400 font-semibold">{row.patient_id || `PAT-${row.id}`}</td>
                      <td className="py-3 px-4 font-bold text-white">{row.patient_name || 'N/A'}</td>
                      <td className="py-3 px-4">{row.age} yo</td>
                      <td className="py-3 px-4 text-slate-300">{diagnosisMap[row.primary_diagnosis] || 'General'}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                            isHigh
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                              : isMed
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          }`}
                        >
                          {isHigh ? <ShieldAlert className="w-3 h-3" /> : isMed ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle className="w-3 h-3" />}
                          {row.risk_status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-white">
                        {(row.readmission_probability || 0).toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-slate-400 flex items-center gap-1.5">
                        <Calendar className="w-3 h-3 text-slate-500" />
                        {row.timestamp ? new Date(row.timestamp).toLocaleString() : 'Recent'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
