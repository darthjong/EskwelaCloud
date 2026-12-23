import { ArrowRight, BookOpen, CalendarCheck, CreditCard, FileText, Mail, ShieldCheck, Users } from 'lucide-react';
import { ASSETS } from '../assets';
import { ROLE_PROFILES, ROLE_SHORT_LABELS } from '../rbac';
import { TODAY } from '../seedData';
import { computeDaysBetween, formatCurrency, useSchool } from '../store';
import { NavSection } from '../types';
import { StatusText } from './ui';

export function OverviewView({ onNavigate }: { onNavigate: (section: NavSection) => void }) {
  const { state, can, visibleNotifications } = useSchool();
  const profile = ROLE_PROFILES[state.activeRole];

  const activeStudents = state.students.filter((s) => s.status === 'Active' || s.status === 'Probation').length;
  const todayAttendance = state.attendance.filter((a) => a.date === TODAY);
  const presentToday = todayAttendance.filter((a) => a.status === 'Present' || a.status === 'Late').length;
  const attendanceRate = todayAttendance.length > 0 ? Math.round((presentToday / todayAttendance.length) * 100) : 100;

  const totalBilled = state.invoices.reduce((sum, i) => sum + i.amount, 0);
  const totalCollected = state.invoices.reduce((sum, i) => sum + i.paidAmount, 0);
  const collectionPct = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 100;

  const activeLoans = state.loans.filter((l) => l.status !== 'Returned');
  const overdueLoans = activeLoans.filter((l) => computeDaysBetween(TODAY, l.dueDate) < 0);

  // Weekly attendance bar data derived directly from state
  const dates = Array.from(new Set(state.attendance.map((a) => a.date))).sort().slice(-5);
  const trendBars = dates.map((date) => {
    const dayRows = state.attendance.filter((a) => a.date === date);
    const p = dayRows.filter((a) => a.status === 'Present').length;
    const l = dayRows.filter((a) => a.status === 'Late').length;
    const ab = dayRows.filter((a) => a.status === 'Absent').length;
    const total = Math.max(1, dayRows.length);
    return {
      date,
      short: new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }),
      presentPct: Math.round(((p + l) / total) * 100),
      present: p,
      late: l,
      absent: ab,
    };
  });

  const upcomingAssignments = state.assignments.filter((a) => a.status === 'Open').slice(0, 4);
  const recentAlerts = visibleNotifications.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Editorial Campus Welcome Split */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#64748B]">
              Academic Year 2026–2027 · Term 2 · {ROLE_SHORT_LABELS[state.activeRole]} Workspace
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#0F172A] text-balance">
              Good morning, {profile.displayName.split(' ')[0]}
            </h1>
            <p className="mt-2 text-sm text-[#475569] max-w-xl leading-relaxed">
              {profile.scopeSummary} All changes save locally in your browser and trigger real-time in-app and email alert logs for parents and students.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {can('attendance', 'edit') && (
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C47] transition-colors whitespace-nowrap"
              >
                <CalendarCheck className="w-4 h-4" />
                Take Attendance
              </button>
            )}
            {can('registrar', 'create') && (
              <button
                type="button"
                onClick={() => onNavigate('registrar')}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
              >
                <Users className="w-4 h-4" />
                Registrar Office
              </button>
            )}
            {can('gradebook', 'edit') && (
              <button
                type="button"
                onClick={() => onNavigate('gradebook')}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4" />
                Open Gradebook
              </button>
            )}
            {can('notifications', 'view') && (
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
              >
                <Mail className="w-4 h-4" />
                Email Outbox ({state.emailLogs.length})
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[200px] bg-[#E2E8F0]">
          <img
            src={ASSETS.campusCourtyard}
            alt="EskwelaCloud campus courtyard in morning daylight"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:absolute inset-0"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/75 via-[#0F172A]/20 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 text-white">
            <p className="text-xs font-medium text-white/80">EskwelaCloud · Campus Portal</p>
            <p className="text-sm font-semibold mt-0.5">Wednesday, December 23, 2026</p>
          </div>
        </div>
      </div>

      {/* Live 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-[#E2E8F0] rounded-lg bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]">
        <button
          type="button"
          onClick={() => can('registrar') && onNavigate('registrar')}
          className="p-5 text-left hover:bg-[#F8FAFC] transition-colors"
        >
          <p className="text-xs font-medium text-[#64748B]">Active Enrollment</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">{activeStudents}</p>
          <p className="mt-1.5 text-xs text-[#64748B] tabular-nums">
            {state.courses.length} active courses · 4 sections
          </p>
        </button>

        <button
          type="button"
          onClick={() => can('attendance') && onNavigate('attendance')}
          className="p-5 text-left hover:bg-[#F8FAFC] transition-colors"
        >
          <p className="text-xs font-medium text-[#64748B]">Today’s Attendance</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">{attendanceRate}%</p>
          <p className="mt-1.5 text-xs tabular-nums">
            <span className="text-[#15803D] font-medium">{presentToday} present</span>
            <span className="text-[#94A3B8] mx-1.5">·</span>
            <span className="text-[#B91C1C] font-medium">
              {todayAttendance.filter((a) => a.status === 'Absent').length} absent
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => can('fees') && onNavigate('fees')}
          className="p-5 text-left hover:bg-[#F8FAFC] transition-colors"
        >
          <p className="text-xs font-medium text-[#64748B]">Term 2 Fee Collection</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
            {formatCurrency(totalCollected)}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B] tabular-nums">
            {collectionPct}% of {formatCurrency(totalBilled)} billed
          </p>
        </button>

        <button
          type="button"
          onClick={() => can('library') && onNavigate('library')}
          className="p-5 text-left hover:bg-[#F8FAFC] transition-colors"
        >
          <p className="text-xs font-medium text-[#64748B]">Library Circulation</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">{activeLoans.length}</p>
          <p className="mt-1.5 text-xs tabular-nums">
            <span className="text-[#64748B]">{state.books.reduce((s, b) => s + b.availableCopies, 0)} available</span>
            <span className="text-[#94A3B8] mx-1.5">·</span>
            <span className={overdueLoans.length > 0 ? 'text-[#B91C1C] font-medium' : 'text-[#15803D] font-medium'}>
              {overdueLoans.length} overdue
            </span>
          </p>
        </button>
      </div>

      {/* Main Two-Column Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Attendance Trend SVG Bar Chart + Upcoming Assignments */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E2E8F0] rounded-lg p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Attendance Rate Trend</h2>
                <p className="text-xs text-[#64748B] mt-0.5">Recent 5 school days across recorded sections</p>
              </div>
              {can('attendance') && (
                <button
                  type="button"
                  onClick={() => onNavigate('attendance')}
                  className="text-xs font-medium text-[#1E3A5F] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                >
                  View register <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="mt-6 grid grid-cols-5 gap-4 items-end h-44 pt-4 border-t border-[#F1F5F9]">
              {trendBars.map((bar) => (
                <div key={bar.date} className="flex flex-col items-center justify-end h-full">
                  <span className="font-mono text-xs font-medium tabular-nums text-[#0F172A] mb-2">
                    {bar.presentPct}%
                  </span>
                  <div className="w-full max-w-[54px] h-28 bg-[#F1F5F9] rounded-sm flex items-end overflow-hidden">
                    <div
                      className="w-full bg-[#1E3A5F] rounded-t-sm transition-all duration-300"
                      style={{ height: `${Math.max(8, bar.presentPct)}%` }}
                    />
                  </div>
                  <span className="mt-2.5 text-xs text-[#475569] font-medium whitespace-nowrap">{bar.short}</span>
                  <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
                    {bar.present}P · {bar.late}L · {bar.absent}A
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E2E8F0]">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Open Coursework & Deadlines</h2>
                <p className="text-xs text-[#64748B] mt-0.5">Active assignments synced with the teaching schedule</p>
              </div>
              {can('assignments') && (
                <button
                  type="button"
                  onClick={() => onNavigate('teacher')}
                  className="text-xs font-medium text-[#1E3A5F] hover:underline whitespace-nowrap"
                >
                  Manage
                </button>
              )}
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {upcomingAssignments.map((asg) => {
                const course = state.courses.find((c) => c.id === asg.courseId);
                return (
                  <div key={asg.id} className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] truncate">{asg.title}</p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {course?.code} · Section {asg.section} · Due <span className="font-mono tabular-nums">{asg.dueDate}</span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-xs font-medium tabular-nums text-[#0F172A]">
                        {asg.submittedStudentIds.length}/{asg.totalStudents} turned in
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-[#64748B]">{asg.maxPoints} pts</p>
                    </div>
                  </div>
                );
              })}
              {upcomingAssignments.length === 0 && (
                <p className="px-6 py-8 text-sm text-[#64748B] text-center">No open assignments right now.</p>
              )}
            </div>
          </section>
        </div>

        {/* Right: Real-Time Alerts Feed + Module Directory */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E2E8F0]">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Recent Alerts & Dispatches</h2>
                <p className="text-xs text-[#64748B] mt-0.5">In-app notifications & parent/student emails</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-medium text-[#1E3A5F] hover:underline whitespace-nowrap"
              >
                Open center
              </button>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {recentAlerts.map((alert) => {
                const tone =
                  alert.severity === 'critical'
                    ? 'critical'
                    : alert.severity === 'warning'
                    ? 'warning'
                    : alert.severity === 'success'
                    ? 'positive'
                    : 'info';
                return (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => alert.actionSection && onNavigate(alert.actionSection)}
                    className="w-full text-left px-6 py-3.5 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <StatusText label={alert.category.charAt(0).toUpperCase() + alert.category.slice(1)} tone={tone} />
                      <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                        {alert.timestamp.slice(5)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#0F172A]">{alert.title}</p>
                    <p className="mt-0.5 text-xs text-[#64748B] line-clamp-2">{alert.message}</p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0]">
              <h2 className="text-base font-semibold text-[#0F172A]">Quick Module Access</h2>
              <p className="text-xs text-[#64748B] mt-0.5">Authorized modules for {ROLE_SHORT_LABELS[state.activeRole]}</p>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {[
                { id: 'reports' as NavSection, label: 'Automated Report Cards', meta: 'Print-ready term reports', icon: FileText, allowed: can('reports') },
                { id: 'fees' as NavSection, label: 'Fee Payment Processing', meta: `${state.invoices.filter((i) => i.status === 'Overdue').length} overdue invoice(s)`, icon: CreditCard, allowed: can('fees') },
                { id: 'library' as NavSection, label: 'Library Catalog & Loans', meta: `${state.books.length} titles cataloged`, icon: BookOpen, allowed: can('library') },
                { id: 'rbac' as NavSection, label: 'Access Control & Audit Log', meta: `${state.auditLogs.length} logged events`, icon: ShieldCheck, allowed: can('rbac') },
              ]
                .filter((m) => m.allowed)
                .map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onNavigate(m.id)}
                      className="w-full px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className="w-4 h-4 text-[#475569] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#0F172A] truncate">{m.label}</p>
                          <p className="text-xs text-[#64748B]">{m.meta}</p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#94A3B8] shrink-0" />
                    </button>
                  );
                })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
