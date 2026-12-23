import React, { useMemo, useState } from 'react';
import { CheckCheck, Download, Plus, Search, X } from 'lucide-react';
import { StatusText } from '../components/StatusText';
import { useLabSync } from '../context/LabSyncContext';
import { AttendanceStatus } from '../types/models';
import { downloadCsv } from '../utils/exportCsv';

const ATTENDANCE_OPTIONS: AttendanceStatus[] = ['Present', 'Late', 'Absent', 'Excused'];

export function AttendancePage() {
  const {
    currentUser,
    labs,
    attendance,
    updateAttendanceStatus,
    markSessionAllPresent,
    addStudentToSession,
  } = useLabSync();

  const sessions = useMemo(() => {
    const map = new Map<
      string,
      { sessionKey: string; labId: string; date: string; courseCode: string }
    >();
    attendance.forEach((rec) => {
      if (!map.has(rec.sessionKey)) {
        map.set(rec.sessionKey, {
          sessionKey: rec.sessionKey,
          labId: rec.labId,
          date: rec.date,
          courseCode: rec.courseCode,
        });
      }
    });
    return Array.from(map.values());
  }, [attendance]);

  const [selectedSessionKey, setSelectedSessionKey] = useState<string>(
    sessions[0]?.sessionKey ?? ''
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newStudentId, setNewStudentId] = useState<string>('');
  const [newStudentName, setNewStudentName] = useState<string>('');
  const [newWorkstation, setNewWorkstation] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');

  const activeSession =
    sessions.find((s) => s.sessionKey === selectedSessionKey) ?? sessions[0];

  const sessionRecords = attendance.filter(
    (rec) => rec.sessionKey === activeSession?.sessionKey
  );

  const filteredRecords = sessionRecords.filter((rec) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      rec.studentId.toLowerCase().includes(q) ||
      rec.studentName.toLowerCase().includes(q) ||
      rec.workstation.toLowerCase().includes(q)
    );
  });

  const presentCount = sessionRecords.filter((r) => r.status === 'Present').length;
  const lateCount = sessionRecords.filter((r) => r.status === 'Late').length;
  const absentCount = sessionRecords.filter((r) => r.status === 'Absent').length;
  const rate =
    sessionRecords.length > 0
      ? Math.round(((presentCount + lateCount) / sessionRecords.length) * 100)
      : 0;

  const canEditAttendance = currentUser?.role !== 'Student';

  const handleExportCsv = () => {
    if (!activeSession) return;
    const lab = labs.find((l) => l.id === activeSession.labId);
    downloadCsv(
      `labsync-attendance-${activeSession.courseCode}-${activeSession.date}.csv`,
      ['Session', 'Lab', 'Date', 'Student ID', 'Student Name', 'Workstation', 'Status', 'Check-in'],
      sessionRecords.map((r) => [
        r.courseCode,
        lab?.code ?? r.labId,
        r.date,
        r.studentId,
        r.studentName,
        r.workstation,
        r.status,
        r.checkInTime,
      ])
    );
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !newStudentId.trim() || !newStudentName.trim()) return;
    addStudentToSession({
      sessionKey: activeSession.sessionKey,
      labId: activeSession.labId,
      date: activeSession.date,
      courseCode: activeSession.courseCode,
      studentId: newStudentId,
      studentName: newStudentName,
      workstation: newWorkstation || 'PC-EXTRA',
    });
    setNewStudentId('');
    setNewStudentName('');
    setNewWorkstation('');
    setShowAddModal(false);
    setToastMessage('Student added to session roster.');
    setTimeout(() => setToastMessage(''), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Session Selector & Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label htmlFor="attendance-session" className="text-xs font-semibold text-slate-700 whitespace-nowrap">
              Lab Session
            </label>
            <select
              id="attendance-session"
              value={activeSession?.sessionKey ?? ''}
              onChange={(e) => setSelectedSessionKey(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600"
            >
              {sessions.map((s) => {
                const lab = labs.find((l) => l.id === s.labId);
                return (
                  <option key={s.sessionKey} value={s.sessionKey}>
                    {s.courseCode} · Lab {lab?.code ?? s.labId} · {s.date}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canEditAttendance && activeSession && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    markSessionAllPresent(activeSession.sessionKey);
                    setToastMessage('All students marked Present.');
                    setTimeout(() => setToastMessage(''), 3000);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark All Present</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-violet-800 bg-violet-50 hover:bg-violet-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Student</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="text-xs text-slate-500">Enrolled in Session</span>
            <p className="text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
              {sessionRecords.length}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500">Present / Late</span>
            <p className="text-lg font-semibold text-emerald-700 tabular-nums mt-0.5">
              {presentCount} / {lateCount}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500">Absent</span>
            <p className="text-lg font-semibold text-rose-700 tabular-nums mt-0.5">
              {absentCount}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500">Attendance Rate</span>
            <p className="text-lg font-semibold text-violet-800 tabular-nums mt-0.5">
              {rate}%
            </p>
          </div>
        </div>

        {toastMessage && (
          <p className="mt-3 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
            {toastMessage}
          </p>
        )}
      </section>

      {/* Roster Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Student Roster</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {canEditAttendance
                ? 'Click a status option to update live workstation attendance'
                : 'Read-only student view · Switch to Teacher or Lab Attendant to edit'}
            </p>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student or ID..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Student ID</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Workstation</th>
                <th className="py-3 px-4">Check-in</th>
                <th className="py-3 px-4">Status</th>
                {canEditAttendance && <th className="py-3 px-4 text-right">Mark</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-800 tabular-nums">
                    {rec.studentId}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900">{rec.studentName}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600">{rec.workstation}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                    {rec.checkInTime}
                  </td>
                  <td className="py-3 px-4">
                    <StatusText status={rec.status} />
                  </td>
                  {canEditAttendance && (
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                        {ATTENDANCE_OPTIONS.map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => updateAttendanceStatus(rec.id, option)}
                            className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                              rec.status === option
                                ? 'bg-violet-700 text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Add Student to Roster</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddStudent} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Student ID</label>
                <input
                  type="text"
                  value={newStudentId}
                  onChange={(e) => setNewStudentId(e.target.value)}
                  placeholder="CS-2024-078"
                  required
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="Sara Khan"
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assigned Workstation
                </label>
                <input
                  type="text"
                  value={newWorkstation}
                  onChange={(e) => setNewWorkstation(e.target.value)}
                  placeholder="PC-A101-07"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg"
                >
                  Add Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
