import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useLabSync } from '../context/LabSyncContext';
import { computeWeeklyReport } from '../services/labSyncService';
import { downloadCsv } from '../utils/exportCsv';

const WEEK_OPTIONS = [
  'Week 14 · Nov 30 – Dec 04, 2026',
  'Week 13 · Nov 23 – Nov 27, 2026',
  'Week 12 · Nov 16 – Nov 20, 2026',
];

export function ReportsPage() {
  const { labs, timetable, reservations, attendance, equipment } = useLabSync();
  const [selectedWeek, setSelectedWeek] = useState<string>(WEEK_OPTIONS[0]);
  const [labFilter, setLabFilter] = useState<string>('All');

  const metrics = useMemo(
    () => computeWeeklyReport(labs, timetable, reservations, attendance, equipment),
    [labs, timetable, reservations, attendance, equipment]
  );

  const visibleMetrics =
    labFilter === 'All' ? metrics : metrics.filter((m) => m.labId === labFilter);

  const totalBookedHours = visibleMetrics.reduce((s, m) => s + m.totalBookedHours, 0);
  const avgUtilization =
    visibleMetrics.length > 0
      ? Math.round(
          visibleMetrics.reduce((s, m) => s + m.utilizationPercent, 0) / visibleMetrics.length
        )
      : 0;
  const avgAttendance =
    visibleMetrics.length > 0
      ? Math.round(
          visibleMetrics.reduce((s, m) => s + m.attendanceRate, 0) / visibleMetrics.length
        )
      : 0;
  const totalIssues = visibleMetrics.reduce((s, m) => s + m.equipmentIssues, 0);

  const handleExportCsv = () => {
    downloadCsv(
      `labsync-weekly-report-${selectedWeek.slice(0, 7).replace(/\s+/g, '-').toLowerCase()}.csv`,
      [
        'Lab Code',
        'Laboratory Name',
        'Scheduled Hours',
        'Ad-hoc Reserved Hours',
        'Total Booked Hours',
        'Utilization %',
        'Avg Attendance %',
        'Equipment Issues',
      ],
      visibleMetrics.map((m) => [
        m.labCode,
        m.labName,
        m.scheduledHours,
        m.reservedHours,
        m.totalBookedHours,
        `${m.utilizationPercent}%`,
        `${m.attendanceRate}%`,
        m.equipmentIssues,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Report Controls */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="report-week" className="block text-xs font-medium text-slate-500 mb-1">
              Reporting Period
            </label>
            <select
              id="report-week"
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600"
            >
              {WEEK_OPTIONS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-lab" className="block text-xs font-medium text-slate-500 mb-1">
              Laboratory Scope
            </label>
            <select
              id="report-lab"
              value={labFilter}
              onChange={(e) => setLabFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600"
            >
              <option value="All">All Campus Labs</option>
              {labs.map((lab) => (
                <option key={lab.id} value={lab.id}>
                  {lab.code} — {lab.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </section>

      {/* Weekly KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Total Booked Lab Hours</span>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {totalBookedHours.toFixed(1)} hrs
          </p>
          <p className="mt-1 text-xs text-slate-500">Timetable + approved reservations</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Average Lab Utilization</span>
          <p className="mt-2 text-2xl font-semibold text-violet-800 tabular-nums">
            {avgUtilization}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Based on 40 hrs/week capacity</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Average Attendance</span>
          <p className="mt-2 text-2xl font-semibold text-emerald-700 tabular-nums">
            {avgAttendance}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Across recorded lab practicals</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Open Hardware Issues</span>
          <p className="mt-2 text-2xl font-semibold text-amber-700 tabular-nums">
            {totalIssues}
          </p>
          <p className="mt-1 text-xs text-slate-500">Units needing repair or maintenance</p>
        </div>
      </section>

      {/* Utilization Bar Chart (Lightweight Accessible SVG) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Weekly Utilization by Laboratory
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Scheduled class hours vs. ad-hoc reservation hours per room
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-violet-700 inline-block" />
              Scheduled Classes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-violet-300 inline-block" />
              Ad-hoc Reservations
            </span>
          </div>
        </div>

        <div className="space-y-4">
          {visibleMetrics.map((m) => {
            const scheduledPct = Math.min(100, (m.scheduledHours / m.weeklyCapacityHours) * 100);
            const reservedPct = Math.min(
              100 - scheduledPct,
              (m.reservedHours / m.weeklyCapacityHours) * 100
            );
            return (
              <div key={m.labId} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">
                    <span className="font-mono font-semibold text-violet-900 mr-2">
                      {m.labCode}
                    </span>
                    {m.labName}
                  </span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {m.totalBookedHours} / {m.weeklyCapacityHours} hrs ({m.utilizationPercent}%)
                  </span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-md overflow-hidden flex">
                  <div
                    className="h-full bg-violet-700 transition-all"
                    style={{ width: `${scheduledPct}%` }}
                    title={`Scheduled: ${m.scheduledHours} hrs`}
                  />
                  <div
                    className="h-full bg-violet-300 transition-all"
                    style={{ width: `${reservedPct}%` }}
                    title={`Reserved: ${m.reservedHours} hrs`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Detailed Weekly Breakdown Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Laboratory Performance Summary
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Laboratory</th>
                <th className="py-3 px-4 text-right">Scheduled Hrs</th>
                <th className="py-3 px-4 text-right">Reserved Hrs</th>
                <th className="py-3 px-4 text-right">Utilization</th>
                <th className="py-3 px-4 text-right">Avg Attendance</th>
                <th className="py-3 px-4 text-right">Hardware Issues</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {visibleMetrics.map((m) => (
                <tr key={m.labId} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4">
                    <span className="font-mono text-xs font-semibold text-violet-900 mr-2">
                      {m.labCode}
                    </span>
                    <span className="font-medium text-slate-900">{m.labName}</span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {m.scheduledHours.toFixed(1)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {m.reservedHours.toFixed(1)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-violet-800 tabular-nums">
                    {m.utilizationPercent}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-emerald-700 tabular-nums">
                    {m.attendanceRate}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-800 tabular-nums">
                    {m.equipmentIssues}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
