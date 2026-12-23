import { useEffect, useMemo, useState } from 'react';
import { Printer, Save } from 'lucide-react';
import { getScopedStudents } from '../rbac';
import { TODAY } from '../seedData';
import { computeCourseAverage, computeGradePoints, computeLetterGrade, computeStudentGPA, useSchool } from '../store';
import { Term } from '../types';
import { btnPrimaryClass, btnSecondaryClass, PageHeader, SegmentedTabs, StatusText } from './ui';

export function ReportCardsView({ initialStudentId }: { initialStudentId?: string | null }) {
  const { state, can, saveReportRemark } = useSchool();
  const scopedStudents = useMemo(
    () => getScopedStudents(state.students, state.activeRole),
    [state.students, state.activeRole]
  );

  const [studentId, setStudentId] = useState(initialStudentId || scopedStudents[0]?.id || 'stu-1');
  const [term, setTerm] = useState<Term>('Term 2');

  useEffect(() => {
    if (initialStudentId && scopedStudents.some((s) => s.id === initialStudentId)) {
      setStudentId(initialStudentId);
    } else if (!scopedStudents.some((s) => s.id === studentId) && scopedStudents[0]) {
      setStudentId(scopedStudents[0].id);
    }
  }, [initialStudentId, scopedStudents, studentId]);

  const student = scopedStudents.find((s) => s.id === studentId) ?? scopedStudents[0];
  const existingRemark =
    state.remarks.find((r) => r.studentId === student?.id && r.term === term)?.remark ?? '';
  const [remarkDraft, setRemarkDraft] = useState(existingRemark);

  useEffect(() => {
    setRemarkDraft(existingRemark);
  }, [existingRemark, student?.id, term]);

  const canEditRemark = can('reports', 'edit');

  if (!student) {
    return <p className="text-sm text-[#64748B]">No authorized student profile found.</p>;
  }

  const courses = state.courses.filter((c) => c.section === student.section);
  const gpaSummary = computeStudentGPA(student, term, state.courses, state.assessments, state.grades);
  const attendanceRows = state.attendance.filter((a) => a.studentId === student.id);
  const presentCount = attendanceRows.filter((a) => a.status === 'Present').length;
  const lateCount = attendanceRows.filter((a) => a.status === 'Late').length;
  const absentCount = attendanceRows.filter((a) => a.status === 'Absent').length;
  const overdueBooks = state.loans.filter((l) => l.studentId === student.id && l.status === 'Overdue').length;
  const unpaidBalance = state.invoices
    .filter((i) => i.studentId === student.id)
    .reduce((sum, i) => sum + (i.amount - i.paidAmount), 0);

  const honorStatus =
    gpaSummary.credits === 0
      ? 'In Progress'
      : gpaSummary.gpa >= 3.7
      ? 'Principal Honor Roll'
      : gpaSummary.gpa >= 3.3
      ? 'Honor Roll'
      : gpaSummary.gpa >= 2.0
      ? 'Good Standing'
      : 'Academic Support Plan';

  return (
    <div className="space-y-6">
      <div className="no-print space-y-5">
        <PageHeader
          title="Automated Report Cards"
          subtitle="Live academic transcript generated automatically from gradebook scores, attendance logs, library clearance, and advisor remarks."
          action={
            <button type="button" onClick={() => window.print()} className={btnPrimaryClass}>
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
          }
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={student.id}
              onChange={(e) => setStudentId(e.target.value)}
              className="px-3 py-2 text-sm font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#1E3A5F]"
            >
              {scopedStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} · {s.gradeLevel} ({s.section})
                </option>
              ))}
            </select>
            <SegmentedTabs
              value={term}
              onChange={setTerm}
              tabs={[
                { id: 'Term 1', label: 'Term 1' },
                { id: 'Term 2', label: 'Term 2' },
                { id: 'Term 3', label: 'Term 3' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Printable Official Report Card Sheet */}
      <article className="print-surface bg-white border border-[#E2E8F0] rounded-lg p-8 lg:p-10 max-w-4xl">
        {/* Letterhead */}
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b-2 border-[#0F172A]">
          <div>
            <p className="font-display text-xl font-bold tracking-tight text-[#0F172A]">
              EskwelaCloud
            </p>
            <p className="text-xs text-[#475569] mt-0.5">
              Office of the Registrar · Official Student Academic Report Card
            </p>
          </div>
          <div className="sm:text-right">
            <p className="font-mono text-xs font-medium text-[#0F172A]">{term} · 2026–2027</p>
            <p className="font-mono text-xs text-[#64748B] mt-0.5">Issued {TODAY}</p>
          </div>
        </header>

        {/* Student Profile Metadata */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-5 py-6 border-b border-[#E2E8F0] text-sm">
          <div>
            <p className="text-xs text-[#64748B]">Student Name</p>
            <p className="font-semibold text-[#0F172A] mt-0.5">
              {student.firstName} {student.lastName}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Student ID</p>
            <p className="font-mono text-xs font-medium text-[#0F172A] mt-1">{student.studentNumber}</p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Grade & Section</p>
            <p className="font-medium text-[#0F172A] mt-0.5">
              {student.gradeLevel} · {student.section}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Faculty Advisor</p>
            <p className="font-medium text-[#0F172A] mt-0.5">{student.advisor}</p>
          </div>
        </section>

        {/* Coursework Table */}
        <section className="py-6">
          <h3 className="text-xs font-semibold text-[#475569] mb-3">Course Performance Summary</h3>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-y border-[#CBD5E1] text-xs font-medium text-[#475569]">
                <th className="py-2.5 pr-4">Course</th>
                <th className="py-2.5 px-3">Instructor</th>
                <th className="py-2.5 px-3 text-right">Credits</th>
                <th className="py-2.5 px-3 text-right">Term Avg</th>
                <th className="py-2.5 px-3 text-right">Letter</th>
                <th className="py-2.5 pl-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {courses.map((course) => {
                const avg = computeCourseAverage(student.id, course.id, term, state.assessments, state.grades);
                const letter = computeLetterGrade(avg);
                const pts = avg !== null ? computeGradePoints(avg) : null;
                return (
                  <tr key={course.id}>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#0F172A]">{course.name}</p>
                      <p className="text-xs font-mono text-[#64748B]">{course.code}</p>
                    </td>
                    <td className="py-3 px-3 text-[#475569]">{course.teacher}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#475569]">
                      {course.credits.toFixed(1)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0F172A]">
                      {avg !== null ? `${avg.toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-[#0F172A]">{letter}</td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums text-[#475569]">
                      {pts !== null ? pts.toFixed(1) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        {/* Computed GPA & Standing Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-[#E2E8F0]">
          <div>
            <p className="text-xs text-[#64748B]">Term GPA</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">
              {gpaSummary.credits > 0 ? gpaSummary.gpa.toFixed(2) : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Credits Earned</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">
              {gpaSummary.credits.toFixed(1)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Attendance Record</p>
            <p className="mt-1 font-mono text-sm font-medium tabular-nums text-[#0F172A]">
              {presentCount}P · {lateCount}L · {absentCount}A
            </p>
            <p className="text-xs text-[#64748B]">{attendanceRows.length} days logged</p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Academic Standing</p>
            <p className="mt-1 text-sm font-semibold text-[#1E3A5F]">{honorStatus}</p>
            <p className="text-xs mt-0.5">
              {overdueBooks > 0 ? (
                <StatusText label={`${overdueBooks} library item overdue`} tone="critical" />
              ) : (
                <StatusText label="Library cleared" tone="positive" />
              )}
            </p>
          </div>
        </section>

        {/* Advisor Remarks */}
        <section className="py-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-[#475569]">Faculty Advisor Evaluation</h3>
            {canEditRemark && (
              <button
                type="button"
                onClick={() => saveReportRemark(student.id, term, remarkDraft)}
                className={`${btnSecondaryClass} no-print !py-1 !px-2.5 !text-xs`}
              >
                <Save className="w-3.5 h-3.5" />
                Save Remark
              </button>
            )}
          </div>
          {canEditRemark ? (
            <textarea
              rows={3}
              value={remarkDraft}
              onChange={(e) => setRemarkDraft(e.target.value)}
              placeholder="Write official advisor evaluation comments for this term…"
              className="w-full px-3 py-2 text-sm text-[#0F172A] bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:bg-white focus:border-[#1E3A5F] print:border-none print:bg-white print:p-0"
            />
          ) : (
            <p className="text-sm text-[#334155] leading-relaxed">
              {existingRemark || 'No advisor remarks recorded for this term yet.'}
            </p>
          )}
        </section>

        {/* Footer Clearance & Signatures */}
        <footer className="pt-8 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs text-[#64748B]">
          <div>
            <div className="h-8 border-b border-[#94A3B8] mb-1.5 flex items-end pb-1 font-medium text-[#0F172A]">
              {student.advisor}
            </div>
            <p>Faculty Advisor Signature</p>
          </div>
          <div>
            <div className="h-8 border-b border-[#94A3B8] mb-1.5 flex items-end pb-1 font-medium text-[#0F172A]">
              Hannah Alvarez
            </div>
            <p>Chief Registrar</p>
          </div>
          <div className="sm:text-right flex flex-col justify-end">
            <p className="font-mono tabular-nums text-[#0F172A]">
              Balance on file: ${unpaidBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p>Guardian: {student.guardianName}</p>
          </div>
        </footer>
      </article>
    </div>
  );
}
