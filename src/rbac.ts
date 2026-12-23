import { ASSETS } from './assets';
import {
  NavSection,
  PermissionAction,
  PermissionResource,
  RolePermissionEntry,
  RoleProfile,
  Student,
  UserRole,
} from './types';

export const ROLE_ORDER: UserRole[] = ['admin', 'registrar', 'teacher', 'parent', 'student'];

export const ROLE_PROFILES: Record<UserRole, RoleProfile> = {
  admin: {
    role: 'admin',
    displayName: 'Claire Bennett',
    title: 'Head Administrator',
    email: 'c.bennett@eskwelacloud.edu',
    avatar: ASSETS.avatarAdmin,
    initials: 'CB',
    scopeSummary: 'Full institutional access, RBAC policy control, and audit oversight.',
    defaultSection: 'overview',
  },
  registrar: {
    role: 'registrar',
    displayName: 'Hannah Alvarez',
    title: 'Chief Registrar',
    email: 'h.alvarez@eskwelacloud.edu',
    initials: 'HA',
    scopeSummary: 'Student enrollment, academic records, report cards, and fee ledger.',
    defaultSection: 'registrar',
  },
  teacher: {
    role: 'teacher',
    displayName: 'David Mercer',
    title: 'Senior Faculty · 10-A Advisor',
    email: 'd.mercer@eskwelacloud.edu',
    avatar: ASSETS.avatarTeacher,
    initials: 'DM',
    scopeSummary: 'Attendance, gradebook, lesson plans, assignments, and parent messaging.',
    defaultSection: 'overview',
  },
  parent: {
    role: 'parent',
    displayName: 'Sarah Park',
    title: 'Guardian (Ethan & Maya Park)',
    email: 'sarah.park@homefamily.org',
    avatar: ASSETS.avatarParent,
    initials: 'SP',
    scopeSummary: 'Scoped to linked children: grades, attendance, fees, library dues, and alerts.',
    linkedStudentIds: ['stu-1', 'stu-4'],
    defaultSection: 'family',
  },
  student: {
    role: 'student',
    displayName: 'Ethan Park',
    title: 'Student · Grade 10-A',
    email: 'ethan.park@students.eskwelacloud.edu',
    initials: 'EP',
    scopeSummary: 'Read-only personal grades, attendance, assignments, library loans, and alerts.',
    linkedStudentIds: ['stu-1'],
    defaultSection: 'family',
  },
};

export const INITIAL_PERMISSIONS: RolePermissionEntry[] = [
  {
    resource: 'overview',
    label: 'Dashboard Overview',
    description: 'Campus metrics, attendance trends, and quick actions',
    actions: {
      admin: ['view'],
      registrar: ['view'],
      teacher: ['view'],
      parent: [],
      student: [],
    },
  },
  {
    resource: 'registrar',
    label: 'Registrar Office',
    description: 'Enroll students, edit demographics, transcripts & checklists',
    actions: {
      admin: ['view', 'create', 'edit', 'delete'],
      registrar: ['view', 'create', 'edit'],
      teacher: ['view'],
      parent: [],
      student: [],
    },
  },
  {
    resource: 'attendance',
    label: 'Attendance Tracking',
    description: 'Take daily roll call, add absence notes, view attendance trends',
    actions: {
      admin: ['view', 'create', 'edit', 'manage'],
      registrar: ['view', 'edit'],
      teacher: ['view', 'create', 'edit'],
      parent: ['view'],
      student: ['view'],
    },
  },
  {
    resource: 'gradebook',
    label: 'Grade Tracking',
    description: 'View scores, enter assessments, and publish term grades',
    actions: {
      admin: ['view', 'create', 'edit', 'delete'],
      registrar: ['view'],
      teacher: ['view', 'create', 'edit'],
      parent: ['view'],
      student: ['view'],
    },
  },
  {
    resource: 'reports',
    label: 'Automated Report Cards',
    description: 'Generate printable report cards and advisor remarks',
    actions: {
      admin: ['view', 'edit', 'manage'],
      registrar: ['view', 'edit', 'manage'],
      teacher: ['view', 'edit'],
      parent: ['view'],
      student: ['view'],
    },
  },
  {
    resource: 'fees',
    label: 'Fee Payment Processing',
    description: 'Manage tuition invoices, record payments, send deadline reminders',
    actions: {
      admin: ['view', 'create', 'edit', 'process', 'manage'],
      registrar: ['view', 'create', 'process'],
      teacher: [],
      parent: ['view', 'process'],
      student: [],
    },
  },
  {
    resource: 'library',
    label: 'Library Management',
    description: 'Catalog inventory, issue/return book loans, send due alerts',
    actions: {
      admin: ['view', 'create', 'edit', 'delete', 'process'],
      registrar: ['view'],
      teacher: ['view'],
      parent: ['view'],
      student: ['view'],
    },
  },
  {
    resource: 'lesson_plans',
    label: 'Lesson Plans',
    description: 'Author and publish unit plans, objectives, and course materials',
    actions: {
      admin: ['view', 'create', 'edit', 'delete'],
      registrar: [],
      teacher: ['view', 'create', 'edit', 'delete'],
      parent: [],
      student: [],
    },
  },
  {
    resource: 'assignments',
    label: 'Assignments',
    description: 'Create coursework, sync to gradebook, and submit completed work',
    actions: {
      admin: ['view', 'create', 'edit', 'delete'],
      registrar: ['view'],
      teacher: ['view', 'create', 'edit', 'delete'],
      parent: ['view'],
      student: ['view', 'process'],
    },
  },
  {
    resource: 'messaging',
    label: 'Direct Messaging',
    description: 'Threaded communication between faculty, parents, and students',
    actions: {
      admin: ['view', 'create'],
      registrar: ['view', 'create'],
      teacher: ['view', 'create'],
      parent: ['view', 'create'],
      student: ['view', 'create'],
    },
  },
  {
    resource: 'notifications',
    label: 'Alerts & Email Outbox',
    description: 'Real-time in-app alerts, delivery preferences, and email log',
    actions: {
      admin: ['view', 'manage'],
      registrar: ['view', 'create'],
      teacher: ['view', 'create'],
      parent: ['view', 'edit'],
      student: ['view', 'edit'],
    },
  },
  {
    resource: 'rbac',
    label: 'Access Control & Audit',
    description: 'Configure role permissions and inspect security audit logs',
    actions: {
      admin: ['view', 'edit', 'manage'],
      registrar: [],
      teacher: [],
      parent: [],
      student: [],
    },
  },
];

export const SECTION_RESOURCE_MAP: Record<NavSection, PermissionResource | null> = {
  overview: 'overview',
  family: null, // Available to parent & student (and previewable by admin)
  registrar: 'registrar',
  attendance: 'attendance',
  gradebook: 'gradebook',
  reports: 'reports',
  fees: 'fees',
  library: 'library',
  teacher: 'assignments',
  messaging: 'messaging',
  notifications: 'notifications',
  rbac: 'rbac',
};

export function hasPermission(
  permissions: RolePermissionEntry[],
  role: UserRole,
  resource: PermissionResource,
  action: PermissionAction = 'view'
): boolean {
  const entry = permissions.find((p) => p.resource === resource);
  if (!entry) return false;
  return entry.actions[role].includes(action);
}

export function canAccessSection(
  permissions: RolePermissionEntry[],
  role: UserRole,
  section: NavSection
): boolean {
  if (section === 'family') {
    return role === 'parent' || role === 'student';
  }
  const resource = SECTION_RESOURCE_MAP[section];
  if (!resource) return true;
  if (section === 'teacher') {
    return (
      hasPermission(permissions, role, 'lesson_plans', 'view') ||
      hasPermission(permissions, role, 'assignments', 'view')
    );
  }
  return hasPermission(permissions, role, resource, 'view');
}

export function getScopedStudents(students: Student[], role: UserRole): Student[] {
  const profile = ROLE_PROFILES[role];
  if (role === 'parent' || role === 'student') {
    const allowed = profile.linkedStudentIds ?? [];
    return students.filter((s) => allowed.includes(s.id));
  }
  return students;
}

export function canAccessStudent(studentId: string, role: UserRole): boolean {
  if (role === 'parent' || role === 'student') {
    return (ROLE_PROFILES[role].linkedStudentIds ?? []).includes(studentId);
  }
  return true;
}

export const ROLE_SHORT_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  registrar: 'Registrar',
  teacher: 'Teacher',
  parent: 'Parent',
  student: 'Student',
};

export const ACTION_LABELS: Record<PermissionAction, string> = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  delete: 'Delete',
  process: 'Transact / Submit',
  manage: 'Configure',
};
