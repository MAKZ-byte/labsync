import { useState } from 'react';
import { CalendarClock, CalendarPlus, Monitor, Users } from 'lucide-react';
import { StatusText } from '../components/StatusText';
import { useLabSync } from '../context/LabSyncContext';
import { LabOperationalStatus } from '../types/models';

export function DashboardPage() {
  const {
    currentUser,
    labs,
    reservations,
    equipment,
    attendance,
    activities,
    updateLabStatus,
    setActivePage,
    setReservationDraft,
  } = useLabSync();

  const [statusFilter, setStatusFilter] = useState<'All' | LabOperationalStatus>('All');

  const availableCount = labs.filter((l) => l.status === 'Available').length;
  const occupiedCount = labs.filter((l) => l.status === 'Occupied').length;
  const maintenanceCount = labs.filter((l) => l.status === 'Maintenance').length;

  const totalEquipmentUnits = equipment.reduce((sum, item) => sum + item.quantity, 0);
  const operationalUnits = equipment
    .filter((item) => item.condition === 'Operational')
    .reduce((sum, item) => sum + item.quantity, 0);
  const operationalPercent =
    totalEquipmentUnits > 0 ? Math.round((operationalUnits / totalEquipmentUnits) * 100) : 100;

  const activeReservationsCount = reservations.filter((r) => r.status !== 'Cancelled').length;
  const pendingReservationsCount = reservations.filter((r) => r.status === 'Pending').length;

  const presentCount = attendance.filter(
    (a) => a.status === 'Present' || a.status === 'Late'
  ).length;
  const attendanceRate =
    attendance.length > 0 ? Math.round((presentCount / attendance.length) * 100) : 0;

  const filteredLabs =
    statusFilter === 'All' ? labs : labs.filter((lab) => lab.status === statusFilter);

  const canModifyLabStatus =
    currentUser?.role === 'Admin' || currentUser?.role === 'Lab Attendant';

  const handleQuickReserve = (labId: string) => {
    setReservationDraft({ labId });
    setActivePage('reservations');
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <section aria-label="Laboratory Summary Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Campus Labs</span>
            <CalendarClock className="w-4 h-4 text-violet-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{labs.length}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {availableCount} available · {occupiedCount} occupied · {maintenanceCount} maintenance
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Active Reservations</span>
            <CalendarPlus className="w-4 h-4 text-violet-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {activeReservationsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {pendingReservationsCount} awaiting approval
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Equipment Operational</span>
            <Monitor className="w-4 h-4 text-violet-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {operationalPercent}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {operationalUnits} of {totalEquipmentUnits} tracked units ready
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Logged Attendance Rate</span>
            <Users className="w-4 h-4 text-violet-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {attendanceRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {presentCount} of {attendance.length} student check-ins
          </p>
        </div>
      </section>

      {/* Main Content Split: Live Lab Status Table + Activity & Upcoming */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Live Laboratory Status */}
        <section className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Live Laboratory Status
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Current room occupancy, assigned attendant, and hardware focus
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
              {(['All', 'Available', 'Occupied', 'Maintenance'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    statusFilter === tab
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Laboratory</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Current Session</th>
                  <th className="py-3 px-4 text-right">Seats</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredLabs.map((lab) => (
                  <tr key={lab.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">
                        <span className="font-mono text-violet-800 mr-1.5">{lab.code}</span>
                        {lab.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {lab.building} · Attendant: {lab.attendantName}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      {canModifyLabStatus ? (
                        <select
                          aria-label={`Change status for ${lab.code}`}
                          value={lab.status}
                          onChange={(e) =>
                            updateLabStatus(lab.id, e.target.value as LabOperationalStatus)
                          }
                          className="text-xs font-medium bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-600"
                        >
                          <option value="Available">Available</option>
                          <option value="Occupied">Occupied</option>
                          <option value="Maintenance">Maintenance</option>
                        </select>
                      ) : (
                        <StatusText status={lab.status} />
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      {lab.currentCourse ? (
                        <div>
                          <p className="text-xs font-medium text-slate-800">{lab.currentCourse}</p>
                          <p className="text-xs text-slate-500">{lab.currentInstructor}</p>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Open for booking</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {lab.capacity}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActivePage('timetable')}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                        >
                          Timetable
                        </button>
                        <button
                          type="button"
                          disabled={lab.status === 'Maintenance'}
                          onClick={() => handleQuickReserve(lab.id)}
                          className="px-2.5 py-1.5 text-xs font-medium text-white bg-violet-700 hover:bg-violet-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-md transition-colors whitespace-nowrap"
                        >
                          Reserve
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Upcoming Bookings + Recent Log */}
        <div className="xl:col-span-4 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900">Upcoming Bookings</h2>
              <button
                type="button"
                onClick={() => setActivePage('reservations')}
                className="text-xs font-medium text-violet-700 hover:text-violet-900"
              >
                View all
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {reservations
                .filter((r) => r.status !== 'Cancelled')
                .slice(0, 4)
                .map((res) => {
                  const lab = labs.find((l) => l.id === res.labId);
                  return (
                    <div key={res.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          <span className="font-mono text-violet-800 mr-1">
                            {lab?.code ?? res.labId}
                          </span>
                          · {res.courseCode}
                        </span>
                        <StatusText status={res.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-1 tabular-nums">
                        {res.date} · {res.startTime}–{res.endTime} · {res.instructorName}
                      </p>
                    </div>
                  );
                })}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-4">Recent Activity</h2>
            <div className="space-y-3">
              {activities.slice(0, 5).map((act) => (
                <div key={act.id} className="text-xs border-b border-slate-100 pb-2.5 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between text-slate-400 tabular-nums">
                    <span className="font-medium text-slate-700">{act.actor}</span>
                    <span className="font-mono">{act.timestamp}</span>
                  </div>
                  <p className="text-slate-600 mt-0.5">
                    {act.action} <span className="text-slate-400">·</span>{' '}
                    <span className="font-medium text-violet-800">{act.target}</span>
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
