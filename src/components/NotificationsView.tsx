import React, { useState } from 'react';
import { Check, CheckCheck, Mail, Send } from 'lucide-react';
import { canAccessStudent } from '../rbac';
import { useSchool } from '../store';
import { NavSection, NotificationCategory } from '../types';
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

export function NotificationsView({ onNavigate }: { onNavigate: (section: NavSection) => void }) {
  const {
    state,
    can,
    visibleNotifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    togglePreference,
    sendTestBroadcastAlert,
  } = useSchool();

  const [tab, setTab] = useState<'inapp' | 'email' | 'prefs'>('inapp');
  const [catFilter, setCatFilter] = useState<'all' | NotificationCategory>('all');
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(state.emailLogs[0]?.id ?? null);
  const [sendOpen, setSendOpen] = useState(false);

  const [broadcastForm, setBroadcastForm] = useState({
    category: 'fees' as NotificationCategory,
    studentId: state.students[0]?.id ?? 'stu-1',
    message: 'Reminder: Term 2 tuition installment deadline is December 30, 2026. Please submit payment through the Parent Portal.',
  });

  const filteredAlerts = visibleNotifications.filter(
    (n) => catFilter === 'all' || n.category === catFilter
  );

  // Scope email logs for parent/student to their own addresses
  const visibleEmails = state.emailLogs.filter((em) => {
    if (state.activeRole === 'parent' || state.activeRole === 'student') {
      const allowedStudents = state.students.filter((s) => canAccessStudent(s.id, state.activeRole));
      const allowedAddresses = new Set(
        allowedStudents.flatMap((s) => [s.email.toLowerCase(), s.guardianEmail.toLowerCase()])
      );
      return em.to.some((addr) => allowedAddresses.has(addr.toLowerCase()));
    }
    return true;
  });

  const selectedEmail = visibleEmails.find((e) => e.id === selectedEmailId) ?? visibleEmails[0] ?? null;
  const canSendAlert = can('notifications', 'create') || can('notifications', 'manage');

  const handleSendBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastForm.message.trim()) return;
    sendTestBroadcastAlert(broadcastForm.category, broadcastForm.message.trim(), broadcastForm.studentId);
    setSendOpen(false);
    setTab('email');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications & Email Outbox"
        subtitle="Real-time alerts for unexcused absences, new grade postings, library book due dates, fee deadlines, and direct messages."
        action={
          <div className="flex items-center gap-2">
            {unreadNotificationCount > 0 && (
              <button type="button" onClick={markAllNotificationsRead} className={btnSecondaryClass}>
                <CheckCheck className="w-4 h-4" />
                Mark All Read
              </button>
            )}
            {canSendAlert && (
              <button type="button" onClick={() => setSendOpen(true)} className={btnPrimaryClass}>
                <Send className="w-4 h-4" />
                Send Alert
              </button>
            )}
          </div>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedTabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'inapp', label: 'In-App Alerts', count: filteredAlerts.length },
            { id: 'email', label: 'Email Outbox', count: visibleEmails.length },
            { id: 'prefs', label: 'Preferences' },
          ]}
        />

        {tab === 'inapp' && (
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'all' | NotificationCategory)}
            className="px-3 py-1.5 text-xs font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md"
          >
            <option value="all">All Event Types</option>
            <option value="attendance">Attendance & Absences</option>
            <option value="grades">Grades & Assignments</option>
            <option value="library">Library Due Dates</option>
            <option value="fees">Fee Deadlines & Receipts</option>
            <option value="messages">Direct Messages</option>
          </select>
        )}
      </div>

      {/* In-App Alerts List */}
      {tab === 'inapp' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
          {filteredAlerts.map((n) => {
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
              <div
                key={n.id}
                className={`px-6 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors ${
                  unread ? 'bg-[#F8FAFC]' : 'bg-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <StatusText label={n.category.charAt(0).toUpperCase() + n.category.slice(1)} tone={tone} />
                    <span className="text-[#CBD5E1]">·</span>
                    <span className="font-mono text-[11px] tabular-nums text-[#64748B]">{n.timestamp}</span>
                    {n.emailDispatched && (
                      <>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="text-[#475569] inline-flex items-center gap-1">
                          <Mail className="w-3 h-3" /> Email sent
                        </span>
                      </>
                    )}
                    {unread && (
                      <>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="font-semibold text-[#1E3A5F]">Unread</span>
                      </>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#0F172A]">{n.title}</p>
                  <p className="mt-0.5 text-sm text-[#475569]">{n.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {n.actionSection && n.actionSection !== 'notifications' && (
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        onNavigate(n.actionSection!);
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#1E3A5F] border border-[#CBD5E1] rounded hover:bg-white"
                    >
                      Open
                    </button>
                  )}
                  {unread && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Read
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {filteredAlerts.length === 0 && (
            <p className="px-6 py-10 text-center text-sm text-[#64748B]">No alerts match this filter.</p>
          )}
        </div>
      )}

      {/* Email Outbox Split Viewer */}
      {tab === 'email' && (
        <div className="space-y-3">
          <p className="text-xs text-[#64748B]">
            This outbox logs every parent and student email dispatched by system events locally in your browser (compatible with static Cloudflare Pages hosting without external SMTP credentials).
          </p>
          <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[420px]">
            <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#E2E8F0] divide-y divide-[#E2E8F0] max-h-[500px] overflow-y-auto">
              {visibleEmails.map((em) => {
                const active = selectedEmail?.id === em.id;
                return (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => setSelectedEmailId(em.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors ${
                      active ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <StatusText label={em.category.charAt(0).toUpperCase() + em.category.slice(1)} tone="info" />
                      <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                        {em.sentAt.slice(5)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#0F172A] truncate">{em.subject}</p>
                    <p className="mt-0.5 text-xs text-[#64748B] truncate">To: {em.to.join(', ')}</p>
                  </button>
                );
              })}
              {visibleEmails.length === 0 && (
                <p className="px-4 py-10 text-center text-xs text-[#64748B]">No emails dispatched yet.</p>
              )}
            </div>

            <div className="lg:col-span-7 p-6">
              {selectedEmail ? (
                <div className="space-y-4">
                  <div className="pb-4 border-b border-[#E2E8F0] space-y-1.5 text-sm">
                    <h3 className="text-base font-semibold text-[#0F172A]">{selectedEmail.subject}</h3>
                    <p className="text-xs text-[#64748B]">
                      From: <span className="font-mono text-[#0F172A]">alerts@eskwelacloud.edu</span>
                    </p>
                    <p className="text-xs text-[#64748B]">
                      To: <span className="font-mono text-[#0F172A]">{selectedEmail.to.join(', ')}</span>
                    </p>
                    <p className="text-xs text-[#64748B]">
                      Sent: <span className="font-mono tabular-nums">{selectedEmail.sentAt}</span> · Triggered by{' '}
                      {selectedEmail.triggeredBy} · <StatusText label={selectedEmail.status} tone="positive" />
                    </p>
                  </div>
                  <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-5 text-sm text-[#334155] leading-relaxed">
                    <p className="font-display font-semibold text-[#0F172A] mb-3">EskwelaCloud Notice</p>
                    <p>{selectedEmail.bodyPreview}</p>
                    <p className="mt-4 pt-3 border-t border-[#E2E8F0] text-xs text-[#64748B]">
                      Automated notification from EskwelaCloud School Management System. To adjust delivery channels, visit Notifications → Preferences.
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[#64748B]">Select an email dispatch to preview its content.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delivery Preferences */}
      {tab === 'prefs' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0]">
            <h2 className="text-base font-semibold text-[#0F172A]">Alert Delivery Channels</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Choose which school events deliver real-time in-app banners and email dispatch copies.
            </p>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {Object.values(state.preferences).map((pref) => (
              <div
                key={pref.category}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">{pref.label}</p>
                  <p className="text-xs text-[#64748B] mt-0.5">{pref.description}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => togglePreference(pref.category, 'inApp')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                      pref.inApp
                        ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                        : 'bg-white text-[#64748B] border-[#CBD5E1]'
                    }`}
                  >
                    In-App: {pref.inApp ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePreference(pref.category, 'email')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                      pref.email
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-white text-[#64748B] border-[#CBD5E1]'
                    }`}
                  >
                    Email: {pref.email ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Broadcast Alert Modal */}
      <Modal
        open={sendOpen}
        title="Dispatch Instant Alert"
        subtitle="Immediately pushes an in-app notification and logs a formatted email dispatch."
        onClose={() => setSendOpen(false)}
      >
        <form onSubmit={handleSendBroadcast} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Event Category</label>
              <select
                className={inputClass}
                value={broadcastForm.category}
                onChange={(e) =>
                  setBroadcastForm({ ...broadcastForm, category: e.target.value as NotificationCategory })
                }
              >
                <option value="attendance">Unexcused Absence</option>
                <option value="grades">New Grade Posting</option>
                <option value="library">Library Due Date</option>
                <option value="fees">Fee Payment Deadline</option>
                <option value="system">General Notice</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Recipient Student / Family</label>
              <select
                className={inputClass}
                value={broadcastForm.studentId}
                onChange={(e) => setBroadcastForm({ ...broadcastForm, studentId: e.target.value })}
              >
                {state.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.guardianName})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Alert Message *</label>
            <textarea
              rows={4}
              required
              className={inputClass}
              value={broadcastForm.message}
              onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setSendOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Dispatch Alert & Email
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
