import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_ACTIVITY,
  INITIAL_ATTENDANCE,
  INITIAL_EQUIPMENT,
  INITIAL_LABS,
  INITIAL_RESERVATIONS,
  INITIAL_TIMETABLE,
  INITIAL_USERS,
} from '../data/mockData';
import {
  ReservationValidationResult,
  validateNewUser,
  validateReservationRequest,
} from '../services/labSyncService';
import {
  AccountStatus,
  ActivityLog,
  AttendanceRecord,
  AttendanceStatus,
  EquipmentCategory,
  EquipmentCondition,
  EquipmentItem,
  LabOperationalStatus,
  Laboratory,
  PageRoute,
  Reservation,
  ReservationStatus,
  TimetableSlot,
  User,
  UserRole,
} from '../types/models';

export interface ReservationDraft {
  labId?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
}

interface LabSyncContextValue {
  currentUser: User | null;
  activePage: PageRoute;
  setActivePage: (page: PageRoute) => void;
  reservationDraft: ReservationDraft | null;
  setReservationDraft: (draft: ReservationDraft | null) => void;
  loginAsRole: (role: UserRole, customEmail?: string) => void;
  logout: () => void;
  users: User[];
  labs: Laboratory[];
  timetable: TimetableSlot[];
  reservations: Reservation[];
  attendance: AttendanceRecord[];
  equipment: EquipmentItem[];
  activities: ActivityLog[];
  updateLabStatus: (labId: string, status: LabOperationalStatus) => void;
  createReservation: (input: {
    labId: string;
    date: string;
    startTime: string;
    endTime: string;
    courseCode: string;
    courseTitle: string;
    instructorName: string;
    expectedStudents: number;
    purpose: string;
  }) => ReservationValidationResult;
  updateReservationStatus: (reservationId: string, status: ReservationStatus) => void;
  deleteReservation: (reservationId: string) => void;
  updateAttendanceStatus: (recordId: string, status: AttendanceStatus) => void;
  markSessionAllPresent: (sessionKey: string) => void;
  addStudentToSession: (input: {
    sessionKey: string;
    labId: string;
    date: string;
    courseCode: string;
    studentId: string;
    studentName: string;
    workstation: string;
  }) => void;
  addEquipmentItem: (input: {
    assetTag: string;
    name: string;
    category: EquipmentCategory;
    labId: string;
    quantity: number;
    locationCode: string;
    condition: EquipmentCondition;
    notes: string;
  }) => void;
  updateEquipmentCondition: (itemId: string, condition: EquipmentCondition) => void;
  deleteEquipmentItem: (itemId: string) => void;
  addUser: (input: {
    universityId: string;
    name: string;
    email: string;
    role: UserRole;
    department: string;
  }) => ReservationValidationResult;
  updateUserRole: (userId: string, role: UserRole) => void;
  toggleUserStatus: (userId: string, status: AccountStatus) => void;
  deleteUser: (userId: string) => void;
  resetDemoData: () => void;
}

const STORAGE_KEY = 'labsync_prototype_state_v1';

interface PersistedState {
  currentUser: User | null;
  users: User[];
  labs: Laboratory[];
  timetable: TimetableSlot[];
  reservations: Reservation[];
  attendance: AttendanceRecord[];
  equipment: EquipmentItem[];
  activities: ActivityLog[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.users && parsed.labs && parsed.reservations) {
        return {
          currentUser: parsed.currentUser ?? null,
          users: parsed.users,
          labs: parsed.labs,
          timetable: parsed.timetable ?? INITIAL_TIMETABLE,
          reservations: parsed.reservations,
          attendance: parsed.attendance ?? INITIAL_ATTENDANCE,
          equipment: parsed.equipment ?? INITIAL_EQUIPMENT,
          activities: parsed.activities ?? INITIAL_ACTIVITY,
        };
      }
    }
  } catch {
    // Fallback to initial seed data if storage is unavailable
  }

  return {
    currentUser: null,
    users: INITIAL_USERS,
    labs: INITIAL_LABS,
    timetable: INITIAL_TIMETABLE,
    reservations: INITIAL_RESERVATIONS,
    attendance: INITIAL_ATTENDANCE,
    equipment: INITIAL_EQUIPMENT,
    activities: INITIAL_ACTIVITY,
  };
}

const LabSyncContext = createContext<LabSyncContextValue | undefined>(undefined);

export function LabSyncProvider({ children }: { children: React.ReactNode }) {
  const [initial] = useState<PersistedState>(() => loadInitialState());

  const [currentUser, setCurrentUser] = useState<User | null>(initial.currentUser);
  const [activePage, setActivePage] = useState<PageRoute>('dashboard');
  const [reservationDraft, setReservationDraft] = useState<ReservationDraft | null>(null);

  const [users, setUsers] = useState<User[]>(initial.users);
  const [labs, setLabs] = useState<Laboratory[]>(initial.labs);
  const [timetable, setTimetable] = useState<TimetableSlot[]>(initial.timetable);
  const [reservations, setReservations] = useState<Reservation[]>(initial.reservations);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(initial.attendance);
  const [equipment, setEquipment] = useState<EquipmentItem[]>(initial.equipment);
  const [activities, setActivities] = useState<ActivityLog[]>(initial.activities);

  useEffect(() => {
    try {
      const state: PersistedState = {
        currentUser,
        users,
        labs,
        timetable,
        reservations,
        attendance,
        equipment,
        activities,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in prototype mode
    }
  }, [currentUser, users, labs, timetable, reservations, attendance, equipment, activities]);

  const appendActivity = (actor: string, action: string, target: string) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    setActivities((prev) => [
      {
        id: `ACT-${Date.now()}`,
        timestamp: `${hh}:${mm}`,
        actor,
        action,
        target,
      },
      ...prev.slice(0, 11),
    ]);
  };

  const loginAsRole = (role: UserRole, customEmail?: string) => {
    const normalizedEmail = customEmail?.trim().toLowerCase();
    const matched =
      (normalizedEmail
        ? users.find(
            (u) => u.email.toLowerCase() === normalizedEmail && u.role === role
          )
        : undefined) ||
      users.find((u) => u.role === role && u.status === 'Active') ||
      users.find((u) => u.role === role);

    if (matched) {
      setCurrentUser(matched);
      setActivePage('dashboard');
      return;
    }

    const fallbackUser: User = {
      id: `USR-${Date.now()}`,
      universityId: `${role.slice(0, 3).toUpperCase()}-9001`,
      name: `${role} Demo User`,
      email: customEmail || `${role.toLowerCase().replace(/\s+/g, '.')}@university.edu`,
      role,
      department: 'Computer Science',
      status: 'Active',
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    setCurrentUser(fallbackUser);
    setActivePage('dashboard');
  };

  const logout = () => {
    setCurrentUser(null);
    setActivePage('dashboard');
  };

  const updateLabStatus = (labId: string, status: LabOperationalStatus) => {
    setLabs((prev) =>
      prev.map((lab) =>
        lab.id === labId
          ? {
              ...lab,
              status,
              currentCourse: status === 'Available' ? null : lab.currentCourse,
              currentInstructor: status === 'Available' ? null : lab.currentInstructor,
            }
          : lab
      )
    );
    const lab = labs.find((l) => l.id === labId);
    if (lab) {
      appendActivity(currentUser?.name || 'System', `Set status to ${status}`, `Lab ${lab.code}`);
    }
  };

  const createReservation: LabSyncContextValue['createReservation'] = (input) => {
    const check = validateReservationRequest(
      {
        labId: input.labId,
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        expectedStudents: input.expectedStudents,
      },
      labs,
      reservations,
      timetable
    );

    if (!check.valid) {
      return check;
    }

    const now = new Date();
    const timestamp = `${now.toISOString().slice(0, 10)} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const initialStatus: ReservationStatus =
      currentUser?.role === 'Student' ? 'Pending' : 'Confirmed';

    const newReservation: Reservation = {
      id: `RES-${Math.floor(500 + Math.random() * 499)}`,
      labId: input.labId,
      date: input.date,
      startTime: input.startTime,
      endTime: input.endTime,
      courseCode: input.courseCode.trim().toUpperCase(),
      courseTitle: input.courseTitle.trim(),
      instructorName: input.instructorName.trim(),
      requestedBy: currentUser?.name || input.instructorName.trim(),
      requestedRole: currentUser?.role || 'Teacher',
      expectedStudents: input.expectedStudents,
      purpose: input.purpose.trim(),
      status: initialStatus,
      createdAt: timestamp,
    };

    setReservations((prev) => [newReservation, ...prev]);
    const lab = labs.find((l) => l.id === input.labId);
    appendActivity(
      currentUser?.name || input.instructorName,
      `Reserved ${newReservation.courseCode} (${input.date} ${input.startTime})`,
      lab ? `Lab ${lab.code}` : input.labId
    );
    return { valid: true };
  };

  const updateReservationStatus = (reservationId: string, status: ReservationStatus) => {
    setReservations((prev) =>
      prev.map((res) => (res.id === reservationId ? { ...res, status } : res))
    );
    const target = reservations.find((r) => r.id === reservationId);
    if (target) {
      appendActivity(
        currentUser?.name || 'Admin',
        `Marked reservation ${target.id} as ${status}`,
        target.courseCode
      );
    }
  };

  const deleteReservation = (reservationId: string) => {
    setReservations((prev) => prev.filter((res) => res.id !== reservationId));
  };

  const updateAttendanceStatus = (recordId: string, status: AttendanceStatus) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setAttendance((prev) =>
      prev.map((rec) =>
        rec.id === recordId
          ? {
              ...rec,
              status,
              checkInTime: status === 'Present' || status === 'Late' ? timeStr : '—',
            }
          : rec
      )
    );
  };

  const markSessionAllPresent = (sessionKey: string) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setAttendance((prev) =>
      prev.map((rec) =>
        rec.sessionKey === sessionKey
          ? { ...rec, status: 'Present', checkInTime: timeStr }
          : rec
      )
    );
    appendActivity(currentUser?.name || 'Instructor', 'Marked all students Present', sessionKey);
  };

  const addStudentToSession: LabSyncContextValue['addStudentToSession'] = (input) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const newRecord: AttendanceRecord = {
      id: `ATT-${Date.now()}`,
      sessionKey: input.sessionKey,
      labId: input.labId,
      date: input.date,
      courseCode: input.courseCode,
      studentId: input.studentId.trim().toUpperCase(),
      studentName: input.studentName.trim(),
      workstation: input.workstation.trim().toUpperCase(),
      status: 'Present',
      checkInTime: timeStr,
    };
    setAttendance((prev) => [...prev, newRecord]);
  };

  const addEquipmentItem: LabSyncContextValue['addEquipmentItem'] = (input) => {
    const newItem: EquipmentItem = {
      id: `EQ-${Date.now()}`,
      assetTag: input.assetTag.trim().toUpperCase(),
      name: input.name.trim(),
      category: input.category,
      labId: input.labId,
      quantity: input.quantity,
      locationCode: input.locationCode.trim(),
      condition: input.condition,
      lastInspected: new Date().toISOString().slice(0, 10),
      notes: input.notes.trim(),
    };
    setEquipment((prev) => [newItem, ...prev]);
    const lab = labs.find((l) => l.id === input.labId);
    appendActivity(
      currentUser?.name || 'Lab Attendant',
      `Added ${input.quantity}x ${input.name}`,
      lab ? `Lab ${lab.code}` : input.labId
    );
  };

  const updateEquipmentCondition = (itemId: string, condition: EquipmentCondition) => {
    const today = new Date().toISOString().slice(0, 10);
    setEquipment((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, condition, lastInspected: today } : item
      )
    );
    const target = equipment.find((e) => e.id === itemId);
    if (target) {
      appendActivity(
        currentUser?.name || 'Lab Attendant',
        `Updated ${target.assetTag} to ${condition}`,
        target.labId
      );
    }
  };

  const deleteEquipmentItem = (itemId: string) => {
    setEquipment((prev) => prev.filter((item) => item.id !== itemId));
  };

  const addUser: LabSyncContextValue['addUser'] = (input) => {
    const check = validateNewUser(
      { universityId: input.universityId, email: input.email },
      users
    );
    if (!check.valid) return check;

    const newUser: User = {
      id: `USR-${Date.now()}`,
      universityId: input.universityId.trim().toUpperCase(),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      role: input.role,
      department: input.department.trim(),
      status: 'Active',
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    setUsers((prev) => [newUser, ...prev]);
    appendActivity(
      currentUser?.name || 'Admin',
      `Created ${newUser.role} account for ${newUser.name}`,
      newUser.universityId
    );
    return { valid: true };
  };

  const updateUserRole = (userId: string, role: UserRole) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
  };

  const toggleUserStatus = (userId: string, status: AccountStatus) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status } : u)));
  };

  const deleteUser = (userId: string) => {
    setUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  const resetDemoData = () => {
    setUsers(INITIAL_USERS);
    setLabs(INITIAL_LABS);
    setTimetable(INITIAL_TIMETABLE);
    setReservations(INITIAL_RESERVATIONS);
    setAttendance(INITIAL_ATTENDANCE);
    setEquipment(INITIAL_EQUIPMENT);
    setActivities(INITIAL_ACTIVITY);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <LabSyncContext.Provider
      value={{
        currentUser,
        activePage,
        setActivePage,
        reservationDraft,
        setReservationDraft,
        loginAsRole,
        logout,
        users,
        labs,
        timetable,
        reservations,
        attendance,
        equipment,
        activities,
        updateLabStatus,
        createReservation,
        updateReservationStatus,
        deleteReservation,
        updateAttendanceStatus,
        markSessionAllPresent,
        addStudentToSession,
        addEquipmentItem,
        updateEquipmentCondition,
        deleteEquipmentItem,
        addUser,
        updateUserRole,
        toggleUserStatus,
        deleteUser,
        resetDemoData,
      }}
    >
      {children}
    </LabSyncContext.Provider>
  );
}

export function useLabSync(): LabSyncContextValue {
  const ctx = useContext(LabSyncContext);
  if (!ctx) {
    throw new Error('useLabSync must be used inside LabSyncProvider');
  }
  return ctx;
}
