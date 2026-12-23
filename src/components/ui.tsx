import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { UserRole } from '../types';
import { ROLE_SHORT_LABELS } from '../rbac';

/**
 * Unboxed semantic text status (zero pill enclosures per design constitution).
 * Always conveys state with explicit text label + semantic color.
 */
export function StatusText({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'positive' | 'warning' | 'critical' | 'info' | 'neutral';
}) {
  const colorClass =
    tone === 'positive'
      ? 'text-[#15803D]'
      : tone === 'warning'
      ? 'text-[#B45309]'
      : tone === 'critical'
      ? 'text-[#B91C1C]'
      : tone === 'info'
      ? 'text-[#1E3A5F]'
      : 'text-[#64748B]';

  return <span className={`font-medium whitespace-nowrap ${colorClass}`}>{label}</span>;
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] text-balance">{title}</h1>
        <p className="mt-1 text-sm text-[#64748B]">{subtitle}</p>
      </div>
      {action && <div className="flex items-center gap-2.5 shrink-0">{action}</div>}
    </div>
  );
}

export function Avatar({
  src,
  initials,
  alt,
  size = 'md',
}: {
  src?: string;
  initials: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const dim =
    size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-12 h-12 text-sm' : 'w-9 h-9 text-xs';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${dim} rounded-full object-cover object-top shrink-0 border border-[#E2E8F0]`}
      />
    );
  }
  return (
    <div
      className={`${dim} rounded-full bg-[#1E3A5F]/10 text-[#1E3A5F] font-semibold flex items-center justify-center shrink-0`}
    >
      {initials}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/40 backdrop-blur-[2px] no-print">
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${maxWidth} bg-white border border-[#E2E8F0] rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E2E8F0]">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">{title}</h2>
            {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function AccessDenied({
  role,
  moduleName,
  onReturn,
}: {
  role: UserRole;
  moduleName: string;
  onReturn: () => void;
}) {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg p-10 max-w-xl mx-auto mt-10 text-center">
      <div className="w-11 h-11 rounded-full bg-[#F1F5F9] text-[#475569] flex items-center justify-center mx-auto">
        <Lock className="w-5 h-5" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-[#0F172A]">Restricted Access</h2>
      <p className="mt-2 text-sm text-[#64748B]">
        Your current role ({ROLE_SHORT_LABELS[role]}) does not have permission to view {moduleName}. Contact the school administrator to request access changes.
      </p>
      <button
        type="button"
        onClick={onReturn}
        className="mt-6 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C47] transition-colors"
      >
        Return to Authorized View
      </button>
    </div>
  );
}

export function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: Array<{ id: T; label: string; count?: number }>;
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-md border border-[#E2E8F0]/80 max-w-full overflow-x-auto">
      {tabs.map((tab) => {
        const active = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              active
                ? 'bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span className="font-mono text-[11px] tabular-nums text-[#64748B]">{tab.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const inputClass =
  'w-full px-3 py-2 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] transition-colors';

export const labelClass = 'block text-xs font-medium text-[#475569] mb-1.5';

export const btnPrimaryClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C47] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0';

export const btnSecondaryClass =
  'inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0';
