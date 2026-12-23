import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Search, Trash2, X } from 'lucide-react';
import { StatusText } from '../components/StatusText';
import { useLabSync } from '../context/LabSyncContext';
import { TIME_SLOTS } from '../data/mockData';
import { ReservationStatus } from '../types/models';

export function ReservationsPage() {
  const {
    currentUser,
    labs,
    reservations,
    reservationDraft,
    setReservationDraft,
    createReservation,
    updateReservationStatus,
    deleteReservation,
  } = useLabSync();

  const [labId, setLabId] = useState<string>(reservationDraft?.labId ?? labs[1]?.id ?? 'LAB-B204');
  const [date, setDate] = useState<string>(reservationDraft?.date ?? '2026-12-03');
  const [startTime, setStartTime] = useState<string>(reservationDraft?.startTime ?? '10:15');
  const [endTime, setEndTime] = useState<string>(reservationDraft?.endTime ?? '11:45');
  const [courseCode, setCourseCode] = useState<string>('SE-302');
  const [courseTitle, setCourseTitle] = useState<string>('Spring Boot Lab Session');
  const [instructorName, setInstructorName] = useState<string>(
    currentUser?.role === 'Teacher' ? currentUser.name : 'Prof. Tariq Mahmood'
  );
  const [expectedStudents, setExpectedStudents] = useState<number>(30);
  const [purpose, setPurpose] = useState<string>('Practical lab exercise and evaluation');

  const [formError, setFormError] = useState<string>('');
  const [formSuccess, setFormSuccess] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'All' | ReservationStatus>('All');

  useEffect(() => {
    if (reservationDraft) {
      if (reservationDraft.labId) setLabId(reservationDraft.labId);
      if (reservationDraft.date) setDate(reservationDraft.date);
      if (reservationDraft.startTime) setStartTime(reservationDraft.startTime);
      if (reservationDraft.endTime) setEndTime(reservationDraft.endTime);
      setReservationDraft(null);
    }
  }, [reservationDraft, setReservationDraft]);

  const handleSlotPreset = (slotStart: string) => {
    const matched = TIME_SLOTS.find((s) => s.start === slotStart);
    if (matched) {
      setStartTime(matched.start);
      setEndTime(matched.end);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!courseCode.trim() || !courseTitle.trim() || !instructorName.trim()) {
      setFormError('Please fill in Course Code, Course Title, and Instructor Name.');
      return;
    }

    const result = createReservation({
      labId,
      date,
      startTime,
      endTime,
      courseCode,
      courseTitle,
      instructorName,
      expectedStudents: Number(expectedStudents),
      purpose,
    });

    if (!result.valid) {
      setFormError(result.error ?? 'Reservation could not be created.');
      return;
    }

    const selectedLab = labs.find((l) => l.id === labId);
    setFormSuccess(
      `Reservation saved for ${selectedLab?.code ?? labId} on ${date} (${startTime}–${endTime}).`
    );
  };

  const canApprove = currentUser?.role === 'Admin' || currentUser?.role === 'Lab Attendant';

  const filteredReservations = reservations.filter((res) => {
    const matchesStatus = statusFilter === 'All' || res.status === statusFilter;
    const lab = labs.find((l) => l.id === res.labId);
    const haystack = `${res.id} ${res.courseCode} ${res.courseTitle} ${res.instructorName} ${lab?.code ?? ''} ${res.date}`.toLowerCase();
    const matchesSearch = haystack.includes(searchQuery.toLowerCase().trim());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Reservation Booking Form */}
      <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-slate-900">Book a Laboratory Class</h2>
        <p className="text-xs text-slate-500 mt-1">
          Duplicate time-slot bookings and weekly timetable conflicts are automatically blocked.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="res-lab" className="block text-xs font-medium text-slate-700 mb-1">
              Laboratory Room
            </label>
            <select
              id="res-lab"
              value={labId}
              onChange={(e) => setLabId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600"
            >
              {labs.map((lab) => (
                <option key={lab.id} value={lab.id}>
                  {lab.code} — {lab.name} ({lab.capacity} seats · {lab.status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="res-date" className="block text-xs font-medium text-slate-700 mb-1">
                Date
              </label>
              <input
                id="res-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </div>

            <div>
              <label htmlFor="res-slot" className="block text-xs font-medium text-slate-700 mb-1">
                Standard Time Slot
              </label>
              <select
                id="res-slot"
                value={startTime}
                onChange={(e) => handleSlotPreset(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot.start} value={slot.start}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="res-start" className="block text-xs font-medium text-slate-700 mb-1">
                Start Time
              </label>
              <input
                id="res-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </div>

            <div>
              <label htmlFor="res-end" className="block text-xs font-medium text-slate-700 mb-1">
                End Time
              </label>
              <input
                id="res-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="res-code" className="block text-xs font-medium text-slate-700 mb-1">
                Course Code
              </label>
              <input
                id="res-code"
                type="text"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="CS-221"
                required
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="res-title" className="block text-xs font-medium text-slate-700 mb-1">
                Course / Session Title
              </label>
              <input
                id="res-title"
                type="text"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="Database Systems Practical"
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="res-instructor"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Instructor Name
              </label>
              <input
                id="res-instructor"
                type="text"
                value={instructorName}
                onChange={(e) => setInstructorName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </div>

            <div>
              <label
                htmlFor="res-students"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Students
              </label>
              <input
                id="res-students"
                type="number"
                min={1}
                max={100}
                value={expectedStudents}
                onChange={(e) => setExpectedStudents(Number(e.target.value))}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="res-purpose" className="block text-xs font-medium text-slate-700 mb-1">
              Session Purpose / Requirements
            </label>
            <textarea
              id="res-purpose"
              rows={2}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formSuccess}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors"
          >
            Submit Reservation
          </button>
        </form>
      </section>

      {/* Right: Reservations Registry */}
      <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Reservation Schedule ({filteredReservations.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage confirmed, pending, and cancelled laboratory bookings
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search course or lab..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['All', 'Confirmed', 'Pending', 'Cancelled'] as const).map((tab) => (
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
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Lab & Date</th>
                <th className="py-3 px-4">Course & Instructor</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredReservations.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-xs text-slate-500">
                    No reservations match the current filter.
                  </td>
                </tr>
              ) : (
                filteredReservations.map((res) => {
                  const lab = labs.find((l) => l.id === res.labId);
                  return (
                    <tr key={res.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-xs font-semibold text-violet-900">
                          {lab?.code ?? res.labId} · {res.id}
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5 tabular-nums">
                          {res.date} · {res.startTime}–{res.endTime}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-sm font-medium text-slate-900">
                          <span className="font-mono text-xs mr-1.5 text-slate-600">
                            {res.courseCode}
                          </span>
                          {res.courseTitle}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {res.instructorName} · {res.expectedStudents} students
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <StatusText status={res.status} />
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {canApprove && res.status === 'Pending' && (
                            <button
                              type="button"
                              onClick={() => updateReservationStatus(res.id, 'Confirmed')}
                              title="Approve reservation"
                              className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          )}
                          {res.status !== 'Cancelled' && (
                            <button
                              type="button"
                              onClick={() => updateReservationStatus(res.id, 'Cancelled')}
                              title="Cancel reservation"
                              className="p-1.5 text-amber-700 hover:bg-amber-50 rounded-md transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteReservation(res.id)}
                            title="Delete reservation"
                            className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
