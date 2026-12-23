import React, { useMemo, useState } from 'react';
import { Plus, Send } from 'lucide-react';
import { canAccessStudent, getScopedStudents, ROLE_SHORT_LABELS } from '../rbac';
import { useSchool } from '../store';
import {
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  labelClass,
  Modal,
  PageHeader,
} from './ui';

export function MessagingView() {
  const { state, createThread, sendMessage, markThreadRead } = useSchool();
  const scopedStudents = useMemo(
    () => getScopedStudents(state.students, state.activeRole),
    [state.students, state.activeRole]
  );

  const visibleThreads = useMemo(() => {
    const role = state.activeRole;
    if (role === 'parent' || role === 'student') {
      return state.threads.filter((t) => canAccessStudent(t.studentId, role));
    }
    return state.threads;
  }, [state.threads, state.activeRole]);

  const [activeThreadId, setActiveThreadId] = useState<string>(visibleThreads[0]?.id ?? '');
  const [reply, setReply] = useState('');
  const [newOpen, setNewOpen] = useState(false);

  const [form, setForm] = useState({
    studentId: scopedStudents[0]?.id ?? 'stu-1',
    teacherName: 'David Mercer',
    subject: '',
    body: '',
  });

  const activeThread =
    visibleThreads.find((t) => t.id === activeThreadId) ?? visibleThreads[0] ?? null;

  const isUnread = (t: typeof visibleThreads[number]) => {
    if (state.activeRole === 'parent') return t.unreadForParent;
    if (state.activeRole === 'student') return t.unreadForStudent;
    return t.unreadForTeacher;
  };

  const handleSelectThread = (id: string) => {
    setActiveThreadId(id);
    markThreadRead(id);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !reply.trim()) return;
    sendMessage(activeThread.id, reply.trim());
    setReply('');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.body.trim()) return;
    createThread(form.studentId, form.subject.trim(), form.body.trim(), form.teacherName);
    setForm({ ...form, subject: '', body: '' });
    setNewOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Parent–Teacher Messaging"
        subtitle="Direct threaded communication with automatic in-app and email notifications for every new reply."
        action={
          <button type="button" onClick={() => setNewOpen(true)} className={btnPrimaryClass}>
            <Plus className="w-4 h-4" />
            New Message
          </button>
        }
      />

      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        {/* Left Thread List */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E2E8F0] flex flex-col">
          <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
            Conversations ({visibleThreads.length})
          </div>
          <div className="divide-y divide-[#E2E8F0] overflow-y-auto flex-1">
            {visibleThreads.map((t) => {
              const student = state.students.find((s) => s.id === t.studentId);
              const selected = activeThread?.id === t.id;
              const unread = isUnread(t);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectThread(t.id)}
                  className={`w-full text-left px-4 py-3.5 transition-colors ${
                    selected ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#1E3A5F] truncate">
                      {student ? `${student.firstName} ${student.lastName}` : 'Student'}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#64748B] shrink-0">
                      {t.updatedAt.slice(5)}
                    </span>
                  </div>
                  <p className={`mt-1 text-sm truncate ${unread ? 'font-semibold text-[#0F172A]' : 'font-medium text-[#334155]'}`}>
                    {t.subject}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] truncate">
                    {t.parentName} · {t.teacherName}
                    {unread ? ' · Unread' : ''}
                  </p>
                </button>
              );
            })}
            {visibleThreads.length === 0 && (
              <p className="px-4 py-10 text-center text-xs text-[#64748B]">
                No conversations yet. Start a message thread to reach faculty or parents.
              </p>
            )}
          </div>
        </aside>

        {/* Right Conversation Pane */}
        <section className="lg:col-span-8 flex flex-col">
          {activeThread ? (
            <>
              <div className="px-6 py-4 border-b border-[#E2E8F0]">
                <h2 className="text-base font-semibold text-[#0F172A]">{activeThread.subject}</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Teacher: {activeThread.teacherName} · Guardian: {activeThread.parentName} ({activeThread.parentEmail})
                </p>
              </div>

              <div className="flex-1 p-6 space-y-4 overflow-y-auto bg-[#F8FAFC]/50 max-h-[400px]">
                {activeThread.messages.map((msg) => {
                  const isMine = msg.senderRole === state.activeRole;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-2 text-[11px] text-[#64748B] mb-1">
                        <span className="font-medium text-[#334155]">{msg.senderName}</span>
                        <span>({ROLE_SHORT_LABELS[msg.senderRole]})</span>
                        <span>·</span>
                        <span className="font-mono tabular-nums">{msg.timestamp}</span>
                      </div>
                      <div
                        className={`max-w-[80%] px-4 py-2.5 rounded-lg text-sm leading-relaxed border ${
                          isMine
                            ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                            : 'bg-white text-[#0F172A] border-[#E2E8F0]'
                        }`}
                      >
                        {msg.body}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSend} className="p-4 border-t border-[#E2E8F0] bg-white flex items-center gap-2.5">
                <input
                  type="text"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Write a reply (sends portal & email notification)…"
                  className={inputClass}
                />
                <button type="submit" disabled={!reply.trim()} className={btnPrimaryClass}>
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-10 text-sm text-[#64748B]">
              Select a conversation or start a new message thread.
            </div>
          )}
        </section>
      </div>

      {/* New Message Modal */}
      <Modal
        open={newOpen}
        title="Start New Conversation"
        subtitle="Recipient receives both an in-app alert and an email notification copy."
        onClose={() => setNewOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Regarding Student</label>
              <select
                className={inputClass}
                value={form.studentId}
                onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              >
                {scopedStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.section})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Faculty Contact</label>
              <select
                className={inputClass}
                value={form.teacherName}
                onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
              >
                <option value="David Mercer">David Mercer (Math)</option>
                <option value="Patricia Cole">Patricia Cole (Literature)</option>
                <option value="Dr. Omar Hassan">Dr. Omar Hassan (Chemistry)</option>
                <option value="Rachel Kim">Rachel Kim (History / Geometry)</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Subject *</label>
            <input
              required
              className={inputClass}
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="Upcoming Parent Conference"
            />
          </div>
          <div>
            <label className={labelClass}>Message *</label>
            <textarea
              rows={4}
              required
              className={inputClass}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="Write your message…"
            />
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setNewOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Send Message
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
