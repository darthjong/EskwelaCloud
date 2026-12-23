import { useMemo, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { getScopedStudents } from '../rbac';
import { TODAY } from '../seedData';
import { useSchool } from '../store';
import { AttendanceStatus, Student } from '../types';
import { btnSecondaryClass, PageHeader, SegmentedTabs, StatusText } from './ui';

const STATUS_OPTIONS: AttendanceStatus[] = ['Present', 'Late', 'Absent', 'Excused'];

export function AttendanceView() {
  const { state, can, markAttendance, markSectionAllPresent } = useSchool();
  const [date, setDate] = useState(TODAY);
  const [section, setSection] = useState<'All' | Student['section']>('10-A');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const canEdit = can('attendance', 'edit');
  const scopedStudents = useMemo(
    () => getScopedStudents(state.students, state.activeRole),
    [state.students, state.activeRole]
  );

  const visibleStudents = useMemo(() => {
    const base = scopedStudents.filter((s) => s.status !== 'Transferred');
    if (section === 'All' || state.activeRole === 'parent' || state.activeRole === 'student') {
      return base;
    }
    return base.filter((s) => s.section === section);
  }, [scopedStudents, section, state.activeRole]);

  const recordsForDate = visibleStudents.map((student) => {
    const rec = state.attendance.find((a) => a.studentId === student.id && a.date === date);
    return { student, record: rec };
  });

  const counts = {
    present: recordsForDate.filter((r) => r.record?.status === 'Present').length,
    late: recordsForDate.filter((r) => r.record?.status === 'Late').length,
    absent: recordsForDate.filter((r) => r.record?.status === 'Absent').length,
    excused: recordsForDate.filter((r) => r.record?.status === 'Excused').length,
  };
  const rate =
    visibleStudents.length > 0
      ? Math.round(((counts.present + counts.late) / visibleStudents.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Attendance"
        subtitle={
          canEdit
            ? 'Daily roll call register. Marking Absent or Late automatically triggers an in-app and email alert to parents and students.'
            : 'Read-only attendance log scoped to your authorized student profile(s).'
        }
        action={
          canEdit && section !== 'All' ? (
            <button
              type="button"
              onClick={() => markSectionAllPresent(section, date)}
              className={btnSecondaryClass}
            >
              <CheckCheck className="w-4 h-4" />
              Mark {section} All Present
            </button>
          ) : undefined
        }
      />

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {state.activeRole !== 'parent' && state.activeRole !== 'student' && (
            <SegmentedTabs
              value={section}
              onChange={setSection}
              tabs={[
                { id: '10-A', label: 'Section 10-A' },
                { id: '9-A', label: 'Section 9-A' },
                { id: '10-B', label: 'Section 10-B' },
                { id: 'All', label: 'All Sections' },
              ]}
            />
          )}
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-[#CBD5E1] rounded-md text-[#0F172A] focus:outline-none focus:border-[#1E3A5F]"
          />
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span className="text-[#15803D] font-medium">Present {counts.present}</span>
          <span className="text-[#CBD5E1]">/</span>
          <span className="text-[#B45309] font-medium">Late {counts.late}</span>
          <span className="text-[#CBD5E1]">/</span>
          <span className="text-[#B91C1C] font-medium">Absent {counts.absent}</span>
          <span className="text-[#CBD5E1]">/</span>
          <span className="text-[#475569] font-medium">Excused {counts.excused}</span>
          <span className="text-[#CBD5E1]">·</span>
          <span className="font-mono font-semibold text-[#0F172A]">{rate}% rate</span>
        </div>
      </div>

      {/* Roll Call Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Section</th>
                <th className="py-3 px-4">Status ({date})</th>
                <th className="py-3 px-4">Note / Reason</th>
                <th className="py-3 px-4 text-right">Recorded By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {recordsForDate.map(({ student, record }) => {
                const draftNote = noteDrafts[student.id] ?? record?.note ?? '';
                const currentStatus = record?.status;
                const statusTone =
                  currentStatus === 'Present'
                    ? 'positive'
                    : currentStatus === 'Late'
                    ? 'warning'
                    : currentStatus === 'Absent'
                    ? 'critical'
                    : currentStatus === 'Excused'
                    ? 'info'
                    : 'neutral';

                return (
                  <tr key={student.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#0F172A]">
                        {student.firstName} {student.lastName}
                      </p>
                      <p className="text-xs font-mono text-[#64748B]">{student.studentNumber}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#475569] whitespace-nowrap">
                      {student.section}
                    </td>
                    <td className="py-3 px-4">
                      {canEdit ? (
                        <div className="inline-flex items-center gap-1 p-0.5 bg-[#F1F5F9] rounded border border-[#E2E8F0]">
                          {STATUS_OPTIONS.map((opt) => {
                            const active = currentStatus === opt;
                            const activeStyle =
                              opt === 'Present'
                                ? 'bg-[#15803D] text-white'
                                : opt === 'Late'
                                ? 'bg-[#B45309] text-white'
                                : opt === 'Absent'
                                ? 'bg-[#B91C1C] text-white'
                                : 'bg-[#1E3A5F] text-white';
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => markAttendance(student.id, date, opt, draftNote.trim() || undefined)}
                                className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                                  active ? activeStyle : 'text-[#475569] hover:text-[#0F172A] hover:bg-white'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <StatusText label={currentStatus ?? 'Not recorded'} tone={statusTone} />
                      )}
                    </td>
                    <td className="py-3 px-4 min-w-[200px]">
                      {canEdit ? (
                        <input
                          type="text"
                          value={draftNote}
                          onChange={(e) => setNoteDrafts({ ...noteDrafts, [student.id]: e.target.value })}
                          onBlur={() => {
                            if (currentStatus && draftNote !== (record?.note ?? '')) {
                              markAttendance(student.id, date, currentStatus, draftNote.trim() || undefined);
                            }
                          }}
                          placeholder="Add optional note…"
                          className="w-full px-2.5 py-1 text-xs bg-white border border-[#E2E8F0] rounded focus:outline-none focus:border-[#1E3A5F]"
                        />
                      ) : (
                        <span className="text-xs text-[#475569]">{record?.note || '—'}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-[#64748B] whitespace-nowrap">
                      {record?.recordedBy ?? '—'}
                    </td>
                  </tr>
                );
              })}
              {recordsForDate.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-[#64748B]">
                    No active students enrolled in this section yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historical Attendance Summary per Student */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-semibold text-[#0F172A]">Cumulative Attendance History</h2>
          <p className="text-xs text-[#64748B] mt-0.5">All recorded school days to date</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                <th className="py-2.5 px-4">Student</th>
                <th className="py-2.5 px-4 text-right">Present</th>
                <th className="py-2.5 px-4 text-right">Late</th>
                <th className="py-2.5 px-4 text-right">Absent</th>
                <th className="py-2.5 px-4 text-right">Excused</th>
                <th className="py-2.5 px-4 text-right">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {visibleStudents.map((s) => {
                const rows = state.attendance.filter((a) => a.studentId === s.id);
                const p = rows.filter((a) => a.status === 'Present').length;
                const l = rows.filter((a) => a.status === 'Late').length;
                const ab = rows.filter((a) => a.status === 'Absent').length;
                const ex = rows.filter((a) => a.status === 'Excused').length;
                const pct = rows.length > 0 ? Math.round(((p + l + ex) / rows.length) * 100) : 100;
                return (
                  <tr key={s.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 px-4 font-medium text-[#0F172A]">
                      {s.firstName} {s.lastName}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#15803D]">{p}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#B45309]">{l}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#B91C1C]">{ab}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#475569]">{ex}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A]">
                      {pct}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
