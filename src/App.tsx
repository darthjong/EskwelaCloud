import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  CalendarCheck,
  CreditCard,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Home,
  LayoutDashboard,
  Menu,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { canAccessSection, ROLE_ORDER, ROLE_PROFILES, ROLE_SHORT_LABELS } from './rbac';
import { SchoolProvider, useSchool } from './store';
import { NavSection, UserRole } from './types';
import { AttendanceView } from './components/AttendanceView';
import { FeesView } from './components/FeesView';
import { GradebookView } from './components/GradebookView';
import { LibraryView } from './components/LibraryView';
import { MessagingView } from './components/MessagingView';
import { NotificationsView } from './components/NotificationsView';
import { OverviewView } from './components/OverviewView';
import { ParentStudentPortalView } from './components/ParentStudentPortalView';
import { RbacView } from './components/RbacView';
import { RegistrarView } from './components/RegistrarView';
import { ReportCardsView } from './components/ReportCardsView';
import { TeacherPortalView } from './components/TeacherPortalView';
import { AccessDenied, Avatar, StatusText } from './components/ui';

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.FC<{ className?: string }>;
  group: 'Core' | 'Academics' | 'Operations' | 'Communication' | 'Admin';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Core' },
  { id: 'family', label: 'My Portal', icon: Home, group: 'Core' },
  { id: 'registrar', label: 'Registrar Office', icon: Users, group: 'Operations' },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, group: 'Academics' },
  { id: 'gradebook', label: 'Gradebook', icon: FileSpreadsheet, group: 'Academics' },
  { id: 'reports', label: 'Report Cards', icon: FileText, group: 'Academics' },
  { id: 'teacher', label: 'Lesson Plans & Work', icon: GraduationCap, group: 'Academics' },
  { id: 'fees', label: 'Fee Payments', icon: CreditCard, group: 'Operations' },
  { id: 'library', label: 'Library', icon: BookOpen, group: 'Operations' },
  { id: 'messaging', label: 'Messaging', icon: MessageSquare, group: 'Communication' },
  { id: 'notifications', label: 'Alerts & Email', icon: Bell, group: 'Communication' },
  { id: 'rbac', label: 'Access Control', icon: ShieldCheck, group: 'Admin' },
];

function SchoolAppShell() {
  const {
    state,
    toasts,
    dismissToast,
    setActiveRole,
    resetDemoData,
    visibleNotifications,
    unreadNotificationCount,
    unreadMessageCount,
    markNotificationRead,
  } = useSchool();

  const [section, setSection] = useState<NavSection>(ROLE_PROFILES[state.activeRole].defaultSection);
  const [reportStudentId, setReportStudentId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [alertsDrawerOpen, setAlertsDrawerOpen] = useState(false);

  const profile = ROLE_PROFILES[state.activeRole];
  const allowedItems = NAV_ITEMS.filter((item) =>
    canAccessSection(state.permissions, state.activeRole, item.id)
  );

  // Redirect to role default section whenever role switches into an unauthorized view
  useEffect(() => {
    if (!canAccessSection(state.permissions, state.activeRole, section)) {
      setSection(ROLE_PROFILES[state.activeRole].defaultSection);
    }
  }, [state.activeRole, state.permissions, section]);

  const handleRoleChange = (role: UserRole) => {
    setActiveRole(role);
    setSection(ROLE_PROFILES[role].defaultSection);
    setMobileMenuOpen(false);
  };

  const navigate = (next: NavSection) => {
    setSection(next);
    setMobileMenuOpen(false);
    setAlertsDrawerOpen(false);
  };

  const openReportCardFor = (studentId: string) => {
    setReportStudentId(studentId);
    navigate('reports');
  };

  const currentNavItem = NAV_ITEMS.find((i) => i.id === section);
  const isAuthorized = canAccessSection(state.permissions, state.activeRole, section);

  const renderView = () => {
    if (!isAuthorized) {
      return (
        <AccessDenied
          role={state.activeRole}
          moduleName={currentNavItem?.label ?? 'this module'}
          onReturn={() => setSection(ROLE_PROFILES[state.activeRole].defaultSection)}
        />
      );
    }
    switch (section) {
      case 'overview':
        return <OverviewView onNavigate={navigate} />;
      case 'family':
        return <ParentStudentPortalView onNavigate={navigate} onOpenReportCard={openReportCardFor} />;
      case 'registrar':
        return <RegistrarView onOpenReportCard={openReportCardFor} onNavigate={navigate} />;
      case 'attendance':
        return <AttendanceView />;
      case 'gradebook':
        return <GradebookView />;
      case 'reports':
        return <ReportCardsView initialStudentId={reportStudentId} />;
      case 'fees':
        return <FeesView />;
      case 'library':
        return <LibraryView />;
      case 'teacher':
        return <TeacherPortalView />;
      case 'messaging':
        return <MessagingView />;
      case 'notifications':
        return <NotificationsView onNavigate={navigate} />;
      case 'rbac':
        return <RbacView />;
      default:
        return <OverviewView onNavigate={navigate} />;
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E8F0]">
      {/* Brand Wordmark */}
      <div className="h-16 px-5 border-b border-[#E2E8F0] flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => navigate(ROLE_PROFILES[state.activeRole].defaultSection)}
          className="text-left"
        >
          <span className="font-display text-base font-bold tracking-tight text-[#0F172A] block whitespace-nowrap">
            EskwelaCloud
          </span>
          <span className="text-[11px] text-[#64748B] block">School Management</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-[#64748B] hover:text-[#0F172A]"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Authorized Nav Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {allowedItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          const dynamicLabel =
            item.id === 'family'
              ? state.activeRole === 'parent'
                ? 'Parent Portal'
                : 'Student Portal'
              : item.id === 'teacher' && (state.activeRole === 'parent' || state.activeRole === 'student')
              ? 'Assignments'
              : item.label;

          const count =
            item.id === 'notifications'
              ? unreadNotificationCount
              : item.id === 'messaging'
              ? unreadMessageCount
              : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#EFF6FF] text-[#1E3A5F]'
                  : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#1E3A5F]' : 'text-[#64748B]'}`} />
                <span className="truncate">{dynamicLabel}</span>
              </span>
              {count > 0 && (
                <span className="font-mono text-[11px] font-semibold tabular-nums text-[#1E3A5F] shrink-0">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Role Switcher & User Profile Footer */}
      <div className="p-4 border-t border-[#E2E8F0] space-y-3 shrink-0 bg-[#F8FAFC]">
        <div className="flex items-center gap-2.5">
          <Avatar src={profile.avatar} initials={profile.initials} alt={profile.displayName} size="sm" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0F172A] truncate">{profile.displayName}</p>
            <p className="text-[11px] text-[#64748B] truncate">{profile.title}</p>
          </div>
        </div>

        <div>
          <label htmlFor="rbac-role-switch" className="block text-[11px] font-medium text-[#64748B] mb-1">
            Active RBAC Role
          </label>
          <select
            id="rbac-role-switch"
            value={state.activeRole}
            onChange={(e) => handleRoleChange(e.target.value as UserRole)}
            className="w-full px-2.5 py-1.5 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#1E3A5F]"
          >
            {ROLE_ORDER.map((r) => (
              <option key={r} value={r}>
                {ROLE_SHORT_LABELS[r]} — {ROLE_PROFILES[r].displayName}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={resetDemoData}
          className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#64748B] hover:text-[#0F172A] border border-transparent hover:border-[#E2E8F0] rounded transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          Reset Sample Data
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[252px] shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-[#0F172A]/40" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-[268px] max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb Left — Role & Alerts Right */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0] px-4 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#F1F5F9]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#64748B] hidden sm:inline whitespace-nowrap">
                {ROLE_SHORT_LABELS[state.activeRole]}
              </span>
              <span className="text-[#CBD5E1] hidden sm:inline">/</span>
              <span className="font-semibold text-[#0F172A] truncate">
                {currentNavItem?.id === 'family'
                  ? state.activeRole === 'parent'
                    ? 'Parent Portal'
                    : 'Student Portal'
                  : currentNavItem?.label ?? 'Overview'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setAlertsDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              <Bell className="w-3.5 h-3.5 text-[#475569]" />
              <span className="hidden sm:inline">Alerts</span>
              {unreadNotificationCount > 0 && (
                <span className="font-mono font-semibold tabular-nums text-[#B91C1C]">
                  {unreadNotificationCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8 max-w-[1360px] w-full mx-auto">
          {renderView()}
        </main>
      </div>

      {/* Real-Time Alerts Slide-Over Drawer */}
      {alertsDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
          <div className="fixed inset-0 bg-[#0F172A]/30" onClick={() => setAlertsDrawerOpen(false)} />
          <div className="relative z-10 w-full max-w-md bg-white border-l border-[#E2E8F0] shadow-xl flex flex-col h-full">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">Real-Time Alerts</h2>
                <p className="text-xs text-[#64748B]">
                  {unreadNotificationCount} unread for {ROLE_SHORT_LABELS[state.activeRole]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlertsDrawerOpen(false)}
                className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded hover:bg-[#F1F5F9]"
                aria-label="Close alerts drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0]">
              {visibleNotifications.slice(0, 12).map((n) => {
                const unread = !n.readByRoles.includes(state.activeRole);
                const tone =
                  n.severity === 'critical'
                    ? 'critical'
                    : n.severity === 'warning'
                    ? 'warning'
                    : n.severity === 'success'
                    ? 'positive'
                    : 'info';
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      if (n.actionSection) navigate(n.actionSection);
                    }}
                    className={`w-full text-left px-5 py-3.5 hover:bg-[#F8FAFC] transition-colors ${
                      unread ? 'bg-[#F8FAFC]' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <StatusText label={n.category.charAt(0).toUpperCase() + n.category.slice(1)} tone={tone} />
                      <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                        {n.timestamp.slice(5)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#0F172A]">{n.title}</p>
                    <p className="mt-0.5 text-xs text-[#64748B]">{n.message}</p>
                  </button>
                );
              })}
            </div>
            <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => navigate('notifications')}
                className="w-full py-2 text-xs font-medium text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C47]"
              >
                Open Notification Center & Email Outbox
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real-Time Event Toast Stack */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0 no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-toast pointer-events-auto bg-[#0F172A] text-white rounded-md px-4 py-3 shadow-lg flex items-start justify-between gap-3 border border-[#1E293B]"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">{t.title}</p>
              <p className="text-[11px] text-[#CBD5E1] mt-0.5 leading-snug">{t.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss alert"
              className="text-[#94A3B8] hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <SchoolProvider>
      <SchoolAppShell />
    </SchoolProvider>
  );
}
