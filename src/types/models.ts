/**
 * Domain models for LabSync.
 * Designed to map 1-to-1 to future Java Spring Boot JPA Entities & MySQL tables.
 */

export type UserRole = 'Student' | 'Teacher' | 'Admin' | 'Lab Attendant';

export type AccountStatus = 'Active' | 'Inactive';

export type LabOperationalStatus = 'Available' | 'Occupied' | 'Maintenance';

export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';

export type ReservationStatus = 'Confirmed' | 'Pending' | 'Cancelled';

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export type EquipmentCategory = 'Computers' | 'Chairs' | 'Multimedia';

export type EquipmentCondition = 'Operational' | 'Needs Repair' | 'Under Maintenance' | 'Retired';

export type PageRoute =
  | 'dashboard'
  | 'timetable'
  | 'reservations'
  | 'attendance'
  | 'equipment'
  | 'reports'
  | 'users';

export interface User {
  id: string;
  universityId: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  status: AccountStatus;
  joinedDate: string;
}

export interface Laboratory {
  id: string;
  code: string;
  name: string;
  building: string;
  capacity: number;
  status: LabOperationalStatus;
  currentCourse: string | null;
  currentInstructor: string | null;
  attendantId: string;
  attendantName: string;
  hardwareFocus: string;
}

export interface TimetableSlot {
  id: string;
  labId: string;
  day: DayOfWeek;
  startTime: string; // "08:30"
  endTime: string;   // "10:00"
  courseCode: string;
  courseTitle: string;
  instructorName: string;
  section: string;
  enrolledCount: number;
}

export interface Reservation {
  id: string;
  labId: string;
  date: string;      // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  courseCode: string;
  courseTitle: string;
  instructorName: string;
  requestedBy: string;
  requestedRole: UserRole;
  expectedStudents: number;
  purpose: string;
  status: ReservationStatus;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  sessionKey: string; // e.g., "LAB-A101|2026-12-01|CS-221"
  labId: string;
  date: string;
  courseCode: string;
  studentId: string;
  studentName: string;
  workstation: string;
  status: AttendanceStatus;
  checkInTime: string;
}

export interface EquipmentItem {
  id: string;
  assetTag: string;
  name: string;
  category: EquipmentCategory;
  labId: string;
  quantity: number;
  locationCode: string;
  condition: EquipmentCondition;
  lastInspected: string;
  notes: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
}
