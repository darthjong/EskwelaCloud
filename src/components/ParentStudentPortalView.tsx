import { useState } from 'react';
import { ArrowRight, BookOpen, CreditCard, FileText, Mail, MessageSquare } from 'lucide-react';
import { getScopedStudents } from '../rbac';
import { TODAY } from '../seedData';
import {
  computeCourseAverage,
  computeDaysBetween,
  computeLetterGrade,
  computeStudentGPA,
  formatCurrency,
  useSchool,
} from '../store';
import { NavSection } from '../types';
import { PageHeader, SegmentedTabs, StatusText } from './ui';

export function ParentStudentPortalView({
  onNavigate,
  onOpenReportCard,
}: {
  onNavigate: (section: NavSection) => void;
  onOpenReportCard: (studentId: string) => void;
}) {
  const { state, visibleNotifications, can } = useSchool();
  const children = getScopedStudents(state.students, state.activeRole);
  const [selectedId, setSelectedId] = useState(children[0]?.id ?? 'stu-1');

  const student = children.find((c) => c.id === selectedId) ?? children[0];
  if (!student) return <p className="text-sm text-[#64748B]">No linked student profile found.</p>;

  const isParent = state.activeRole === 'parent';
  const gpa = computeStudentGPA(student, 'Term 2', state.courses, state.assessments, state.grades);
  const courses = state.courses.filter((c) => c.section === student.section);
  const attendanceRows = state.attendance.filter((a) => a.studentId === student.id);
  const presentCount = attendanceRows.filter((a) => a.status === 'Present').length;
  const attPct = attendanceRows.length > 0 ? Math.round(((presentCount + attendanceRows.filter((a) => a.status === 'Late' || a.status === 'Excused').length) / attendanceRows.length) * 100) : 100;

  const loans = state.loans.filter((l) => l.studentId === student.id && l.status !== 'Returned');
  const invoices = state.invoices.filter((i) => i.studentId === student.id);
  const unpaidBalance = invoices.reduce((s, i) => s + (i.amount - i.paidAmount), 0);
  const openAssignments = state.assignments.filter((a) => a.section === student.section && a.status === 'Open');

  const studentAlerts = visibleNotifications
    .filter((n) => !n.targetStudentIds || n.targetStudentIds.includes(student.id))
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <PageHeader
        title={isParent ? 'Parent Portal' : 'Student Portal'}
        subtitle={
          isParent
            ? 'Authorized family view scoped exclusively to your linked children’s attendance, grades, tuition fees, library dues, and alerts.'
            : 'Personal academic dashboard displaying your Term 2 grades, attendance history, assignments, and borrowed library books.'
        }
        action={
          children.length > 1 ? (
            <SegmentedTabs
              value={student.id}
              onChange={setSelectedId}
              tabs={children.map((c) => ({ id: c.id, label: `${c.firstName} (${c.section})` }))}
            />
          ) : undefined
        }
      />

      {/* KPI Strip scoped to selected child */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E8F0] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]">
        <div className="p-5">
          <p className="text-xs text-[#64748B]">Term 2 GPA</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
            {gpa.credits > 0 ? gpa.gpa.toFixed(2) : '—'}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {student.gradeLevel} · {student.section}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-[#64748B]">Attendance Rate</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">{attPct}%</p>
          <p className="mt-1 text-xs text-[#64748B] font-mono tabular-nums">
            {attendanceRows.filter((a) => a.status === 'Absent').length} absences logged
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-[#64748B]">Books on Loan</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">{loans.length}</p>
          <p className="mt-1 text-xs">
            {loans.some((l) => computeDaysBetween(TODAY, l.dueDate) <= 2) ? (
              <StatusText label="Due date approaching" tone="warning" />
            ) : (
              <StatusText label="All in good standing" tone="positive" />
            )}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-[#64748B]">{isParent ? 'Family Tuition Balance' : 'Open Assignments'}</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-[#0F172A]">
            {isParent ? formatCurrency(unpaidBalance) : openAssignments.length}
          </p>
          <p className="mt-1 text-xs">
            {isParent ? (
              unpaidBalance > 0 ? (
                <button
                  type="button"
                  onClick={() => onNavigate('fees')}
                  className="text-[#1E3A5F] font-medium hover:underline inline-flex items-center gap-1"
                >
                  Pay balance now <ArrowRight className="w-3 h-3" />
                </button>
              ) : (
                <StatusText label="Paid in full" tone="positive" />
              )
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('teacher')}
                className="text-[#1E3A5F] font-medium hover:underline inline-flex items-center gap-1"
              >
                View assignments <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </p>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Course Grades */}
          <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Current Course Grades (Term 2)</h2>
                <p className="text-xs text-[#64748B] mt-0.5">Live weighted averages for {student.firstName}</p>
              </div>
              <button
                type="button"
                onClick={() => onOpenReportCard(student.id)}
                className="text-xs font-medium text-[#1E3A5F] hover:underline inline-flex items-center gap-1"
              >
                <FileText className="w-3.5 h-3.5" />
                Report Card
              </button>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {courses.map((c) => {
                const avg = computeCourseAverage(student.id, c.id, 'Term 2', state.assessments, state.grades);
                return (
                  <div key={c.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#0F172A]">{c.name}</p>
                      <p className="text-xs text-[#64748B]">
                        {c.code} · {c.teacher}
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <span className="text-sm font-semibold text-[#0F172A]">{computeLetterGrade(avg)}</span>
                      <span className="text-xs text-[#64748B] ml-2">
                        {avg !== null ? `${avg.toFixed(1)}%` : '—'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Borrowed Library Books */}
          <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0F172A]">Borrowed Library Books</h2>
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="text-xs font-medium text-[#1E3A5F] hover:underline inline-flex items-center gap-1"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Browse Catalog
              </button>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {loans.map((loan) => {
                const book = state.books.find((b) => b.id === loan.bookId);
                const daysLeft = computeDaysBetween(TODAY, loan.dueDate);
                return (
                  <div key={loan.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#0F172A]">{book?.title}</p>
                      <p className="text-xs text-[#64748B]">{book?.author}</p>
                    </div>
                    <div className="text-right text-xs font-mono tabular-nums">
                      <p className="text-[#0F172A]">Due {loan.dueDate}</p>
                      <StatusText
                        label={daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : `${daysLeft}d left`}
                        tone={daysLeft < 0 ? 'critical' : daysLeft <= 2 ? 'warning' : 'positive'}
                      />
                    </div>
                  </div>
                );
              })}
              {loans.length === 0 && (
                <p className="px-6 py-6 text-sm text-[#64748B]">No books currently checked out.</p>
              )}
            </div>
          </section>
        </div>

        {/* Right: Alerts & Quick Actions */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0F172A]">Real-Time Alerts</h2>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-medium text-[#1E3A5F] hover:underline inline-flex items-center gap-1"
              >
                <Mail className="w-3.5 h-3.5" />
                Email Log
              </button>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {studentAlerts.map((n) => (
                <div key={n.id} className="px-6 py-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <StatusText
                      label={n.category.charAt(0).toUpperCase() + n.category.slice(1)}
                      tone={
                        n.severity === 'critical'
                          ? 'critical'
                          : n.severity === 'warning'
                          ? 'warning'
                          : n.severity === 'success'
                          ? 'positive'
                          : 'info'
                      }
                    />
                    <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                      {n.timestamp.slice(5)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#0F172A] mt-1">{n.title}</p>
                  <p className="text-xs text-[#64748B] mt-0.5">{n.message}</p>
                </div>
              ))}
              {studentAlerts.length === 0 && (
                <p className="px-6 py-6 text-sm text-[#64748B]">No alerts for {student.firstName}.</p>
              )}
            </div>
          </section>

          <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-2.5">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-2">Quick Actions</h2>
            <button
              type="button"
              onClick={() => onNavigate('messaging')}
              className="w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium text-[#0F172A] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC]"
            >
              <span className="inline-flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#475569]" />
                Message Faculty Advisor
              </span>
              <ArrowRight className="w-4 h-4 text-[#94A3B8]" />
            </button>
            {can('fees', 'view') && (
              <button
                type="button"
                onClick={() => onNavigate('fees')}
                className="w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium text-[#0F172A] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC]"
              >
                <span className="inline-flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#475569]" />
                  View Tuition & Receipts
                </span>
                <ArrowRight className="w-4 h-4 text-[#94A3B8]" />
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
