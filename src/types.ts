export type UserRole = 'admin' | 'registrar' | 'teacher' | 'parent' | 'student';

export type NavSection =
  | 'overview'
  | 'family'
  | 'registrar'
  | 'attendance'
  | 'gradebook'
  | 'reports'
  | 'fees'
  | 'library'
  | 'teacher'
  | 'messaging'
  | 'notifications'
  | 'rbac';

export type PermissionResource =
  | 'overview'
  | 'registrar'
  | 'attendance'
  | 'gradebook'
  | 'reports'
  | 'fees'
  | 'library'
  | 'lesson_plans'
  | 'assignments'
  | 'messaging'
  | 'notifications'
  | 'rbac';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'process' | 'manage';

export interface RolePermissionEntry {
  resource: PermissionResource;
  label: string;
  description: string;
  actions: Record<UserRole, PermissionAction[]>;
}

export interface RoleProfile {
  role: UserRole;
  displayName: string;
  title: string;
  email: string;
  avatar?: string;
  initials: string;
  scopeSummary: string;
  linkedStudentIds?: string[];
  defaultSection: NavSection;
}

export type EnrollmentStatus = 'Active' | 'Probation' | 'Transferred' | 'Graduated';

export interface StudentDocs {
  birthCertificate: boolean;
  immunization: boolean;
  priorTranscript: boolean;
  emergencyForm: boolean;
}

export interface Student {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
  gradeLevel: 'Grade 9' | 'Grade 10' | 'Grade 11' | 'Grade 12';
  section: '9-A' | '10-A' | '10-B' | '11-A';
  dateOfBirth: string;
  email: string;
  status: EnrollmentStatus;
  enrolledDate: string;
  guardianName: string;
  guardianEmail: string;
  guardianPhone: string;
  address: string;
  advisor: string;
  docs: StudentDocs;
}

export type AttendanceStatus = 'Present' | 'Late' | 'Absent' | 'Excused';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  section: Student['section'];
  status: AttendanceStatus;
  note?: string;
  recordedBy: string;
}

export type Term = 'Term 1' | 'Term 2' | 'Term 3';

export interface Course {
  id: string;
  code: string;
  name: string;
  teacher: string;
  credits: number;
  section: Student['section'];
}

export interface Assessment {
  id: string;
  courseId: string;
  term: Term;
  title: string;
  category: 'Exam' | 'Quiz' | 'Essay' | 'Lab' | 'Project';
  maxPoints: number;
  weight: number; // relative weight within term
  date: string;
}

export interface GradeEntry {
  id: string;
  studentId: string;
  assessmentId: string;
  score: number;
  updatedAt: string;
}

export interface ReportRemark {
  studentId: string;
  term: Term;
  remark: string;
  updatedBy: string;
  updatedAt: string;
}

export type InvoiceStatus = 'Paid' | 'Partial' | 'Pending' | 'Overdue';
export type PaymentMethod = 'Card' | 'Bank Transfer' | 'Check' | 'Cash';

export interface PaymentRecord {
  id: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  receivedBy: string;
}

export interface FeeInvoice {
  id: string;
  invoiceNumber: string;
  studentId: string;
  category: 'Tuition' | 'Lab Fee' | 'Library Fine' | 'Athletics' | 'Field Trip';
  description: string;
  term: Term;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: InvoiceStatus;
  payments: PaymentRecord[];
}

export interface LibraryBook {
  id: string;
  isbn: string;
  title: string;
  author: string;
  category: 'Literature' | 'Science' | 'History' | 'Mathematics' | 'Reference' | 'Arts';
  shelfLocation: string;
  totalCopies: number;
  availableCopies: number;
  publishedYear: number;
}

export interface BookLoan {
  id: string;
  bookId: string;
  studentId: string;
  issuedDate: string;
  dueDate: string;
  returnedDate?: string;
  status: 'Active' | 'Overdue' | 'Returned';
  renewals: number;
}

export interface LessonPlan {
  id: string;
  courseId: string;
  title: string;
  unit: string;
  date: string;
  durationMinutes: number;
  objectives: string;
  materials: string;
  status: 'Draft' | 'Published' | 'Completed';
  teacher: string;
}

export interface Assignment {
  id: string;
  courseId: string;
  section: Student['section'];
  term: Term;
  title: string;
  instructions: string;
  dueDate: string;
  maxPoints: number;
  totalStudents: number;
  submittedStudentIds: string[];
  status: 'Open' | 'Graded' | 'Closed';
  syncedAssessmentId?: string;
}

export interface ChatMessage {
  id: string;
  senderRole: 'teacher' | 'parent' | 'student' | 'registrar' | 'admin';
  senderName: string;
  body: string;
  timestamp: string;
}

export interface MessageThread {
  id: string;
  studentId: string;
  subject: string;
  teacherName: string;
  parentName: string;
  parentEmail: string;
  unreadForTeacher: boolean;
  unreadForParent: boolean;
  unreadForStudent: boolean;
  messages: ChatMessage[];
  updatedAt: string;
}

export type NotificationCategory =
  | 'attendance'
  | 'grades'
  | 'library'
  | 'fees'
  | 'messages'
  | 'system';

export type NotificationSeverity = 'info' | 'warning' | 'critical' | 'success';

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  severity: NotificationSeverity;
  title: string;
  message: string;
  timestamp: string;
  targetRoles: UserRole[];
  targetStudentIds?: string[];
  readByRoles: UserRole[];
  actionSection?: NavSection;
  emailDispatched: boolean;
  recipientEmail?: string;
}

export interface EmailDispatchLog {
  id: string;
  notificationId: string;
  category: NotificationCategory;
  to: string[];
  subject: string;
  bodyPreview: string;
  sentAt: string;
  status: 'Delivered' | 'Queued';
  triggeredBy: string;
  studentName?: string;
}

export interface NotificationPreference {
  category: NotificationCategory;
  label: string;
  description: string;
  inApp: boolean;
  email: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  detail: string;
}

export interface ToastItem {
  id: string;
  title: string;
  subtitle: string;
  severity: NotificationSeverity;
}

export interface SchoolState {
  activeRole: UserRole;
  students: Student[];
  attendance: AttendanceRecord[];
  courses: Course[];
  assessments: Assessment[];
  grades: GradeEntry[];
  remarks: ReportRemark[];
  invoices: FeeInvoice[];
  books: LibraryBook[];
  loans: BookLoan[];
  lessonPlans: LessonPlan[];
  assignments: Assignment[];
  threads: MessageThread[];
  notifications: AppNotification[];
  emailLogs: EmailDispatchLog[];
  preferences: Record<NotificationCategory, NotificationPreference>;
  auditLogs: AuditLogEntry[];
  permissions: RolePermissionEntry[];
}
