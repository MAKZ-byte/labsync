/**
 * LabSync - TypeScript side of the Assembly parity check
 * -------------------------------------------------------
 * Runs the SAME test cases that assembly/reservation_check.asm runs
 * (menu option 3) through the REAL function used by the web app:
 *     validateReservationRequest()  in  src/services/labSyncService.ts
 * and prints the result, so the TypeScript and Assembly answers can be
 * compared side by side.
 *
 * Run from the project root:   npx tsx assembly/verify_ts_parity.ts
 *
 * This script only READS the existing service; it does not change the
 * application and it is not part of the Vite build.
 */
import { validateReservationRequest } from '../src/services/labSyncService';
import type { Laboratory, Reservation } from '../src/types/models';

const lab: Laboratory = {
  id: 'LAB-X', code: 'X-1', name: 'Parity Lab', building: 'Test', capacity: 100,
  status: 'Available', currentCourse: null, currentInstructor: null,
  attendantId: '', attendantName: '', hardwareFocus: '',
};

// Existing reservation = "range A" (10:15 - 11:45), same lab and date as the request.
const existing: Reservation = {
  id: 'RES-A', labId: 'LAB-X', date: '2026-12-02', startTime: '10:15', endTime: '11:45',
  courseCode: 'CS-101', courseTitle: 'Existing', instructorName: 'Prof. A', requestedBy: 'x',
  requestedRole: 'Teacher', expectedStudents: 10, purpose: 'x', status: 'Confirmed', createdAt: '',
};

// [start, end, expected conflict?, description]  (request = "range B")
const overlapCases: [string, string, boolean, string][] = [
  ['11:00', '12:30', true,  'partial overlap'],
  ['13:00', '14:30', false, 'no overlap'],
  ['11:45', '13:15', false, 'B starts exactly when A ends'],
  ['08:45', '10:15', false, 'B ends exactly when A starts'],
  ['10:30', '11:00', true,  'B inside A'],
  ['10:15', '11:45', true,  'identical ranges'],
  ['11:44', '13:00', true,  'overlap by 1 minute'],
  ['07:00', '18:00', true,  'B contains A'],
];

let failures = 0;
console.log('TypeScript validateReservationRequest()  vs expected  (A = 10:15-11:45)');
overlapCases.forEach(([start, end, expectConflict, label], i) => {
  const r = validateReservationRequest(
    { labId: 'LAB-X', date: '2026-12-02', startTime: start, endTime: end, expectedStudents: 1 },
    [lab], [existing], [] // empty timetable: only the reservation-overlap rule is exercised
  );
  const conflict = !r.valid && (r.error ?? '').startsWith('Duplicate booking blocked');
  const ok = conflict === expectConflict;
  if (!ok) failures++;
  console.log(
    `${String(i + 1).padStart(2)}. B ${start}-${end}  ${label.padEnd(30)} => ` +
      `${(conflict ? 'CONFLICT' : 'NO CONFLICT').padEnd(11)} ${ok ? '[PASS]' : '[FAIL]'}`
  );
});

const rangeCases: [string, string, boolean, string][] = [
  ['12:00', '11:00', false, 'end before start'],
  ['10:00', '10:00', false, 'zero length'],
  ['10:00', '11:00', true,  'normal range'],
];
rangeCases.forEach(([start, end, expectValid, label], i) => {
  const r = validateReservationRequest(
    { labId: 'LAB-X', date: '2026-12-03', startTime: start, endTime: end, expectedStudents: 1 },
    [lab], [], []
  );
  const ok = r.valid === expectValid;
  if (!ok) failures++;
  console.log(
    `${String(overlapCases.length + i + 1).padStart(2)}. Range ${start}-${end}  ${label.padEnd(26)} => ` +
      `${(r.valid ? 'VALID' : 'INVALID').padEnd(11)} ${ok ? '[PASS]' : '[FAIL]'}`
  );
});

console.log(failures === 0 ? '\nAll 11 cases match the expected results.' : `\n${failures} case(s) FAILED.`);
if (failures > 0) throw new Error('TypeScript parity check failed');
