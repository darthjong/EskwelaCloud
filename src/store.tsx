import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppNotification,
  Assessment,
  Assignment,
  AttendanceRecord,
  AttendanceStatus,
  AuditLogEntry,
  BookLoan,
  EmailDispatchLog,
  FeeInvoice,
  GradeEntry,
  LessonPlan,
  LibraryBook,
  NavSection,
  NotificationCategory,
  NotificationSeverity,
  PaymentMethod,
  PermissionAction,
  PermissionResource,
  SchoolState,
  Student,
  Term,
  ToastItem,
  UserRole,
} from './types';
import { createInitialState, TODAY } from './seedData';
import { canAccessStudent, hasPermission, ROLE_PROFILES, ROLE_SHORT_LABELS } from './rbac';

const STORAGE_KEY = 'eskwelacloud_sms_state_v1';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function formatNowTimestamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function computeLetterGrade(percent: number | null): string {
  if (percent === null || Number.isNaN(percent)) return '—';
  if (percent >= 93) return 'A';
  if (percent >= 90) return 'A-';
  if (percent >= 87) return 'B+';
  if (percent >= 83) return 'B';
  if (percent >= 80) return 'B-';
  if (percent >= 77) return 'C+';
  if (percent >= 73) return 'C';
  if (percent >= 70) return 'C-';
  if (percent >= 67) return 'D+';
  if (percent >= 60) return 'D';
  return 'F';
}

export function computeGradePoints(percent: number | null): number {
  if (percent === null || Number.isNaN(percent)) return 0;
  if (percent >= 93) return 4.0;
  if (percent >= 90) return 3.7;
  if (percent >= 87) return 3.3;
  if (percent >= 83) return 3.0;
  if (percent >= 80) return 2.7;
  if (percent >= 77) return 2.3;
  if (percent >= 73) return 2.0;
  if (percent >= 70) return 1.7;
  if (percent >= 67) return 1.3;
  if (percent >= 60) return 1.0;
  return 0.0;
}

export function computeDaysBetween(fromDate: string, toDate: string): number {
  const a = new Date(`${fromDate}T00:00:00`).getTime();
  const b = new Date(`${toDate}T00:00:00`).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function computeCourseAverage(
  studentId: string,
  courseId: string,
  term: Term,
  assessments: Assessment[],
  grades: GradeEntry[]
): number | null {
  const courseAssessments = assessments.filter((a) => a.courseId === courseId && a.term === term);
  if (courseAssessments.length === 0) return null;

  let weightedSum = 0;
  let totalWeight = 0;
  for (const asm of courseAssessments) {
    const entry = grades.find((g) => g.studentId === studentId && g.assessmentId === asm.id);
    if (!entry) continue;
    const pct = (entry.score / asm.maxPoints) * 100;
    weightedSum += pct * asm.weight;
    totalWeight += asm.weight;
  }
  if (totalWeight === 0) return null;
  return weightedSum / totalWeight;
}

export function computeStudentGPA(
  student: Student,
  term: Term,
  courses: SchoolState['courses'],
  assessments: Assessment[],
  grades: GradeEntry[]
): { gpa: number; credits: number; avgPercent: number } {
  const studentCourses = courses.filter((c) => c.section === student.section);
  let totalPts = 0;
  let totalCredits = 0;
  let pctSum = 0;
  let pctCount = 0;
  for (const course of studentCourses) {
    const avg = computeCourseAverage(student.id, course.id, term, assessments, grades);
    if (avg !== null) {
      totalPts += computeGradePoints(avg) * course.credits;
      totalCredits += course.credits;
      pctSum += avg;
      pctCount += 1;
    }
  }
  return {
    gpa: totalCredits > 0 ? totalPts / totalCredits : 0,
    credits: totalCredits,
    avgPercent: pctCount > 0 ? pctSum / pctCount : 0,
  };
}

interface SchoolContextValue {
  state: SchoolState;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  setActiveRole: (role: UserRole) => void;
  can: (resource: PermissionResource, action?: PermissionAction) => boolean;
  resetDemoData: () => void;
  // Registrar
  addStudent: (student: Omit<Student, 'id' | 'studentNumber' | 'enrolledDate'>) => void;
  updateStudent: (id: string, patch: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  // Attendance
  markAttendance: (studentId: string, date: string, status: AttendanceStatus, note?: string) => void;
  markSectionAllPresent: (section: Student['section'], date: string) => void;
  // Grades
  addAssessment: (assessment: Omit<Assessment, 'id'>) => void;
  setGradeScore: (studentId: string, assessmentId: string, score: number) => void;
  // Report cards
  saveReportRemark: (studentId: string, term: Term, remark: string) => void;
  // Fees
  createInvoice: (invoice: Omit<FeeInvoice, 'id' | 'invoiceNumber' | 'paidAmount' | 'status' | 'payments'>) => void;
  processPayment: (invoiceId: string, amount: number, method: PaymentMethod) => string | null;
  sendFeeReminder: (invoiceId: string) => void;
  // Library
  addBook: (book: Omit<LibraryBook, 'id' | 'availableCopies'>) => void;
  deleteBook: (bookId: string) => void;
  issueLoan: (bookId: string, studentId: string, dueDate: string) => void;
  returnLoan: (loanId: string) => void;
  renewLoan: (loanId: string) => void;
  sendLibraryReminder: (loanId: string) => void;
  // Teacher Portal
  saveLessonPlan: (plan: Omit<LessonPlan, 'id'> & { id?: string }) => void;
  deleteLessonPlan: (planId: string) => void;
  addAssignment: (assignment: Omit<Assignment, 'id' | 'submittedStudentIds' | 'totalStudents' | 'status'>) => void;
  syncAssignmentToGradebook: (assignmentId: string) => void;
  toggleStudentSubmission: (assignmentId: string, studentId: string) => void;
  deleteAssignment: (assignmentId: string) => void;
  // Messaging
  createThread: (studentId: string, subject: string, body: string, teacherName: string) => void;
  sendMessage: (threadId: string, body: string) => void;
  markThreadRead: (threadId: string) => void;
  // Notifications
  visibleNotifications: AppNotification[];
  unreadNotificationCount: number;
  unreadMessageCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  togglePreference: (category: NotificationCategory, channel: 'inApp' | 'email') => void;
  sendTestBroadcastAlert: (category: NotificationCategory, message: string, targetStudentId?: string) => void;
  // RBAC
  toggleRolePermission: (resource: PermissionResource, role: UserRole, action: PermissionAction) => void;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

function loadInitialState(): SchoolState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SchoolState;
      if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.permissions)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean seed state if localStorage is unavailable or corrupt
  }
  return createInitialState();
}

export function SchoolProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SchoolState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted browsing contexts
    }
  }, [state]);

  const pushToast = useCallback((title: string, subtitle: string, severity: NotificationSeverity = 'info') => {
    const id = uid('tst');
    setToasts((prev) => [{ id, title, subtitle, severity }, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const makeAudit = useCallback(
    (role: UserRole, action: string, target: string, detail: string): AuditLogEntry => ({
      id: uid('aud'),
      timestamp: formatNowTimestamp(),
      actorName: ROLE_PROFILES[role].displayName,
      actorRole: role,
      action,
      target,
      detail,
    }),
    []
  );

  const buildAlertArtifacts = useCallback(
    (
      prev: SchoolState,
      opts: {
        category: NotificationCategory;
        severity: NotificationSeverity;
        title: string;
        message: string;
        targetRoles: UserRole[];
        targetStudentIds?: string[];
        actionSection?: NavSection;
        emailTo: string[];
        emailSubject: string;
        emailBody: string;
        studentName?: string;
      }
    ): { notifications: AppNotification[]; emailLogs: EmailDispatchLog[]; emailSent: boolean } => {
      const pref = prev.preferences[opts.category];
      const ntfId = uid('ntf');
      const now = formatNowTimestamp();

      const notifications = pref.inApp
        ? [
            {
              id: ntfId,
              category: opts.category,
              severity: opts.severity,
              title: opts.title,
              message: opts.message,
              timestamp: now,
              targetRoles: opts.targetRoles,
              targetStudentIds: opts.targetStudentIds,
              readByRoles: [],
              actionSection: opts.actionSection,
              emailDispatched: pref.email && opts.emailTo.length > 0,
              recipientEmail: opts.emailTo[0],
            },
            ...prev.notifications,
          ].slice(0, 80)
        : prev.notifications;

      const emailSent = pref.email && opts.emailTo.length > 0;
      const emailLogs = emailSent
        ? [
            {
              id: uid('em'),
              notificationId: ntfId,
              category: opts.category,
              to: opts.emailTo,
              subject: opts.emailSubject,
              bodyPreview: opts.emailBody,
              sentAt: now,
              status: 'Delivered' as const,
              triggeredBy: `${ROLE_PROFILES[prev.activeRole].displayName} (${ROLE_SHORT_LABELS[prev.activeRole]})`,
              studentName: opts.studentName,
            },
            ...prev.emailLogs,
          ].slice(0, 80)
        : prev.emailLogs;

      return { notifications, emailLogs, emailSent };
    },
    []
  );

  const can = useCallback(
    (resource: PermissionResource, action: PermissionAction = 'view') =>
      hasPermission(state.permissions, state.activeRole, resource, action),
    [state.permissions, state.activeRole]
  );

  const setActiveRole = useCallback(
    (role: UserRole) => {
      setState((prev) => ({
        ...prev,
        activeRole: role,
        auditLogs: [
          makeAudit(role, 'Portal Role Switched', ROLE_SHORT_LABELS[role], `Session switched to ${ROLE_PROFILES[role].displayName}.`),
          ...prev.auditLogs,
        ].slice(0, 100),
      }));
      pushToast(
        `Switched to ${ROLE_SHORT_LABELS[role]} Portal`,
        ROLE_PROFILES[role].scopeSummary,
        'info'
      );
    },
    [makeAudit, pushToast]
  );

  const resetDemoData = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState(createInitialState());
    pushToast('Workspace Reset', 'Restored initial EskwelaCloud sample records.', 'info');
  }, [pushToast]);

  // Registrar actions
  const addStudent = useCallback(
    (data: Omit<Student, 'id' | 'studentNumber' | 'enrolledDate'>) => {
      setState((prev) => {
        const nextNum = 101 + prev.students.length;
        const newStudent: Student = {
          ...data,
          id: uid('stu'),
          studentNumber: `ABA-2026-0${nextNum}`,
          enrolledDate: TODAY,
        };
        const artifacts = buildAlertArtifacts(prev, {
          category: 'system',
          severity: 'success',
          title: `New student enrolled: ${newStudent.firstName} ${newStudent.lastName}`,
          message: `Assigned to ${newStudent.gradeLevel} (${newStudent.section}) · Guardian: ${newStudent.guardianName}.`,
          targetRoles: ['admin', 'registrar', 'teacher'],
          actionSection: 'registrar',
          emailTo: [newStudent.guardianEmail],
          emailSubject: `Welcome to EskwelaCloud — ${newStudent.firstName} ${newStudent.lastName}`,
          emailBody: `Dear ${newStudent.guardianName}, enrollment for ${newStudent.firstName} ${newStudent.lastName} (${newStudent.studentNumber}) in ${newStudent.section} is confirmed.`,
          studentName: `${newStudent.firstName} ${newStudent.lastName}`,
        });
        return {
          ...prev,
          students: [newStudent, ...prev.students],
          notifications: artifacts.notifications,
          emailLogs: artifacts.emailLogs,
          auditLogs: [
            makeAudit(prev.activeRole, 'Student Enrolled', `${newStudent.firstName} ${newStudent.lastName}`, `ID ${newStudent.studentNumber} · ${newStudent.section}`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Student Enrolled', `${data.firstName} ${data.lastName} added to Registrar directory.`, 'success');
    },
    [buildAlertArtifacts, makeAudit, pushToast]
  );

  const updateStudent = useCallback(
    (id: string, patch: Partial<Student>) => {
      setState((prev) => {
        const target = prev.students.find((s) => s.id === id);
        if (!target) return prev;
        return {
          ...prev,
          students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s)),
          auditLogs: [
            makeAudit(prev.activeRole, 'Student Record Updated', `${target.firstName} ${target.lastName}`, `Updated enrollment profile fields.`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Record Saved', 'Student profile updated.', 'success');
    },
    [makeAudit, pushToast]
  );

  const deleteStudent = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.students.find((s) => s.id === id);
        if (!target) return prev;
        return {
          ...prev,
          students: prev.students.filter((s) => s.id !== id),
          auditLogs: [
            makeAudit(prev.activeRole, 'Student Removed', `${target.firstName} ${target.lastName}`, `Removed record ${target.studentNumber}.`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Student Removed', 'Record removed from active directory.', 'warning');
    },
    [makeAudit, pushToast]
  );

  // Attendance
  const markAttendance = useCallback(
    (studentId: string, date: string, status: AttendanceStatus, note?: string) => {
      let sentEmail = false;
      let studentName = '';
      setState((prev) => {
        const student = prev.students.find((s) => s.id === studentId);
        if (!student) return prev;
        studentName = `${student.firstName} ${student.lastName}`;
        const existing = prev.attendance.find((a) => a.studentId === studentId && a.date === date);
        const updatedRecord: AttendanceRecord = existing
          ? { ...existing, status, note: note ?? existing.note, recordedBy: ROLE_PROFILES[prev.activeRole].displayName }
          : {
              id: uid('att'),
              studentId,
              date,
              section: student.section,
              status,
              note,
              recordedBy: ROLE_PROFILES[prev.activeRole].displayName,
            };

        const attendance = existing
          ? prev.attendance.map((a) => (a.id === existing.id ? updatedRecord : a))
          : [updatedRecord, ...prev.attendance];

        let notifications = prev.notifications;
        let emailLogs = prev.emailLogs;

        if (status === 'Absent' || status === 'Late') {
          const isAbsent = status === 'Absent';
          const artifacts = buildAlertArtifacts(prev, {
            category: 'attendance',
            severity: isAbsent ? 'critical' : 'warning',
            title: isAbsent
              ? `Unexcused absence recorded: ${studentName}`
              : `Late arrival recorded: ${studentName}`,
            message: `${studentName} (${student.section}) marked ${status} on ${date}${note ? ` · ${note}` : ''}. Alert sent to ${student.guardianEmail}.`,
            targetRoles: ['admin', 'registrar', 'teacher', 'parent', 'student'],
            targetStudentIds: [student.id],
            actionSection: 'attendance',
            emailTo: [student.guardianEmail, student.email],
            emailSubject: `Attendance Alert: ${isAbsent ? 'Unexcused Absence' : 'Late Arrival'} — ${studentName} (${date})`,
            emailBody: `Dear ${student.guardianName}, ${studentName} (${student.section}) was recorded as ${status} on ${date}.${note ? ` Note: ${note}.` : ''} Please reply via the Parent Portal if you need to provide an excuse note.`,
            studentName,
          });
          notifications = artifacts.notifications;
          emailLogs = artifacts.emailLogs;
          sentEmail = artifacts.emailSent;
        }

        return {
          ...prev,
          attendance,
          notifications,
          emailLogs,
          auditLogs: [
            makeAudit(prev.activeRole, 'Attendance Marked', studentName, `${status} on ${date}${sentEmail ? ' · Email alert sent' : ''}`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });

      if (status === 'Absent' || status === 'Late') {
        pushToast(
          status === 'Absent' ? 'Unexcused Absence Alert Sent' : 'Late Arrival Alert Sent',
          `Notified guardian and student for ${studentName}${sentEmail ? ' (In-App + Email)' : ' (In-App)'}.`,
          status === 'Absent' ? 'critical' : 'warning'
        );
      }
    },
    [buildAlertArtifacts, makeAudit, pushToast]
  );

  const markSectionAllPresent = useCallback(
    (section: Student['section'], date: string) => {
      setState((prev) => {
        const sectionStudents = prev.students.filter((s) => s.section === section && s.status !== 'Transferred');
        const nextAttendance = [...prev.attendance];
        for (const s of sectionStudents) {
          const idx = nextAttendance.findIndex((a) => a.studentId === s.id && a.date === date);
          if (idx >= 0) {
            nextAttendance[idx] = {
              ...nextAttendance[idx],
              status: 'Present',
              recordedBy: ROLE_PROFILES[prev.activeRole].displayName,
            };
          } else {
            nextAttendance.unshift({
              id: uid('att'),
              studentId: s.id,
              date,
              section,
              status: 'Present',
              recordedBy: ROLE_PROFILES[prev.activeRole].displayName,
            });
          }
        }
        return {
          ...prev,
          attendance: nextAttendance,
          auditLogs: [
            makeAudit(prev.activeRole, 'Bulk Attendance', `Section ${section}`, `Marked ${sectionStudents.length} students Present for ${date}.`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Section Marked Present', `All active students in ${section} set to Present for ${date}.`, 'success');
    },
    [makeAudit, pushToast]
  );

  // Grades
  const addAssessment = useCallback(
    (assessment: Omit<Assessment, 'id'>) => {
      setState((prev) => {
        const created: Assessment = { ...assessment, id: uid('asm') };
        const course = prev.courses.find((c) => c.id === assessment.courseId);
        return {
          ...prev,
          assessments: [...prev.assessments, created],
          auditLogs: [
            makeAudit(prev.activeRole, 'Assessment Created', created.title, `${course?.code ?? ''} · ${created.term} · Max ${created.maxPoints} pts`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Assessment Added', `${assessment.title} is now available in the Gradebook.`, 'success');
    },
    [makeAudit, pushToast]
  );

  const setGradeScore = useCallback(
    (studentId: string, assessmentId: string, score: number) => {
      let toastTitle = '';
      let toastSub = '';
      setState((prev) => {
        const student = prev.students.find((s) => s.id === studentId);
        const asm = prev.assessments.find((a) => a.id === assessmentId);
        const course = asm ? prev.courses.find((c) => c.id === asm.courseId) : undefined;
        if (!student || !asm) return prev;

        const clamped = Math.max(0, Math.min(asm.maxPoints, Number(score) || 0));
        const existing = prev.grades.find((g) => g.studentId === studentId && g.assessmentId === assessmentId);
        const grades = existing
          ? prev.grades.map((g) => (g.id === existing.id ? { ...g, score: clamped, updatedAt: TODAY } : g))
          : [...prev.grades, { id: uid('g'), studentId, assessmentId, score: clamped, updatedAt: TODAY }];

        const pct = Math.round((clamped / asm.maxPoints) * 100);
        const studentName = `${student.firstName} ${student.lastName}`;
        const artifacts = buildAlertArtifacts(prev, {
          category: 'grades',
          severity: pct >= 70 ? 'success' : 'warning',
          title: `New grade posted: ${asm.title}`,
          message: `${studentName} earned ${clamped}/${asm.maxPoints} (${pct}%) in ${course?.name ?? 'Course'}.`,
          targetRoles: ['admin', 'teacher', 'parent', 'student'],
          targetStudentIds: [student.id],
          actionSection: 'gradebook',
          emailTo: [student.guardianEmail, student.email],
          emailSubject: `New Grade Posted: ${asm.title} — ${course?.code ?? ''}`,
          emailBody: `A new score has been posted for ${studentName} in ${course?.name ?? 'Course'}. Assessment: ${asm.title} · Score: ${clamped}/${asm.maxPoints} (${pct}% · ${computeLetterGrade(pct)}).`,
          studentName,
        });

        toastTitle = 'Grade Posted & Alert Sent';
        toastSub = `${studentName}: ${clamped}/${asm.maxPoints} on ${asm.title}`;

        return {
          ...prev,
          grades,
          notifications: artifacts.notifications,
          emailLogs: artifacts.emailLogs,
          auditLogs: [
            makeAudit(prev.activeRole, 'Grade Posted', `${studentName} · ${asm.title}`, `${clamped}/${asm.maxPoints} (${pct}%)`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      if (toastTitle) pushToast(toastTitle, toastSub, 'success');
    },
    [buildAlertArtifacts, makeAudit, pushToast]
  );

  const saveReportRemark = useCallback(
    (studentId: string, term: Term, remark: string) => {
      setState((prev) => {
        const student = prev.students.find((s) => s.id === studentId);
        const existing = prev.remarks.find((r) => r.studentId === studentId && r.term === term);
        const updated = {
          studentId,
          term,
          remark,
          updatedBy: ROLE_PROFILES[prev.activeRole].displayName,
          updatedAt: TODAY,
        };
        const remarks = existing
          ? prev.remarks.map((r) => (r.studentId === studentId && r.term === term ? updated : r))
          : [...prev.remarks, updated];
        return {
          ...prev,
          remarks,
          auditLogs: [
            makeAudit(prev.activeRole, 'Report Remark Saved', `${student?.firstName ?? ''} ${student?.lastName ?? ''} (${term})`, 'Updated advisor evaluation comment.'),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Report Card Remark Saved', 'Advisor remark updated for printing.', 'success');
    },
    [makeAudit, pushToast]
  );

  // Fees
  const createInvoice = useCallback(
    (invoice: Omit<FeeInvoice, 'id' | 'invoiceNumber' | 'paidAmount' | 'status' | 'payments'>) => {
      setState((prev) => {
        const student = prev.students.find((s) => s.id === invoice.studentId);
        const invNum = `INV-2026-${401 + prev.invoices.length}`;
        const created: FeeInvoice = {
          ...invoice,
          id: uid('inv'),
          invoiceNumber: invNum,
          paidAmount: 0,
          status: invoice.dueDate < TODAY ? 'Overdue' : 'Pending',
          payments: [],
        };
        const studentName = student ? `${student.firstName} ${student.lastName}` : 'Student';
        const artifacts = buildAlertArtifacts(prev, {
          category: 'fees',
          severity: 'warning',
          title: `New fee invoice issued: ${invNum}`,
          message: `${formatCurrency(invoice.amount)} due ${invoice.dueDate} for ${studentName} (${invoice.description}).`,
          targetRoles: ['admin', 'registrar', 'parent'],
          targetStudentIds: [invoice.studentId],
          actionSection: 'fees',
          emailTo: student ? [student.guardianEmail] : [],
          emailSubject: `Invoice Issued: ${invNum} — ${formatCurrency(invoice.amount)} Due ${invoice.dueDate}`,
          emailBody: `Dear ${student?.guardianName ?? 'Guardian'}, a new invoice (${invNum}) for ${invoice.description} totaling ${formatCurrency(invoice.amount)} has been posted for ${studentName}. Payment deadline: ${invoice.dueDate}.`,
          studentName,
        });
        return {
          ...prev,
          invoices: [created, ...prev.invoices],
          notifications: artifacts.notifications,
          emailLogs: artifacts.emailLogs,
          auditLogs: [
            makeAudit(prev.activeRole, 'Invoice Created', `${invNum} · ${studentName}`, `${formatCurrency(invoice.amount)} · Due ${invoice.dueDate}`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Invoice Issued & Guardian Notified', 'In-app alert and email dispatch queued.', 'info');
    },
    [buildAlertArtifacts, makeAudit, pushToast]
  );

  const processPayment = useCallback(
    (invoiceId: string, amount: number, method: PaymentMethod): string | null => {
      let generatedRef: string | null = null;
      setState((prev) => {
        const inv = prev.invoices.find((i) => i.id === invoiceId);
        if (!inv) return prev;
        const student = prev.students.find((s) => s.id === inv.studentId);
        const remaining = Math.max(0, inv.amount - inv.paidAmount);
        const payAmount = Math.min(remaining, Math.max(0.01, Number(amount)));
        const refPrefix = method === 'Card' ? 'VISA' : method === 'Bank Transfer' ? 'ACH' : method === 'Check' ? 'CHK' : 'CSH';
        generatedRef = `${refPrefix}-${Math.floor(10000 + Math.random() * 89999)}`;
        const newPaid = Math.min(inv.amount, inv.paidAmount + payAmount);
        const newStatus = newPaid >= inv.amount ? 'Paid' : 'Partial';
        const payment = {
          id: uid('pay'),
          date: TODAY,
          amount: payAmount,
          method,
          reference: generatedRef,
          receivedBy: ROLE_PROFILES[prev.activeRole].displayName,
        };
        const updatedInvoice: FeeInvoice = {
          ...inv,
          paidAmount: newPaid,
          status: newStatus,
          payments: [...inv.payments, payment],
        };
        const studentName = student ? `${student.firstName} ${student.lastName}` : 'Student';
        const artifacts = buildAlertArtifacts(prev, {
          category: 'fees',
          severity: 'success',
          title: `Payment receipt: ${formatCurrency(payAmount)} (${inv.invoiceNumber})`,
          message: `Processed via ${method} (Ref: ${generatedRef}) for ${studentName}. Remaining balance: ${formatCurrency(inv.amount - newPaid)}.`,
          targetRoles: ['admin', 'registrar', 'parent'],
          targetStudentIds: [inv.studentId],
          actionSection: 'fees',
          emailTo: student ? [student.guardianEmail] : [],
          emailSubject: `Payment Receipt ${generatedRef} — ${inv.invoiceNumber}`,
          emailBody: `Thank you. We received ${formatCurrency(payAmount)} via ${method} (Ref: ${generatedRef}) toward ${inv.description} for ${studentName}. Remaining balance: ${formatCurrency(inv.amount - newPaid)}.`,
          studentName,
        });
        return {
          ...prev,
          invoices: prev.invoices.map((i) => (i.id === invoiceId ? updatedInvoice : i)),
          notifications: artifacts.notifications,
          emailLogs: artifacts.emailLogs,
          auditLogs: [
            makeAudit(prev.activeRole, 'Payment Processed', `${inv.invoiceNumber} · ${studentName}`, `${formatCurrency(payAmount)} via ${method} (${generatedRef})`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      if (generatedRef) {
        pushToast('Payment Processed', `Receipt ${generatedRef} emailed to guardian.`, 'success');
      }
      return generatedRef;
    },
    [buildAlertArtifacts, makeAudit, pushToast]
  );

  const sendFeeReminder = useCallback(
    (invoiceId: string) => {
      setState((prev) => {
        const inv = prev.invoices.find((i) => i.id === invoiceId);
        if (!inv) return prev;
        const student = prev.students.find((s) => s.id === inv.studentId);
        const balance = inv.amount - inv.paidAmount;
        const studentName = student ? `${student.firstName} ${student.lastName}` : 'Student';
        const artifacts = buildAlertArtifacts(prev, {
          category: 'fees',
          severity: inv.status === 'Overdue' ? 'critical' : 'warning',
          title: `Payment deadline reminder: ${inv.invoiceNumber}`,
          message: `Balance of ${formatCurrency(balance)} due ${inv.dueDate} for ${studentName}. Reminder emailed to guardian.`,
          targetRoles: ['admin', 'registrar', 'parent'],
          targetStudentIds: [inv.studentId],
          actionSection: 'fees',
          emailTo: student ? [student.guardianEmail] : [],
          emailSubject: `${inv.status === 'Overdue' ? 'Overdue Notice' : 'Payment Reminder'}: ${inv.invoiceNumber} (${formatCurrency(balance)})`,
          emailBody: `Dear ${student?.guardianName ?? 'Guardian'}, this is a reminder that ${formatCurrency(balance)} remains due on ${inv.dueDate} for ${inv.description} (${studentName}). Please submit payment through the EskwelaCloud Parent Portal.`,
          studentName,
        });
        return {
          ...prev,
          notifications: artifacts.notifications,
          emailLogs: artifacts.emailLogs,
          auditLogs: [
            makeAudit(prev.activeRole, 'Fee Reminder Sent', inv.invoiceNumber, `Emailed ${student?.guardianEmail ?? ''}`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Fee Reminder Sent', 'In-app and email deadline notice delivered.', 'warning');
    },
    [buildAlertArtifacts, makeAudit, pushToast]
  );

  // Library
  const addBook = useCallback(
    (book: Omit<LibraryBook, 'id' | 'availableCopies'>) => {
      setState((prev) => ({
        ...prev,
        books: [{ ...book, id: uid('bk'), availableCopies: book.totalCopies }, ...prev.books],
        auditLogs: [
          makeAudit(prev.activeRole, 'Book Cataloged', book.title, `ISBN ${book.isbn} · ${book.totalCopies} copies`),
          ...prev.auditLogs,
        ].slice(0, 100),
      }));
      pushToast('Book Added to Catalog', `${book.title} is now available for checkout.`, 'success');
    },
    [makeAudit, pushToast]
  );

  const deleteBook = useCallback(
    (bookId: string) => {
      setState((prev) => {
        const target = prev.books.find((b) => b.id === bookId);
        return {
          ...prev,
          books: prev.books.filter((b) => b.id !== bookId),
          auditLogs: [
            makeAudit(prev.activeRole, 'Book Removed', target?.title ?? bookId, 'Removed from catalog inventory.'),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Book Removed', 'Title removed from library inventory.', 'warning');
    },
    [makeAudit, pushToast]
  );

  const issueLoan = useCallback(
    (bookId: string, studentId: string, dueDate: string) => {
      setState((prev) => {
        const book = prev.books.find((b) => b.id === bookId);
        const student = prev.students.find((s) => s.id === studentId);
        if (!book || !student || book.availableCopies <= 0) return prev;
        const loan: BookLoan = {
          id: uid('ln'),
          bookId,
          studentId,
          issuedDate: TODAY,
          dueDate,
          status: dueDate < TODAY ? 'Overdue' : 'Active',
          renewals: 0,
        };
        const studentName = `${student.firstName} ${student.lastName}`;
        const artifacts = buildAlertArtifacts(prev, {
          category: 'library',
          severity: 'info',
          title: `Book checked out: ${book.title}`,
          message: `Issued to ${studentName} · Return due ${dueDate}.`,
          targetRoles: ['admin', 'parent', 'student'],
          targetStudentIds: [student.id],
          actionSection: 'library',
          emailTo: [student.email, student.guardianEmail],
          emailSubject: `Library Checkout Confirmation: "${book.title}" due ${dueDate}`,
          emailBody: `Hello ${studentName}, "${book.title}" by ${book.author} has been checked out from the EskwelaCloud Library. Please return or renew by ${dueDate}.`,
          studentName,
        });
        return {
          ...prev,
          books: prev.books.map((b) => (b.id === bookId ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) } : b)),
          loans: [loan, ...prev.loans],
          notifications: artifacts.notifications,
          emailLogs: artifacts.emailLogs,
          auditLogs: [
            makeAudit(prev.activeRole, 'Book Issued', book.title, `Loaned to ${studentName} · Due ${dueDate}`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Loan Issued', 'Checkout confirmed and due-date email sent.', 'success');
    },
    [buildAlertArtifacts, makeAudit, pushToast]
  );

  const returnLoan = useCallback(
    (loanId: string) => {
      setState((prev) => {
        const loan = prev.loans.find((l) => l.id === loanId);
        if (!loan || loan.status === 'Returned') return prev;
        const book = prev.books.find((b) => b.id === loan.bookId);
        const student = prev.students.find((s) => s.id === loan.studentId);
        return {
          ...prev,
          books: prev.books.map((b) =>
            b.id === loan.bookId ? { ...b, availableCopies: Math.min(b.totalCopies, b.availableCopies + 1) } : b
          ),
          loans: prev.loans.map((l) => (l.id === loanId ? { ...l, status: 'Returned', returnedDate: TODAY } : l)),
          auditLogs: [
            makeAudit(prev.activeRole, 'Book Returned', book?.title ?? loan.bookId, `Returned by ${student?.firstName ?? ''} ${student?.lastName ?? ''}.`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Book Returned', 'Inventory count restored.', 'success');
    },
    [makeAudit, pushToast]
  );

  const renewLoan = useCallback(
    (loanId: string) => {
      setState((prev) => {
        const loan = prev.loans.find((l) => l.id === loanId);
        if (!loan || loan.status === 'Returned') return prev;
        const base = new Date(`${loan.dueDate}T00:00:00`);
        base.setDate(base.getDate() + 14);
        const newDue = base.toISOString().slice(0, 10);
        return {
          ...prev,
          loans: prev.loans.map((l) =>
            l.id === loanId ? { ...l, dueDate: newDue, status: 'Active', renewals: l.renewals + 1 } : l
          ),
          auditLogs: [
            makeAudit(prev.activeRole, 'Loan Renewed', loanId, `Extended due date to ${newDue}.`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Loan Renewed', 'Due date extended by 14 days.', 'info');
    },
    [makeAudit, pushToast]
  );

  const sendLibraryReminder = useCallback(
    (loanId: string) => {
      setState((prev) => {
        const loan = prev.loans.find((l) => l.id === loanId);
        if (!loan) return prev;
        const book = prev.books.find((b) => b.id === loan.bookId);
        const student = prev.students.find((s) => s.id === loan.studentId);
        const studentName = student ? `${student.firstName} ${student.lastName}` : 'Student';
        const days = computeDaysBetween(TODAY, loan.dueDate);
        const isOverdue = days < 0;
        const artifacts = buildAlertArtifacts(prev, {
          category: 'library',
          severity: isOverdue ? 'critical' : 'warning',
          title: isOverdue
            ? `Overdue book reminder: ${book?.title ?? 'Book'}`
            : `Upcoming library due date: ${book?.title ?? 'Book'}`,
          message: isOverdue
            ? `${studentName} is ${Math.abs(days)} days past due (${loan.dueDate}).`
            : `${studentName}'s copy is due on ${loan.dueDate} (${days} days left).`,
          targetRoles: ['admin', 'parent', 'student'],
          targetStudentIds: [loan.studentId],
          actionSection: 'library',
          emailTo: student ? [student.email, student.guardianEmail] : [],
          emailSubject: `Library ${isOverdue ? 'Overdue' : 'Due Date'} Notice: "${book?.title ?? 'Book'}"`,
          emailBody: `Dear ${studentName} & family, "${book?.title ?? 'Book'}" is ${isOverdue ? `${Math.abs(days)} days overdue (due ${loan.dueDate})` : `due on ${loan.dueDate}`}. Please return or renew at the EskwelaCloud Library desk.`,
          studentName,
        });
        return {
          ...prev,
          notifications: artifacts.notifications,
          emailLogs: artifacts.emailLogs,
        };
      });
      pushToast('Library Reminder Sent', 'In-app and email due-date alert dispatched.', 'warning');
    },
    [buildAlertArtifacts, pushToast]
  );

  // Teacher Portal
  const saveLessonPlan = useCallback(
    (plan: Omit<LessonPlan, 'id'> & { id?: string }) => {
      setState((prev) => {
        if (plan.id) {
          return {
            ...prev,
            lessonPlans: prev.lessonPlans.map((lp) => (lp.id === plan.id ? { ...plan, id: plan.id } : lp)),
          };
        }
        return {
          ...prev,
          lessonPlans: [{ ...plan, id: uid('lp') }, ...prev.lessonPlans],
          auditLogs: [
            makeAudit(prev.activeRole, 'Lesson Plan Created', plan.title, `${plan.unit} · ${plan.status}`),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
      pushToast('Lesson Plan Saved', plan.title, 'success');
    },
    [makeAudit, pushToast]
  );

  const deleteLessonPlan = useCallback(
    (planId: string) => {
      setState((prev) => ({
        ...prev,
        lessonPlans: prev.lessonPlans.filter((lp) => lp.id !== planId),
      }));
      pushToast('Lesson Plan Deleted', 'Removed from teaching schedule.', 'warning');
    },
    [pushToast]
  );

  const addAssignment = useCallback(
    (assignment: Omit<Assignment, 'id' | 'submittedStudentIds' | 'totalStudents' | 'status'>) => {
      setState((prev) => {
        const secStudents = prev.students.filter((s) => s.section === assignment.section);
        const created: Assignment = {
          ...assignment,
          id: uid('asg'),
          submittedStudentIds: [],
          totalStudents: secStudents.length,
          status: 'Open',
        };
        const course = prev.courses.find((c) => c.id === assignment.courseId);
        const artifacts = buildAlertArtifacts(prev, {
          category: 'grades',
          severity: 'info',
          title: `New assignment posted: ${assignment.title}`,
          message: `${course?.name ?? ''} (${assignment.section}) · Due ${assignment.dueDate} · ${assignment.maxPoints} pts.`,
          targetRoles: ['admin', 'teacher', 'parent', 'student'],
          targetStudentIds: secStudents.map((s) => s.id),
          actionSection: 'teacher',
          emailTo: secStudents.map((s) => s.email),
          emailSubject: `New Assignment: ${assignment.title} (Due ${assignment.dueDate})`,
          emailBody: `A new assignment has been posted for ${course?.name ?? 'your class'}: "${assignment.title}". Due date: ${assignment.dueDate}. Points: ${assignment.maxPoints}. Instructions: ${assignment.instructions}`,
        });
        return {
          ...prev,
          assignments: [created, ...prev.assignments],
          notifications: artifacts.notifications,
          emailLogs: artifacts.emailLogs,
        };
      });
      pushToast('Assignment Published', 'Students notified of new coursework.', 'success');
    },
    [buildAlertArtifacts, pushToast]
  );

  const syncAssignmentToGradebook = useCallback(
    (assignmentId: string) => {
      setState((prev) => {
        const asg = prev.assignments.find((a) => a.id === assignmentId);
        if (!asg || asg.syncedAssessmentId) return prev;
        const asmId = uid('asm');
        const newAsm: Assessment = {
          id: asmId,
          courseId: asg.courseId,
          term: asg.term,
          title: asg.title,
          category: 'Project',
          maxPoints: asg.maxPoints,
          weight: 25,
          date: asg.dueDate,
        };
        return {
          ...prev,
          assessments: [...prev.assessments, newAsm],
          assignments: prev.assignments.map((a) => (a.id === assignmentId ? { ...a, syncedAssessmentId: asmId } : a)),
        };
      });
      pushToast('Synced to Gradebook', 'Assignment column created in Gradebook.', 'success');
    },
    [pushToast]
  );

  const toggleStudentSubmission = useCallback(
    (assignmentId: string, studentId: string) => {
      setState((prev) => {
        const asg = prev.assignments.find((a) => a.id === assignmentId);
        if (!asg) return prev;
        const exists = asg.submittedStudentIds.includes(studentId);
        const nextIds = exists
          ? asg.submittedStudentIds.filter((id) => id !== studentId)
          : [...asg.submittedStudentIds, studentId];
        return {
          ...prev,
          assignments: prev.assignments.map((a) => (a.id === assignmentId ? { ...a, submittedStudentIds: nextIds } : a)),
        };
      });
      pushToast('Submission Updated', 'Assignment turn-in status saved.', 'success');
    },
    [pushToast]
  );

  const deleteAssignment = useCallback(
    (assignmentId: string) => {
      setState((prev) => ({
        ...prev,
        assignments: prev.assignments.filter((a) => a.id !== assignmentId),
      }));
      pushToast('Assignment Deleted', 'Removed from portal.', 'warning');
    },
    [pushToast]
  );

  // Messaging
  const createThread = useCallback(
    (studentId: string, subject: string, body: string, teacherName: string) => {
      setState((prev) => {
        const student = prev.students.find((s) => s.id === studentId);
        if (!student) return prev;
        const role = prev.activeRole;
        const senderName = ROLE_PROFILES[role].displayName;
        const now = formatNowTimestamp();
        const thread = {
          id: uid('thr'),
          studentId,
          subject,
          teacherName,
          parentName: student.guardianName,
          parentEmail: student.guardianEmail,
          unreadForTeacher: role === 'parent' || role === 'student',
          unreadForParent: role !== 'parent',
          unreadForStudent: role !== 'student',
          updatedAt: now,
          messages: [
            {
              id: uid('m'),
              senderRole: role,
              senderName,
              body,
              timestamp: now,
            },
          ],
        };
        const artifacts = buildAlertArtifacts(prev, {
          category: 'messages',
          severity: 'info',
          title: `New message: ${subject}`,
          message: `From ${senderName} regarding ${student.firstName} ${student.lastName}.`,
          targetRoles: role === 'parent' ? ['admin', 'teacher'] : ['parent', 'student'],
          targetStudentIds: [student.id],
          actionSection: 'messaging',
          emailTo: role === 'parent' ? ['d.mercer@eskwelacloud.edu'] : [student.guardianEmail],
          emailSubject: `Portal Message: ${subject}`,
          emailBody: `${senderName} sent a new message regarding ${student.firstName} ${student.lastName}: "${body}"`,
          studentName: `${student.firstName} ${student.lastName}`,
        });
        return {
          ...prev,
          threads: [thread, ...prev.threads],
          notifications: artifacts.notifications,
          emailLogs: artifacts.emailLogs,
        };
      });
      pushToast('Message Sent', 'Recipient alerted via portal and email.', 'success');
    },
    [buildAlertArtifacts, pushToast]
  );

  const sendMessage = useCallback(
    (threadId: string, body: string) => {
      setState((prev) => {
        const thread = prev.threads.find((t) => t.id === threadId);
        if (!thread) return prev;
        const role = prev.activeRole;
        const senderName = ROLE_PROFILES[role].displayName;
        const now = formatNowTimestamp();
        const student = prev.students.find((s) => s.id === thread.studentId);
        const updated = {
          ...thread,
          updatedAt: now,
          unreadForTeacher: role === 'parent' || role === 'student',
          unreadForParent: role !== 'parent',
          unreadForStudent: role !== 'student',
          messages: [
            ...thread.messages,
            { id: uid('m'), senderRole: role, senderName, body, timestamp: now },
          ],
        };
        const artifacts = buildAlertArtifacts(prev, {
          category: 'messages',
          severity: 'info',
          title: `Reply in "${thread.subject}"`,
          message: `${senderName}: ${body.slice(0, 90)}${body.length > 90 ? '…' : ''}`,
          targetRoles: role === 'parent' ? ['teacher', 'admin'] : ['parent', 'student'],
          targetStudentIds: [thread.studentId],
          actionSection: 'messaging',
          emailTo: role === 'parent' ? ['d.mercer@eskwelacloud.edu'] : [thread.parentEmail],
          emailSubject: `Re: ${thread.subject}`,
          emailBody: `${senderName} replied: "${body}"`,
          studentName: student ? `${student.firstName} ${student.lastName}` : undefined,
        });
        return {
          ...prev,
          threads: [updated, ...prev.threads.filter((t) => t.id !== threadId)],
          notifications: artifacts.notifications,
          emailLogs: artifacts.emailLogs,
        };
      });
      pushToast('Reply Delivered', 'In-app and email copy dispatched.', 'success');
    },
    [buildAlertArtifacts, pushToast]
  );

  const markThreadRead = useCallback((threadId: string) => {
    setState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) => {
        if (t.id !== threadId) return t;
        if (prev.activeRole === 'parent') return { ...t, unreadForParent: false };
        if (prev.activeRole === 'student') return { ...t, unreadForStudent: false };
        return { ...t, unreadForTeacher: false };
      }),
    }));
  }, []);

  // Notifications filtering scoped by RBAC & linked student IDs
  const visibleNotifications = useMemo(() => {
    const role = state.activeRole;
    return state.notifications.filter((n) => {
      if (role === 'admin') return true;
      if (!n.targetRoles.includes(role)) return false;
      if ((role === 'parent' || role === 'student') && n.targetStudentIds && n.targetStudentIds.length > 0) {
        return n.targetStudentIds.some((id) => canAccessStudent(id, role));
      }
      return true;
    });
  }, [state.notifications, state.activeRole]);

  const unreadNotificationCount = useMemo(
    () => visibleNotifications.filter((n) => !n.readByRoles.includes(state.activeRole)).length,
    [visibleNotifications, state.activeRole]
  );

  const unreadMessageCount = useMemo(() => {
    const role = state.activeRole;
    return state.threads.filter((t) => {
      if ((role === 'parent' || role === 'student') && !canAccessStudent(t.studentId, role)) return false;
      if (role === 'parent') return t.unreadForParent;
      if (role === 'student') return t.unreadForStudent;
      return t.unreadForTeacher;
    }).length;
  }, [state.threads, state.activeRole]);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id && !n.readByRoles.includes(prev.activeRole)
          ? { ...n, readByRoles: [...n.readByRoles, prev.activeRole] }
          : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        !n.readByRoles.includes(prev.activeRole) ? { ...n, readByRoles: [...n.readByRoles, prev.activeRole] } : n
      ),
    }));
    pushToast('Alerts Cleared', 'All visible notifications marked as read.', 'info');
  }, [pushToast]);

  const togglePreference = useCallback((category: NotificationCategory, channel: 'inApp' | 'email') => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        [category]: {
          ...prev.preferences[category],
          [channel]: !prev.preferences[category][channel],
        },
      },
    }));
  }, []);

  const sendTestBroadcastAlert = useCallback(
    (category: NotificationCategory, message: string, targetStudentId?: string) => {
      setState((prev) => {
        const student = targetStudentId ? prev.students.find((s) => s.id === targetStudentId) : prev.students[0];
        const studentName = student ? `${student.firstName} ${student.lastName}` : 'School Community';
        const titles: Record<NotificationCategory, string> = {
          attendance: `Attendance check alert: ${studentName}`,
          grades: `Grade posting update: ${studentName}`,
          library: `Library due-date notice: ${studentName}`,
          fees: `Fee deadline reminder: ${studentName}`,
          messages: `Portal message notice: ${studentName}`,
          system: `System policy announcement`,
        };
        const artifacts = buildAlertArtifacts(prev, {
          category,
          severity: category === 'attendance' || category === 'fees' ? 'warning' : 'info',
          title: titles[category],
          message,
          targetRoles: ['admin', 'registrar', 'teacher', 'parent', 'student'],
          targetStudentIds: student ? [student.id] : undefined,
          actionSection: 'notifications',
          emailTo: student ? [student.guardianEmail, student.email] : ['all@eskwelacloud.edu'],
          emailSubject: `[EskwelaCloud Alert] ${titles[category]}`,
          emailBody: message,
          studentName,
        });
        return {
          ...prev,
          notifications: artifacts.notifications,
          emailLogs: artifacts.emailLogs,
        };
      });
      pushToast('Instant Alert Dispatched', 'Delivered to in-app center and Email Dispatch Log.', 'success');
    },
    [buildAlertArtifacts, pushToast]
  );

  const toggleRolePermission = useCallback(
    (resource: PermissionResource, role: UserRole, action: PermissionAction) => {
      setState((prev) => {
        const nextPermissions = prev.permissions.map((entry) => {
          if (entry.resource !== resource) return entry;
          const current = entry.actions[role];
          const next = current.includes(action)
            ? current.filter((a) => a !== action)
            : [...current, action];
          // Ensure admin always keeps rbac manage to avoid locking themselves out
          if (resource === 'rbac' && role === 'admin' && (action === 'view' || action === 'manage')) {
            return entry;
          }
          return {
            ...entry,
            actions: { ...entry.actions, [role]: next },
          };
        });
        return {
          ...prev,
          permissions: nextPermissions,
          auditLogs: [
            makeAudit(
              prev.activeRole,
              'RBAC Permission Changed',
              `${ROLE_SHORT_LABELS[role]} · ${resource}`,
              `Toggled "${action}" permission.`
            ),
            ...prev.auditLogs,
          ].slice(0, 100),
        };
      });
    },
    [makeAudit]
  );

  const value: SchoolContextValue = {
    state,
    toasts,
    dismissToast,
    setActiveRole,
    can,
    resetDemoData,
    addStudent,
    updateStudent,
    deleteStudent,
    markAttendance,
    markSectionAllPresent,
    addAssessment,
    setGradeScore,
    saveReportRemark,
    createInvoice,
    processPayment,
    sendFeeReminder,
    addBook,
    deleteBook,
    issueLoan,
    returnLoan,
    renewLoan,
    sendLibraryReminder,
    saveLessonPlan,
    deleteLessonPlan,
    addAssignment,
    syncAssignmentToGradebook,
    toggleStudentSubmission,
    deleteAssignment,
    createThread,
    sendMessage,
    markThreadRead,
    visibleNotifications,
    unreadNotificationCount,
    unreadMessageCount,
    markNotificationRead,
    markAllNotificationsRead,
    togglePreference,
    sendTestBroadcastAlert,
    toggleRolePermission,
  };

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
}

export function useSchool(): SchoolContextValue {
  const ctx = useContext(SchoolContext);
  if (!ctx) throw new Error('useSchool must be used inside SchoolProvider');
  return ctx;
}
