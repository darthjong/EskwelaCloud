import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { getScopedStudents } from '../rbac';
import { TODAY } from '../seedData';
import { computeCourseAverage, computeLetterGrade, useSchool } from '../store';
import { Assessment, Term } from '../types';
import {
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  labelClass,
  Modal,
  PageHeader,
  SegmentedTabs,
} from './ui';

export function GradebookView() {
  const { state, can, addAssessment, setGradeScore } = useSchool();
  const [term, setTerm] = useState<Term>('Term 2');
  const [courseId, setCourseId] = useState(state.courses[0]?.id ?? 'crs-1');
  const [newOpen, setNewOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'Quiz' as Assessment['category'],
    maxPoints: 100,
    weight: 25,
    date: TODAY,
  });

  const canCreate = can('gradebook', 'create');
  const canEdit = can('gradebook', 'edit');

  const scopedStudents = useMemo(
    () => getScopedStudents(state.students, state.activeRole),
    [state.students, state.activeRole]
  );

  // If parent/student, restrict visible courses to those matching their children's sections
  const availableCourses = useMemo(() => {
    const allowedSections = new Set(scopedStudents.map((s) => s.section));
    return state.courses.filter((c) => allowedSections.has(c.section));
  }, [state.courses, scopedStudents]);

  const activeCourse = availableCourses.find((c) => c.id === courseId) ?? availableCourses[0];
  const courseStudents = activeCourse
    ? scopedStudents.filter((s) => s.section === activeCourse.section && s.status !== 'Transferred')
    : [];
  const assessments = activeCourse
    ? state.assessments.filter((a) => a.courseId === activeCourse.id && a.term === term)
    : [];

  const handleAddAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse || !form.title.trim()) return;
    addAssessment({
      courseId: activeCourse.id,
      term,
      title: form.title.trim(),
      category: form.category,
      maxPoints: Number(form.maxPoints) || 100,
      weight: Number(form.weight) || 20,
      date: form.date,
    });
    setForm({ title: '', category: 'Quiz', maxPoints: 100, weight: 25, date: TODAY });
    setNewOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Grade Tracking & Gradebook"
        subtitle={
          canEdit
            ? 'Weighted term gradebook. Posting or updating a score immediately dispatches an in-app and email alert to parents and students.'
            : 'Read-only view of weighted assessment scores and calculated term averages.'
        }
        action={
          canCreate && activeCourse ? (
            <button type="button" onClick={() => setNewOpen(true)} className={btnPrimaryClass}>
              <Plus className="w-4 h-4" />
              Add Assessment
            </button>
          ) : undefined
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={activeCourse?.id ?? ''}
            onChange={(e) => setCourseId(e.target.value)}
            className="px-3 py-2 text-sm font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#1E3A5F]"
          >
            {availableCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name} ({c.section})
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

        {activeCourse && (
          <p className="text-xs text-[#64748B]">
            Instructor: <span className="font-medium text-[#0F172A]">{activeCourse.teacher}</span> ·{' '}
            <span className="font-mono tabular-nums">{activeCourse.credits.toFixed(1)}</span> credits
          </p>
        )}
      </div>

      {/* Interactive Matrix Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                <th className="py-3 px-4 min-w-[200px]">Student</th>
                {assessments.map((asm) => (
                  <th key={asm.id} className="py-3 px-3 text-right min-w-[140px]">
                    <p className="text-[#0F172A] font-medium truncate max-w-[160px] ml-auto">{asm.title}</p>
                    <p className="text-[11px] font-mono tabular-nums text-[#64748B] font-normal mt-0.5">
                      {asm.category} · /{asm.maxPoints} · {asm.weight}% wt
                    </p>
                  </th>
                ))}
                <th className="py-3 px-4 text-right min-w-[120px] bg-[#F1F5F9]/60">Weighted Avg</th>
                <th className="py-3 px-4 text-right min-w-[80px] bg-[#F1F5F9]/60">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {courseStudents.map((student) => {
                const avg = activeCourse
                  ? computeCourseAverage(student.id, activeCourse.id, term, state.assessments, state.grades)
                  : null;
                const letter = computeLetterGrade(avg);
                return (
                  <tr key={student.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#0F172A]">
                        {student.firstName} {student.lastName}
                      </p>
                      <p className="text-xs font-mono text-[#64748B]">{student.studentNumber}</p>
                    </td>
                    {assessments.map((asm) => {
                      const entry = state.grades.find(
                        (g) => g.studentId === student.id && g.assessmentId === asm.id
                      );
                      return (
                        <td key={asm.id} className="py-2.5 px-3 text-right">
                          {canEdit ? (
                            <input
                              type="number"
                              min={0}
                              max={asm.maxPoints}
                              defaultValue={entry?.score ?? ''}
                              key={`${student.id}-${asm.id}-${entry?.score ?? 'empty'}`}
                              onBlur={(e) => {
                                const raw = e.target.value.trim();
                                if (raw === '') return;
                                const num = Number(raw);
                                if (!Number.isNaN(num) && num !== entry?.score) {
                                  setGradeScore(student.id, asm.id, num);
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  (e.target as HTMLInputElement).blur();
                                }
                              }}
                              placeholder="—"
                              className="w-20 ml-auto px-2 py-1 text-right font-mono text-sm tabular-nums bg-white border border-[#CBD5E1] rounded focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                            />
                          ) : (
                            <span className="font-mono tabular-nums text-[#0F172A]">
                              {entry ? `${entry.score}/${asm.maxPoints}` : '—'}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A] bg-[#F8FAFC]/60">
                      {avg !== null ? `${avg.toFixed(1)}%` : '—'}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold bg-[#F8FAFC]/60 ${
                        avg === null
                          ? 'text-[#94A3B8]'
                          : avg >= 80
                          ? 'text-[#15803D]'
                          : avg >= 70
                          ? 'text-[#B45309]'
                          : 'text-[#B91C1C]'
                      }`}
                    >
                      {letter}
                    </td>
                  </tr>
                );
              })}
              {courseStudents.length === 0 && (
                <tr>
                  <td colSpan={assessments.length + 3} className="py-10 text-center text-sm text-[#64748B]">
                    No students assigned to this course section.
                  </td>
                </tr>
              )}
              {assessments.length === 0 && courseStudents.length > 0 && (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-xs text-[#64748B]">
                    No assessments recorded for {term}. Add one to start tracking grades.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Assessment Modal */}
      <Modal
        open={newOpen}
        title="Add Graded Assessment"
        subtitle={activeCourse ? `${activeCourse.code} · ${activeCourse.name} · ${term}` : ''}
        onClose={() => setNewOpen(false)}
      >
        <form onSubmit={handleAddAssessment} className="space-y-4">
          <div>
            <label className={labelClass}>Assessment Title *</label>
            <input
              required
              className={inputClass}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Functions Unit Final"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Category</label>
              <select
                className={inputClass}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as Assessment['category'] })}
              >
                <option value="Exam">Exam</option>
                <option value="Quiz">Quiz</option>
                <option value="Essay">Essay</option>
                <option value="Lab">Lab</option>
                <option value="Project">Project</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Date</label>
              <input
                type="date"
                className={inputClass}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Max Points</label>
              <input
                type="number"
                min={1}
                className={inputClass}
                value={form.maxPoints}
                onChange={(e) => setForm({ ...form, maxPoints: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className={labelClass}>Relative Weight (%)</label>
              <input
                type="number"
                min={1}
                max={100}
                className={inputClass}
                value={form.weight}
                onChange={(e) => setForm({ ...form, weight: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setNewOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Create Column
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
