import { useState } from 'react';
import { Check } from 'lucide-react';
import { ACTION_LABELS, ROLE_ORDER, ROLE_PROFILES, ROLE_SHORT_LABELS } from '../rbac';
import { useSchool } from '../store';
import { PermissionAction, UserRole } from '../types';
import { PageHeader, SegmentedTabs } from './ui';

const DISPLAY_ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'process'];

export function RbacView() {
  const { state, toggleRolePermission, setActiveRole } = useSchool();
  const [tab, setTab] = useState<'matrix' | 'audit'>('matrix');
  const [selectedRole, setSelectedRole] = useState<UserRole>('teacher');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Role-Based Access Control"
        subtitle="Configure feature permissions across Admin, Registrar, Teacher, Parent, and Student roles. Changes apply immediately to navigation and actions."
      />

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'matrix', label: 'Permission Matrix' },
          { id: 'audit', label: 'Security Audit Log', count: state.auditLogs.length },
        ]}
      />

      {tab === 'matrix' ? (
        <div className="space-y-5">
          {/* Role Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 bg-white border border-[#E2E8F0] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]">
            {ROLE_ORDER.map((role) => {
              const profile = ROLE_PROFILES[role];
              const active = selectedRole === role;
              const modulesAllowed = state.permissions.filter((p) => p.actions[role].includes('view')).length;
              return (
                <div
                  key={role}
                  className={`p-4 flex flex-col justify-between gap-3 transition-colors ${
                    active ? 'bg-[#EFF6FF]/60' : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedRole(role)}
                    className="text-left"
                  >
                    <p className="text-sm font-semibold text-[#0F172A]">{ROLE_SHORT_LABELS[role]}</p>
                    <p className="text-xs text-[#64748B] mt-0.5 truncate">{profile.displayName}</p>
                    <p className="mt-2 font-mono text-xs tabular-nums text-[#1E3A5F]">
                      {modulesAllowed}/{state.permissions.length} modules
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRole(role)}
                    className="text-xs font-medium text-[#1E3A5F] hover:underline text-left"
                  >
                    Preview as {ROLE_SHORT_LABELS[role]} →
                  </button>
                </div>
              );
            })}
          </div>

          {/* Interactive Action Matrix for Selected Role */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">
                  {ROLE_SHORT_LABELS[selectedRole]} Role Permissions
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {ROLE_PROFILES[selectedRole].scopeSummary}
                </p>
              </div>
              <span className="text-xs text-[#64748B]">Click any cell to grant or revoke</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                    <th className="py-3 px-5 min-w-[240px]">Module / Resource</th>
                    {DISPLAY_ACTIONS.map((act) => (
                      <th key={act} className="py-3 px-3 text-center whitespace-nowrap">
                        {ACTION_LABELS[act]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {state.permissions.map((perm) => (
                    <tr key={perm.resource} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-5">
                        <p className="font-medium text-[#0F172A]">{perm.label}</p>
                        <p className="text-xs text-[#64748B]">{perm.description}</p>
                      </td>
                      {DISPLAY_ACTIONS.map((act) => {
                        const granted = perm.actions[selectedRole].includes(act);
                        const locked =
                          perm.resource === 'rbac' &&
                          selectedRole === 'admin' &&
                          act === 'view';
                        return (
                          <td key={act} className="py-3 px-3 text-center">
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => toggleRolePermission(perm.resource, selectedRole, act)}
                              aria-label={`${granted ? 'Revoke' : 'Grant'} ${act} on ${perm.label} for ${selectedRole}`}
                              className={`w-7 h-7 mx-auto rounded border flex items-center justify-center transition-colors ${
                                granted
                                  ? 'bg-[#1E3A5F] border-[#1E3A5F] text-white'
                                  : 'bg-white border-[#CBD5E1] text-transparent hover:border-[#64748B]'
                              } ${locked ? 'opacity-60 cursor-not-allowed' : ''}`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Audit Log Table */
        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor & Role</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {state.auditLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#64748B] whitespace-nowrap">
                      {entry.timestamp}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-medium text-[#0F172A]">{entry.actorName}</span>
                      <span className="text-xs text-[#64748B] ml-1.5">({ROLE_SHORT_LABELS[entry.actorRole]})</span>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#1E3A5F] whitespace-nowrap">{entry.action}</td>
                    <td className="py-3 px-4 text-[#0F172A] whitespace-nowrap">{entry.target}</td>
                    <td className="py-3 px-4 text-xs text-[#475569]">{entry.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
