import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { ROLE_PROFILES } from '../rbac';
import { TODAY } from '../seedData';
import { useSchool } from '../store';
import { LessonPlan, Student, Term } from '../types';
import {
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  labelClass,
  Modal,
  PageHeader,
  SegmentedTabs,
  StatusText,
} from './ui';

export function TeacherPortalView() {
  const {
    state,
    can,
    saveLessonPlan,
    deleteLessonPlan,
    addAssignment,
    syncAssignmentToGradebook,
    toggleStudentSubmission,
    deleteAssignment,
  } = useSchool();

  const canViewLessons = can('lesson_plans', 'view');
  const canEditLessons = can('lesson_plans', 'create');
  const canCreateAssignment = can('assignments', 'create');
  const canSubmitAsStudent = state.activeRole === 'student' && can('assignments', 'process');

  const [tab, setTab] = useState<'lessons' | 'assignments'>(canViewLessons ? 'lessons' : 'assignments');
  const [planOpen, setPlanOpen] = useState(false);
  const [asgOpen, setAsgOpen] = useState(false);

  const [planForm, setPlanForm] = useState({
    courseId: state.courses[0]?.id ?? 'crs-1',
    title: '',
    unit: '',
    date: TODAY,
    durationMinutes: 55,
    objectives: '',
    materials: '',
    status: 'Published' as LessonPlan['status'],
  });

  const [asgForm, setAsgForm] = useState({
    courseId: state.courses[0]?.id ?? 'crs-1',
    section: '10-A' as Student['section'],
    term: 'Term 2' as Term,
    title: '',
    instructions: '',
    dueDate: '2027-01-05',
    maxPoints: 50,
  });

  const activeStudentId = ROLE_PROFILES.student.linkedStudentIds?.[0] ?? 'stu-1';

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planForm.title.trim()) return;
    saveLessonPlan({
      ...planForm,
      durationMinutes: Number(planForm.durationMinutes) || 55,
      teacher: ROLE_PROFILES[state.activeRole].displayName,
    });
    setPlanForm({ ...planForm, title: '', unit: '', objectives: '', materials: '' });
    setPlanOpen(false);
  };

  const handleAddAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgForm.title.trim()) return;
    addAssignment({
      ...asgForm,
      maxPoints: Number(asgForm.maxPoints) || 50,
    });
    setAsgForm({ ...asgForm, title: '', instructions: '' });
    setAsgOpen(false);
  };

  const visibleAssignments =
    state.activeRole === 'student' || state.activeRole === 'parent'
      ? state.assignments.filter((a) => {
          const allowedSections = state.students
            .filter((s) => (ROLE_PROFILES[state.activeRole].linkedStudentIds ?? []).includes(s.id))
            .map((s) => s.section);
          return allowedSections.includes(a.section);
        })
      : state.assignments;

  return (
    <div className="space-y-6">
      <PageHeader
        title={canViewLessons ? 'Teacher Portal' : 'Course Assignments'}
        subtitle={
          canViewLessons
            ? 'Author structured lesson plans, publish assignments, track submissions, and sync columns directly to the Gradebook.'
            : 'Review assigned coursework, due dates, and submission status.'
        }
        action={
          <div className="flex items-center gap-2">
            {canEditLessons && tab === 'lessons' && (
              <button type="button" onClick={() => setPlanOpen(true)} className={btnPrimaryClass}>
                <Plus className="w-4 h-4" />
                New Lesson Plan
              </button>
            )}
            {canCreateAssignment && tab === 'assignments' && (
              <button type="button" onClick={() => setAsgOpen(true)} className={btnPrimaryClass}>
                <Plus className="w-4 h-4" />
                New Assignment
              </button>
            )}
          </div>
        }
      />

      {canViewLessons && (
        <SegmentedTabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'lessons', label: 'Lesson Plans', count: state.lessonPlans.length },
            { id: 'assignments', label: 'Assignments', count: visibleAssignments.length },
          ]}
        />
      )}

      {/* Lesson Plans List */}
      {tab === 'lessons' && canViewLessons ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {state.lessonPlans.map((plan) => {
            const course = state.courses.find((c) => c.id === plan.courseId);
            const tone =
              plan.status === 'Completed'
                ? 'positive'
                : plan.status === 'Published'
                ? 'info'
                : 'warning';
            return (
              <article key={plan.id} className="bg-white border border-[#E2E8F0] rounded-lg p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#64748B]">
                      {course?.code} · {plan.unit} · <span className="font-mono">{plan.date}</span>
                    </span>
                    <StatusText label={plan.status} tone={tone} />
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-[#0F172A]">{plan.title}</h3>
                  <p className="mt-2 text-sm text-[#475569] leading-relaxed">{plan.objectives}</p>
                  <p className="mt-3 text-xs text-[#64748B]">
                    Materials: <span className="text-[#334155]">{plan.materials}</span>
                  </p>
                </div>
                <div className="pt-4 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                  <span className="text-[#64748B]">
                    {plan.teacher} · <span className="font-mono">{plan.durationMinutes} min</span>
                  </span>
                  {canEditLessons && (
                    <div className="flex items-center gap-2">
                      <select
                        value={plan.status}
                        onChange={(e) =>
                          saveLessonPlan({ ...plan, status: e.target.value as LessonPlan['status'] })
                        }
                        className="px-2 py-1 text-xs border border-[#CBD5E1] rounded bg-white text-[#334155]"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Published">Published</option>
                        <option value="Completed">Completed</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteLessonPlan(plan.id)}
                        className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded hover:bg-[#FEF2F2]"
                        aria-label={`Delete ${plan.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Assignments List */
        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                  <th className="py-3 px-4">Assignment</th>
                  <th className="py-3 px-4">Course / Section</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Points</th>
                  <th className="py-3 px-4 text-right">Submissions</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {visibleAssignments.map((asg) => {
                  const course = state.courses.find((c) => c.id === asg.courseId);
                  const submitted = asg.submittedStudentIds.includes(activeStudentId);
                  return (
                    <tr key={asg.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 max-w-[300px]">
                        <p className="font-medium text-[#0F172A]">{asg.title}</p>
                        <p className="text-xs text-[#64748B] truncate mt-0.5">{asg.instructions}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#475569] whitespace-nowrap">
                        {course?.code} · {asg.section}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#0F172A] whitespace-nowrap">
                        {asg.dueDate}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#0F172A]">
                        {asg.maxPoints}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#475569]">
                        {asg.submittedStudentIds.length}/{asg.totalStudents}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {canSubmitAsStudent && (
                            <button
                              type="button"
                              onClick={() => toggleStudentSubmission(asg.id, activeStudentId)}
                              className={`px-2.5 py-1.5 text-xs font-medium rounded inline-flex items-center gap-1 ${
                                submitted
                                  ? 'bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]'
                                  : 'bg-[#1E3A5F] text-white hover:bg-[#162C47]'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {submitted ? 'Submitted' : 'Mark Turned In'}
                            </button>
                          )}
                          {canCreateAssignment && !asg.syncedAssessmentId && (
                            <button
                              type="button"
                              onClick={() => syncAssignmentToGradebook(asg.id)}
                              className="px-2.5 py-1.5 text-xs font-medium text-[#1E3A5F] border border-[#CBD5E1] rounded hover:bg-white inline-flex items-center gap-1"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              Sync Gradebook
                            </button>
                          )}
                          {asg.syncedAssessmentId && canCreateAssignment && (
                            <span className="text-xs font-medium text-[#15803D] px-2">Synced</span>
                          )}
                          {canCreateAssignment && (
                            <button
                              type="button"
                              onClick={() => deleteAssignment(asg.id)}
                              aria-label={`Delete ${asg.title}`}
                              className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded hover:bg-[#FEF2F2]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Lesson Plan Modal */}
      <Modal open={planOpen} title="Create Lesson Plan" onClose={() => setPlanOpen(false)}>
        <form onSubmit={handleSavePlan} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Course</label>
              <select
                className={inputClass}
                value={planForm.courseId}
                onChange={(e) => setPlanForm({ ...planForm, courseId: e.target.value })}
              >
                {state.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Date</label>
              <input
                type="date"
                className={inputClass}
                value={planForm.date}
                onChange={(e) => setPlanForm({ ...planForm, date: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Lesson Title *</label>
            <input
              required
              className={inputClass}
              value={planForm.title}
              onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })}
              placeholder="Matrices & Linear Transformations"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Unit</label>
              <input
                className={inputClass}
                value={planForm.unit}
                onChange={(e) => setPlanForm({ ...planForm, unit: e.target.value })}
                placeholder="Unit 5 · Linear Algebra"
              />
            </div>
            <div>
              <label className={labelClass}>Duration (Minutes)</label>
              <input
                type="number"
                className={inputClass}
                value={planForm.durationMinutes}
                onChange={(e) => setPlanForm({ ...planForm, durationMinutes: Number(e.target.value) })}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Learning Objectives</label>
            <textarea
              rows={3}
              className={inputClass}
              value={planForm.objectives}
              onChange={(e) => setPlanForm({ ...planForm, objectives: e.target.value })}
              placeholder="Describe what students will understand and demonstrate…"
            />
          </div>
          <div>
            <label className={labelClass}>Materials Required</label>
            <input
              className={inputClass}
              value={planForm.materials}
              onChange={(e) => setPlanForm({ ...planForm, materials: e.target.value })}
              placeholder="Grid handouts, projector slides"
            />
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setPlanOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Save Lesson Plan
            </button>
          </div>
        </form>
      </Modal>

      {/* New Assignment Modal */}
      <Modal
        open={asgOpen}
        title="Publish New Assignment"
        subtitle="Alerts enrolled students and parents via in-app notification and email."
        onClose={() => setAsgOpen(false)}
      >
        <form onSubmit={handleAddAssignment} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Course</label>
              <select
                className={inputClass}
                value={asgForm.courseId}
                onChange={(e) => {
                  const crs = state.courses.find((c) => c.id === e.target.value);
                  setAsgForm({
                    ...asgForm,
                    courseId: e.target.value,
                    section: crs?.section ?? asgForm.section,
                  });
                }}
              >
                {state.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.name} ({c.section})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Term</label>
              <select
                className={inputClass}
                value={asgForm.term}
                onChange={(e) => setAsgForm({ ...asgForm, term: e.target.value as Term })}
              >
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Term 3">Term 3</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Assignment Title *</label>
            <input
              required
              className={inputClass}
              value={asgForm.title}
              onChange={(e) => setAsgForm({ ...asgForm, title: e.target.value })}
              placeholder="Problem Set 13: Vector Addition"
            />
          </div>
          <div>
            <label className={labelClass}>Instructions</label>
            <textarea
              rows={3}
              className={inputClass}
              value={asgForm.instructions}
              onChange={(e) => setAsgForm({ ...asgForm, instructions: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Due Date</label>
              <input
                type="date"
                className={inputClass}
                value={asgForm.dueDate}
                onChange={(e) => setAsgForm({ ...asgForm, dueDate: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Max Points</label>
              <input
                type="number"
                min={1}
                className={inputClass}
                value={asgForm.maxPoints}
                onChange={(e) => setAsgForm({ ...asgForm, maxPoints: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setAsgOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Publish Assignment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
