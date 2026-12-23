import React, { useMemo, useState } from 'react';
import { Check, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { computeStudentGPA, useSchool } from '../store';
import { EnrollmentStatus, NavSection, Student } from '../types';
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

export function RegistrarView({
  onOpenReportCard,
}: {
  onOpenReportCard: (studentId: string) => void;
  onNavigate?: (section: NavSection) => void;
}) {
  const { state, can, addStudent, updateStudent, deleteStudent } = useSchool();
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'All' | Student['gradeLevel']>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | EnrollmentStatus>('All');
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    gradeLevel: 'Grade 10' as Student['gradeLevel'],
    section: '10-A' as Student['section'],
    dateOfBirth: '2010-05-14',
    email: '',
    guardianName: '',
    guardianEmail: '',
    guardianPhone: '',
    address: '',
    advisor: 'David Mercer',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.students.filter((s) => {
      if (gradeFilter !== 'All' && s.gradeLevel !== gradeFilter) return false;
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
        s.studentNumber.toLowerCase().includes(q) ||
        s.guardianName.toLowerCase().includes(q) ||
        s.section.toLowerCase().includes(q)
      );
    });
  }, [state.students, search, gradeFilter, statusFilter]);

  const selectedStudent = state.students.find((s) => s.id === selectedStudentId) ?? null;

  const canCreate = can('registrar', 'create');
  const canEdit = can('registrar', 'edit');
  const canDelete = can('registrar', 'delete');

  const handleEnrollSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim() || !form.guardianName.trim()) return;
    addStudent({
      ...form,
      email:
        form.email.trim() ||
        `${form.firstName.toLowerCase()}.${form.lastName.toLowerCase()}@students.eskwelacloud.edu`,
      guardianEmail: form.guardianEmail.trim() || `${form.guardianName.toLowerCase().replace(/\s+/g, '.')}@familymail.org`,
      status: 'Active',
      docs: { birthCertificate: true, immunization: false, priorTranscript: false, emergencyForm: true },
    });
    setForm({
      firstName: '',
      lastName: '',
      gradeLevel: 'Grade 10',
      section: '10-A',
      dateOfBirth: '2010-05-14',
      email: '',
      guardianName: '',
      guardianEmail: '',
      guardianPhone: '',
      address: '',
      advisor: 'David Mercer',
    });
    setEnrollOpen(false);
  };

  const incompleteDocsCount = state.students.filter(
    (s) => !Object.values(s.docs).every(Boolean)
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Registrar Office"
        subtitle="Manage student admissions, enrollment records, grade promotions, and compliance document checklists."
        action={
          canCreate && (
            <button type="button" onClick={() => setEnrollOpen(true)} className={btnPrimaryClass}>
              <Plus className="w-4 h-4" />
              Enroll Student
            </button>
          )
        }
      />

      {/* Flat Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E8F0] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
        <div className="p-4">
          <p className="text-xs text-[#64748B]">Total Records</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">{state.students.length}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#64748B]">Active Standing</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#15803D]">
            {state.students.filter((s) => s.status === 'Active').length}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#64748B]">Academic Probation</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#B45309]">
            {state.students.filter((s) => s.status === 'Probation').length}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#64748B]">Pending Documents</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#B91C1C]">{incompleteDocsCount}</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, ID, section, or guardian…"
            className={`${inputClass} pl-9`}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedTabs
            value={statusFilter}
            onChange={setStatusFilter}
            tabs={[
              { id: 'All', label: 'All Status' },
              { id: 'Active', label: 'Active' },
              { id: 'Probation', label: 'Probation' },
              { id: 'Transferred', label: 'Transferred' },
            ]}
          />
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value as 'All' | Student['gradeLevel'])}
            className="px-3 py-2 text-xs font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:border-[#1E3A5F]"
          >
            <option value="All">All Grades</option>
            <option value="Grade 9">Grade 9</option>
            <option value="Grade 10">Grade 10</option>
            <option value="Grade 11">Grade 11</option>
            <option value="Grade 12">Grade 12</option>
          </select>
        </div>
      </div>

      {/* Student Directory Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                <th className="py-3 px-4">Student ID</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Grade / Section</th>
                <th className="py-3 px-4">Guardian</th>
                <th className="py-3 px-4 text-right">Term 2 GPA</th>
                <th className="py-3 px-4">Docs</th>
                <th className="py-3 px-4">Standing</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {filtered.map((student) => {
                const gpaInfo = computeStudentGPA(student, 'Term 2', state.courses, state.assessments, state.grades);
                const docsDone = Object.values(student.docs).filter(Boolean).length;
                const tone =
                  student.status === 'Active'
                    ? 'positive'
                    : student.status === 'Probation'
                    ? 'warning'
                    : student.status === 'Transferred'
                    ? 'neutral'
                    : 'info';
                return (
                  <tr key={student.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#475569] whitespace-nowrap">
                      {student.studentNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#0F172A]">{student.firstName} {student.lastName}</p>
                      <p className="text-xs text-[#64748B]">{student.email}</p>
                    </td>
                    <td className="py-3 px-4 text-[#334155] whitespace-nowrap">
                      {student.gradeLevel} · {student.section}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-[#0F172A] text-sm">{student.guardianName}</p>
                      <p className="text-xs text-[#64748B]">{student.guardianPhone}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#0F172A]">
                      {gpaInfo.credits > 0 ? gpaInfo.gpa.toFixed(2) : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums">
                      <span className={docsDone === 4 ? 'text-[#15803D]' : 'text-[#B45309]'}>
                        {docsDone}/4 complete
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <StatusText label={student.status} tone={tone} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedStudentId(student.id)}
                          className="px-2.5 py-1.5 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded hover:bg-white inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Record
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => deleteStudent(student.id)}
                            aria-label={`Remove ${student.firstName} ${student.lastName}`}
                            className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded hover:bg-[#FEF2F2] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-[#64748B]">
                    No student records match your current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Enroll Student Modal */}
      <Modal
        open={enrollOpen}
        title="Enroll New Student"
        subtitle="Generates an official student ID and sends a welcome email notification to the guardian."
        onClose={() => setEnrollOpen(false)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleEnrollSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>First Name *</label>
              <input
                required
                className={inputClass}
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                placeholder="Daniel"
              />
            </div>
            <div>
              <label className={labelClass}>Last Name *</label>
              <input
                required
                className={inputClass}
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                placeholder="Cho"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Grade Level</label>
              <select
                className={inputClass}
                value={form.gradeLevel}
                onChange={(e) => setForm({ ...form, gradeLevel: e.target.value as Student['gradeLevel'] })}
              >
                <option value="Grade 9">Grade 9</option>
                <option value="Grade 10">Grade 10</option>
                <option value="Grade 11">Grade 11</option>
                <option value="Grade 12">Grade 12</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Section</label>
              <select
                className={inputClass}
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value as Student['section'] })}
              >
                <option value="9-A">9-A</option>
                <option value="10-A">10-A</option>
                <option value="10-B">10-B</option>
                <option value="11-A">11-A</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Date of Birth</label>
              <input
                type="date"
                className={inputClass}
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Guardian Full Name *</label>
              <input
                required
                className={inputClass}
                value={form.guardianName}
                onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                placeholder="Grace Cho"
              />
            </div>
            <div>
              <label className={labelClass}>Guardian Email</label>
              <input
                type="email"
                className={inputClass}
                value={form.guardianEmail}
                onChange={(e) => setForm({ ...form, guardianEmail: e.target.value })}
                placeholder="grace.cho@familymail.org"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Guardian Phone</label>
              <input
                className={inputClass}
                value={form.guardianPhone}
                onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                placeholder="(503) 555-0199"
              />
            </div>
            <div>
              <label className={labelClass}>Faculty Advisor</label>
              <input
                className={inputClass}
                value={form.advisor}
                onChange={(e) => setForm({ ...form, advisor: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Home Address</label>
            <input
              className={inputClass}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="820 Oakridge Ave, Portland, OR"
            />
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setEnrollOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Confirm Enrollment
            </button>
          </div>
        </form>
      </Modal>

      {/* Student Official Record Modal */}
      <Modal
        open={Boolean(selectedStudent)}
        title={selectedStudent ? `${selectedStudent.firstName} ${selectedStudent.lastName}` : ''}
        subtitle={
          selectedStudent
            ? `${selectedStudent.studentNumber} · ${selectedStudent.gradeLevel} (${selectedStudent.section}) · Enrolled ${selectedStudent.enrolledDate}`
            : ''
        }
        onClose={() => setSelectedStudentId(null)}
        maxWidth="max-w-xl"
      >
        {selectedStudent && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#64748B]">Guardian</p>
                <p className="font-medium text-[#0F172A] mt-0.5">{selectedStudent.guardianName}</p>
                <p className="text-xs text-[#64748B]">{selectedStudent.guardianEmail}</p>
                <p className="text-xs text-[#64748B]">{selectedStudent.guardianPhone}</p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Advisor & Address</p>
                <p className="font-medium text-[#0F172A] mt-0.5">{selectedStudent.advisor}</p>
                <p className="text-xs text-[#64748B] mt-0.5">{selectedStudent.address || 'Address on file'}</p>
              </div>
            </div>

            {canEdit && (
              <div className="pt-4 border-t border-[#E2E8F0] grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Enrollment Standing</label>
                  <select
                    className={inputClass}
                    value={selectedStudent.status}
                    onChange={(e) =>
                      updateStudent(selectedStudent.id, { status: e.target.value as EnrollmentStatus })
                    }
                  >
                    <option value="Active">Active</option>
                    <option value="Probation">Probation</option>
                    <option value="Transferred">Transferred</option>
                    <option value="Graduated">Graduated</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Grade Level Promotion</label>
                  <select
                    className={inputClass}
                    value={selectedStudent.gradeLevel}
                    onChange={(e) =>
                      updateStudent(selectedStudent.id, {
                        gradeLevel: e.target.value as Student['gradeLevel'],
                      })
                    }
                  >
                    <option value="Grade 9">Grade 9</option>
                    <option value="Grade 10">Grade 10</option>
                    <option value="Grade 11">Grade 11</option>
                    <option value="Grade 12">Grade 12</option>
                  </select>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[#E2E8F0]">
              <p className="text-xs font-medium text-[#475569] mb-2.5">Registrar Compliance Checklist</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    ['birthCertificate', 'Birth Certificate'],
                    ['immunization', 'Immunization Record'],
                    ['priorTranscript', 'Prior Transcript'],
                    ['emergencyForm', 'Emergency Contact Form'],
                  ] as const
                ).map(([key, label]) => {
                  const checked = selectedStudent.docs[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={!canEdit}
                      onClick={() =>
                        updateStudent(selectedStudent.id, {
                          docs: { ...selectedStudent.docs, [key]: !checked },
                        })
                      }
                      className={`flex items-center justify-between px-3 py-2.5 rounded-md border text-xs font-medium transition-colors text-left ${
                        checked
                          ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
                      } ${!canEdit ? 'cursor-default' : 'hover:border-[#94A3B8]'}`}
                    >
                      <span>{label}</span>
                      {checked ? <Check className="w-3.5 h-3.5" /> : <span className="text-[#94A3B8]">Missing</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const id = selectedStudent.id;
                  setSelectedStudentId(null);
                  onOpenReportCard(id);
                }}
                className={btnSecondaryClass}
              >
                Open Report Card
              </button>
              <button
                type="button"
                onClick={() => setSelectedStudentId(null)}
                className={btnPrimaryClass}
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
