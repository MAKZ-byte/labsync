import { useState } from 'react';
import { CalendarPlus, Info, X } from 'lucide-react';
import { StatusText } from '../components/StatusText';
import { useLabSync } from '../context/LabSyncContext';
import { DAYS_OF_WEEK, TIME_SLOTS } from '../data/mockData';
import { DayOfWeek, TimetableSlot } from '../types/models';

const DAY_TO_NEXT_DATE: Record<DayOfWeek, string> = {
  Monday: '2026-12-07',
  Tuesday: '2026-12-01',
  Wednesday: '2026-12-02',
  Thursday: '2026-12-03',
  Friday: '2026-12-04',
};

export function TimetablePage() {
  const { labs, timetable, setActivePage, setReservationDraft } = useLabSync();
  const [selectedLabId, setSelectedLabId] = useState<string>(labs[0]?.id ?? 'LAB-A101');
  const [selectedSlot, setSelectedSlot] = useState<TimetableSlot | null>(null);

  const activeLab = labs.find((l) => l.id === selectedLabId) ?? labs[0];

  const findSlot = (day: DayOfWeek, start: string): TimetableSlot | undefined =>
    timetable.find(
      (item) => item.labId === selectedLabId && item.day === day && item.startTime === start
    );

  const handleBookOpenSlot = (day: DayOfWeek, start: string, end: string) => {
    setReservationDraft({
      labId: selectedLabId,
      date: DAY_TO_NEXT_DATE[day],
      startTime: start,
      endTime: end,
    });
    setActivePage('reservations');
  };

  return (
    <div className="space-y-6">
      {/* Lab Selector & Summary Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Weekly Laboratory Availability
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a laboratory to view scheduled classes or click any open slot to reserve it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {labs.map((lab) => {
              const selected = lab.id === selectedLabId;
              return (
                <button
                  key={lab.id}
                  type="button"
                  onClick={() => setSelectedLabId(lab.id)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-violet-700 text-white border-violet-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-mono mr-1.5">{lab.code}</span>
                  {lab.name.split('&')[0].trim()}
                </button>
              );
            })}
          </div>
        </div>

        {activeLab && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
            <span>
              Room: <strong className="text-slate-900 font-mono">{activeLab.code}</strong>
            </span>
            <span>
              Location: <strong className="text-slate-900">{activeLab.building}</strong>
            </span>
            <span className="tabular-nums">
              Capacity: <strong className="text-slate-900">{activeLab.capacity} seats</strong>
            </span>
            <span>
              Attendant: <strong className="text-slate-900">{activeLab.attendantName}</strong>
            </span>
            <StatusText status={activeLab.status} />
          </div>
        )}
      </section>

      {/* Weekly Grid */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-4 w-36">Time Slot</th>
                {DAYS_OF_WEEK.map((day) => (
                  <th key={day} className="py-3.5 px-3">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {TIME_SLOTS.map((slot) => (
                <tr key={slot.start} className="align-top">
                  <td className="py-4 px-4 font-mono text-xs font-medium text-slate-600 bg-slate-50/50 tabular-nums whitespace-nowrap">
                    {slot.label}
                  </td>
                  {DAYS_OF_WEEK.map((day) => {
                    const scheduled = findSlot(day, slot.start);
                    if (scheduled) {
                      return (
                        <td key={day} className="p-2">
                          <button
                            type="button"
                            onClick={() => setSelectedSlot(scheduled)}
                            className="w-full text-left p-3 rounded-lg bg-violet-50 border border-violet-200 hover:border-violet-400 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono text-xs font-semibold text-violet-900">
                                {scheduled.courseCode}
                              </span>
                              <span className="text-[11px] font-medium text-violet-700">
                                {scheduled.section}
                              </span>
                            </div>
                            <p className="mt-1 text-xs font-medium text-slate-900 line-clamp-1">
                              {scheduled.courseTitle}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                              {scheduled.instructorName}
                            </p>
                          </button>
                        </td>
                      );
                    }

                    const disabledForMaintenance = activeLab?.status === 'Maintenance';
                    return (
                      <td key={day} className="p-2">
                        <button
                          type="button"
                          disabled={disabledForMaintenance}
                          onClick={() => handleBookOpenSlot(day, slot.start, slot.end)}
                          className={`w-full h-full min-h-[76px] p-3 rounded-lg border border-dashed text-left transition-colors flex flex-col justify-between ${
                            disabledForMaintenance
                              ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                              : 'border-slate-200 bg-white hover:border-violet-400 hover:bg-violet-50/30 text-slate-500 hover:text-violet-800'
                          }`}
                        >
                          <span className="text-xs font-medium">
                            {disabledForMaintenance ? 'Maintenance' : 'Available'}
                          </span>
                          {!disabledForMaintenance && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-700">
                              <CalendarPlus className="w-3 h-3" />
                              Reserve slot
                            </span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Class Session Details Modal */}
      {selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2 text-violet-800">
                <Info className="w-4 h-4 shrink-0" />
                <span className="font-mono text-xs font-semibold">{selectedSlot.courseCode}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
                aria-label="Close session details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h3 className="mt-2 text-lg font-semibold text-slate-900">
              {selectedSlot.courseTitle}
            </h3>

            <dl className="mt-4 space-y-2.5 text-sm border-t border-slate-100 pt-4">
              <div className="flex justify-between">
                <dt className="text-slate-500">Laboratory</dt>
                <dd className="font-medium text-slate-900">
                  {activeLab?.code} · {activeLab?.name}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Day & Time</dt>
                <dd className="font-medium text-slate-900 tabular-nums">
                  {selectedSlot.day}, {selectedSlot.startTime}–{selectedSlot.endTime}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Instructor</dt>
                <dd className="font-medium text-slate-900">{selectedSlot.instructorName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Section</dt>
                <dd className="font-medium text-slate-900">{selectedSlot.section}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Enrolled Students</dt>
                <dd className="font-medium text-slate-900 tabular-nums">
                  {selectedSlot.enrolledCount} / {activeLab?.capacity}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
