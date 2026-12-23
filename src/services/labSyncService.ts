import {
  AttendanceRecord,
  DayOfWeek,
  EquipmentItem,
  Laboratory,
  Reservation,
  TimetableSlot,
  User,
} from '../types/models';

/**
 * LabSync Service Layer
 * ---------------------
 * Currently runs purely on in-memory / localStorage prototype data.
 * When migrating to Java Spring Boot + MySQL:
 *   1. Set API_BASE_URL (e.g., "http://localhost:8080/api")
 *   2. Replace each helper method with fetch(`${API_BASE_URL}/...`) calls.
 *   3. Keep the same request/response shapes from src/types/models.ts.
 */

export interface ReservationValidationResult {
  valid: boolean;
  error?: string;
}

const WEEKDAY_MAP: Record<number, DayOfWeek | null> = {
  0: null, // Sunday
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: null, // Saturday
};

export function getDayOfWeekFromDate(dateStr: string): DayOfWeek | null {
  if (!dateStr) return null;
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return WEEKDAY_MAP[parsed.getDay()] ?? null;
}

function toMinutes(timeStr: string): number {
  const [hh, mm] = timeStr.split(':').map(Number);
  return hh * 60 + mm;
}

function timesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return toMinutes(startA) < toMinutes(endB) && toMinutes(startB) < toMinutes(endA);
}

/**
 * Prevents duplicate or overlapping reservations against:
 *  - Existing active reservations (same lab, date, overlapping time)
 *  - Recurring weekly timetable classes (same lab, weekday, overlapping time)
 *  - Lab capacity limits & maintenance lockouts
 *
 * Future Spring Boot endpoint: POST /api/reservations/validate
 */
export function validateReservationRequest(
  candidate: {
    labId: string;
    date: string;
    startTime: string;
    endTime: string;
    expectedStudents: number;
  },
  labs: Laboratory[],
  reservations: Reservation[],
  timetable: TimetableSlot[]
): ReservationValidationResult {
  const lab = labs.find((item) => item.id === candidate.labId);
  if (!lab) {
    return { valid: false, error: 'Selected laboratory was not found.' };
  }

  if (toMinutes(candidate.startTime) >= toMinutes(candidate.endTime)) {
    return { valid: false, error: 'End time must be later than start time.' };
  }

  if (lab.status === 'Maintenance') {
    return {
      valid: false,
      error: `${lab.code} (${lab.name}) is currently under maintenance and cannot be reserved.`,
    };
  }

  if (candidate.expectedStudents <= 0) {
    return { valid: false, error: 'Expected student count must be at least 1.' };
  }

  if (candidate.expectedStudents > lab.capacity) {
    return {
      valid: false,
      error: `Expected students (${candidate.expectedStudents}) exceeds ${lab.code} seating capacity (${lab.capacity}).`,
    };
  }

  // 1. Check duplicate/overlapping reservations on the exact date
  const duplicateReservation = reservations.find(
    (res) =>
      res.status !== 'Cancelled' &&
      res.labId === candidate.labId &&
      res.date === candidate.date &&
      timesOverlap(candidate.startTime, candidate.endTime, res.startTime, res.endTime)
  );

  if (duplicateReservation) {
    return {
      valid: false,
      error: `Duplicate booking blocked: ${lab.code} is already reserved on ${candidate.date} (${duplicateReservation.startTime}–${duplicateReservation.endTime}) for ${duplicateReservation.courseCode} by ${duplicateReservation.instructorName}.`,
    };
  }

  // 2. Check recurring weekly timetable conflicts for that weekday
  const weekday = getDayOfWeekFromDate(candidate.date);
  if (weekday) {
    const timetableConflict = timetable.find(
      (slot) =>
        slot.labId === candidate.labId &&
        slot.day === weekday &&
        timesOverlap(candidate.startTime, candidate.endTime, slot.startTime, slot.endTime)
    );

    if (timetableConflict) {
      return {
        valid: false,
        error: `Timetable conflict: ${lab.code} has a scheduled weekly class on ${weekday} (${timetableConflict.startTime}–${timetableConflict.endTime}) — ${timetableConflict.courseCode} (${timetableConflict.section}).`,
      };
    }
  }

  return { valid: true };
}

/**
 * Validates new user creation to prevent duplicate university IDs or emails.
 * Future Spring Boot endpoint: POST /api/users
 */
export function validateNewUser(
  candidate: { universityId: string; email: string },
  existingUsers: User[]
): ReservationValidationResult {
  const normalizedId = candidate.universityId.trim().toLowerCase();
  const normalizedEmail = candidate.email.trim().toLowerCase();

  if (existingUsers.some((u) => u.universityId.toLowerCase() === normalizedId)) {
    return {
      valid: false,
      error: `University ID "${candidate.universityId}" is already registered.`,
    };
  }

  if (existingUsers.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return {
      valid: false,
      error: `Email "${candidate.email}" is already in use.`,
    };
  }

  return { valid: true };
}

/**
 * Computes weekly utilization and attendance analytics from current state.
 * Future Spring Boot endpoint: GET /api/reports/weekly
 */
export interface LabWeeklyMetric {
  labId: string;
  labCode: string;
  labName: string;
  scheduledHours: number;
  reservedHours: number;
  totalBookedHours: number;
  weeklyCapacityHours: number;
  utilizationPercent: number;
  attendanceRate: number;
  equipmentIssues: number;
}

export function computeWeeklyReport(
  labs: Laboratory[],
  timetable: TimetableSlot[],
  reservations: Reservation[],
  attendance: AttendanceRecord[],
  equipment: EquipmentItem[]
): LabWeeklyMetric[] {
  const weeklyCapacityHours = 40; // 8 hours/day * 5 academic days

  return labs.map((lab) => {
    const labSlots = timetable.filter((slot) => slot.labId === lab.id);
    const scheduledHours = labSlots.reduce(
      (sum, s) => sum + (toMinutes(s.endTime) - toMinutes(s.startTime)) / 60,
      0
    );

    const labRes = reservations.filter(
      (r) => r.labId === lab.id && r.status !== 'Cancelled'
    );
    const reservedHours = labRes.reduce(
      (sum, r) => sum + (toMinutes(r.endTime) - toMinutes(r.startTime)) / 60,
      0
    );

    const totalBookedHours = Number((scheduledHours + reservedHours).toFixed(1));
    const utilizationPercent = Math.min(
      100,
      Math.round((totalBookedHours / weeklyCapacityHours) * 100)
    );

    const labAttendance = attendance.filter((a) => a.labId === lab.id);
    const presentOrLate = labAttendance.filter(
      (a) => a.status === 'Present' || a.status === 'Late'
    ).length;
    const attendanceRate =
      labAttendance.length > 0
        ? Math.round((presentOrLate / labAttendance.length) * 100)
        : 92; // Baseline semester attendance when no session logged yet

    const equipmentIssues = equipment
      .filter(
        (eq) =>
          eq.labId === lab.id &&
          (eq.condition === 'Needs Repair' || eq.condition === 'Under Maintenance')
      )
      .reduce((sum, eq) => sum + eq.quantity, 0);

    return {
      labId: lab.id,
      labCode: lab.code,
      labName: lab.name,
      scheduledHours: Number(scheduledHours.toFixed(1)),
      reservedHours: Number(reservedHours.toFixed(1)),
      totalBookedHours,
      weeklyCapacityHours,
      utilizationPercent,
      attendanceRate,
      equipmentIssues,
    };
  });
}
