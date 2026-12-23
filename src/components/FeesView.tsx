import React, { useMemo, useState } from 'react';
import { Bell, CreditCard, Plus, Printer, Receipt } from 'lucide-react';
import { getScopedStudents } from '../rbac';
import { formatCurrency, useSchool } from '../store';
import { FeeInvoice, InvoiceStatus, PaymentMethod, Term } from '../types';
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

export function FeesView() {
  const { state, can, createInvoice, processPayment, sendFeeReminder } = useSchool();
  const [statusFilter, setStatusFilter] = useState<'All' | InvoiceStatus>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [payInvoice, setPayInvoice] = useState<FeeInvoice | null>(null);
  const [receiptInvoice, setReceiptInvoice] = useState<FeeInvoice | null>(null);

  const canCreate = can('fees', 'create');
  const canProcess = can('fees', 'process');

  const scopedStudents = useMemo(
    () => getScopedStudents(state.students, state.activeRole),
    [state.students, state.activeRole]
  );
  const allowedIds = useMemo(() => new Set(scopedStudents.map((s) => s.id)), [scopedStudents]);

  const scopedInvoices = useMemo(
    () => state.invoices.filter((i) => allowedIds.has(i.studentId)),
    [state.invoices, allowedIds]
  );

  const filtered = scopedInvoices.filter((i) => statusFilter === 'All' || i.status === statusFilter);

  const totalBilled = scopedInvoices.reduce((s, i) => s + i.amount, 0);
  const totalCollected = scopedInvoices.reduce((s, i) => s + i.paidAmount, 0);
  const totalOutstanding = totalBilled - totalCollected;
  const overdueAmount = scopedInvoices
    .filter((i) => i.status === 'Overdue')
    .reduce((s, i) => s + (i.amount - i.paidAmount), 0);

  const [invForm, setInvForm] = useState({
    studentId: state.students[0]?.id ?? 'stu-1',
    category: 'Tuition' as FeeInvoice['category'],
    description: '',
    term: 'Term 2' as Term,
    amount: 250,
    dueDate: '2027-01-15',
  });

  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Card');

  const openPayModal = (inv: FeeInvoice) => {
    setPayInvoice(inv);
    setPayAmount(String(inv.amount - inv.paidAmount));
    setPayMethod('Card');
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invForm.description.trim()) return;
    createInvoice({
      ...invForm,
      amount: Number(invForm.amount) || 0,
    });
    setInvForm({ ...invForm, description: '', amount: 250 });
    setCreateOpen(false);
  };

  const handleProcessPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInvoice) return;
    const amt = Number(payAmount);
    if (Number.isNaN(amt) || amt <= 0) return;
    processPayment(payInvoice.id, amt, payMethod);
    setPayInvoice(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Payment Processing"
        subtitle={
          state.activeRole === 'parent'
            ? 'Review your children’s tuition ledger, pay open balances online, and download official receipts.'
            : 'Track tuition invoices, process payments with receipt emails, and send automated payment deadline reminders.'
        }
        action={
          canCreate && (
            <button type="button" onClick={() => setCreateOpen(true)} className={btnPrimaryClass}>
              <Plus className="w-4 h-4" />
              Issue Invoice
            </button>
          )
        }
      />

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E8F0] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
        <div className="p-4">
          <p className="text-xs text-[#64748B]">Total Billed</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">
            {formatCurrency(totalBilled)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#64748B]">Collected</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#15803D]">
            {formatCurrency(totalCollected)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#64748B]">Outstanding Balance</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#B45309]">
            {formatCurrency(totalOutstanding)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#64748B]">Overdue Amount</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#B91C1C]">
            {formatCurrency(overdueAmount)}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <SegmentedTabs
          value={statusFilter}
          onChange={setStatusFilter}
          tabs={[
            { id: 'All', label: 'All', count: scopedInvoices.length },
            { id: 'Overdue', label: 'Overdue', count: scopedInvoices.filter((i) => i.status === 'Overdue').length },
            { id: 'Pending', label: 'Pending', count: scopedInvoices.filter((i) => i.status === 'Pending').length },
            { id: 'Partial', label: 'Partial', count: scopedInvoices.filter((i) => i.status === 'Partial').length },
            { id: 'Paid', label: 'Paid', count: scopedInvoices.filter((i) => i.status === 'Paid').length },
          ]}
        />
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                <th className="py-3 px-4">Invoice</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Balance</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {filtered.map((inv) => {
                const student = state.students.find((s) => s.id === inv.studentId);
                const balance = inv.amount - inv.paidAmount;
                const tone =
                  inv.status === 'Paid'
                    ? 'positive'
                    : inv.status === 'Partial'
                    ? 'info'
                    : inv.status === 'Overdue'
                    ? 'critical'
                    : 'warning';
                return (
                  <tr key={inv.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#475569] whitespace-nowrap">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#0F172A]">
                        {student ? `${student.firstName} ${student.lastName}` : 'Student'}
                      </p>
                      <p className="text-xs text-[#64748B]">{inv.category}</p>
                    </td>
                    <td className="py-3 px-4 text-[#334155] max-w-[260px]">
                      <p className="truncate">{inv.description}</p>
                      <p className="text-xs text-[#64748B]">{inv.term}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#475569] whitespace-nowrap">
                      {inv.dueDate}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F172A]">
                      {formatCurrency(inv.amount)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A]">
                      {formatCurrency(balance)}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <StatusText label={inv.status} tone={tone} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {canProcess && balance > 0 && (
                          <button
                            type="button"
                            onClick={() => openPayModal(inv)}
                            className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] rounded hover:bg-[#162C47] inline-flex items-center gap-1"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            Pay
                          </button>
                        )}
                        {canCreate && balance > 0 && (
                          <button
                            type="button"
                            onClick={() => sendFeeReminder(inv.id)}
                            title="Send deadline reminder email"
                            className="px-2.5 py-1.5 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded hover:bg-white inline-flex items-center gap-1"
                          >
                            <Bell className="w-3.5 h-3.5" />
                            Remind
                          </button>
                        )}
                        {inv.payments.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setReceiptInvoice(inv)}
                            className="px-2.5 py-1.5 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded hover:bg-white inline-flex items-center gap-1"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            Receipt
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
                    No invoices match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Invoice Modal */}
      <Modal
        open={createOpen}
        title="Issue New Fee Invoice"
        subtitle="Creates a ledger entry and emails a payment deadline alert to the guardian."
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div>
            <label className={labelClass}>Student</label>
            <select
              className={inputClass}
              value={invForm.studentId}
              onChange={(e) => setInvForm({ ...invForm, studentId: e.target.value })}
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} ({s.section})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Category</label>
              <select
                className={inputClass}
                value={invForm.category}
                onChange={(e) => setInvForm({ ...invForm, category: e.target.value as FeeInvoice['category'] })}
              >
                <option value="Tuition">Tuition</option>
                <option value="Lab Fee">Lab Fee</option>
                <option value="Library Fine">Library Fine</option>
                <option value="Athletics">Athletics</option>
                <option value="Field Trip">Field Trip</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Term</label>
              <select
                className={inputClass}
                value={invForm.term}
                onChange={(e) => setInvForm({ ...invForm, term: e.target.value as Term })}
              >
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Term 3">Term 3</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Description *</label>
            <input
              required
              className={inputClass}
              value={invForm.description}
              onChange={(e) => setInvForm({ ...invForm, description: e.target.value })}
              placeholder="Term 2 Varsity Athletics Fee"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Amount (USD)</label>
              <input
                type="number"
                min={1}
                step="0.01"
                required
                className={inputClass}
                value={invForm.amount}
                onChange={(e) => setInvForm({ ...invForm, amount: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className={labelClass}>Due Date</label>
              <input
                type="date"
                required
                className={inputClass}
                value={invForm.dueDate}
                onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setCreateOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Issue & Notify Guardian
            </button>
          </div>
        </form>
      </Modal>

      {/* Payment Modal */}
      <Modal
        open={Boolean(payInvoice)}
        title="Process Fee Payment"
        subtitle={
          payInvoice
            ? `${payInvoice.invoiceNumber} · ${payInvoice.description} · Balance ${formatCurrency(
                payInvoice.amount - payInvoice.paidAmount
              )}`
            : ''
        }
        onClose={() => setPayInvoice(null)}
      >
        {payInvoice && (
          <form onSubmit={handleProcessPayment} className="space-y-4">
            <div>
              <label className={labelClass}>Payment Amount (USD)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={payInvoice.amount - payInvoice.paidAmount}
                required
                className={`${inputClass} font-mono tabular-nums`}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
              />
              <p className="text-xs text-[#64748B] mt-1">
                Partial payments are supported and automatically update the invoice status.
              </p>
            </div>
            <div>
              <label className={labelClass}>Payment Method</label>
              <select
                className={inputClass}
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              >
                <option value="Card">Debit / Credit Card (Simulated)</option>
                <option value="Bank Transfer">Bank Transfer (ACH)</option>
                <option value="Check">Check</option>
                <option value="Cash">Cash (Office Counter)</option>
              </select>
            </div>
            <p className="text-xs text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-3">
              Completing this simulated payment generates an official reference number, logs the transaction in the audit log, and dispatches an email receipt to the guardian.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
              <button type="button" onClick={() => setPayInvoice(null)} className={btnSecondaryClass}>
                Cancel
              </button>
              <button type="submit" className={btnPrimaryClass}>
                Confirm Payment {payAmount ? formatCurrency(Number(payAmount)) : ''}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Receipt Modal */}
      <Modal
        open={Boolean(receiptInvoice)}
        title="Official Payment Receipt"
        subtitle={receiptInvoice ? `${receiptInvoice.invoiceNumber} · EskwelaCloud Bursar` : ''}
        onClose={() => setReceiptInvoice(null)}
      >
        {receiptInvoice && (
          <div className="space-y-4">
            <div className="border-b border-[#E2E8F0] pb-4 text-sm">
              <p className="font-semibold text-[#0F172A]">{receiptInvoice.description}</p>
              <p className="text-xs text-[#64748B] mt-0.5">
                Invoice Total: <span className="font-mono">{formatCurrency(receiptInvoice.amount)}</span> · Paid:{' '}
                <span className="font-mono text-[#15803D]">{formatCurrency(receiptInvoice.paidAmount)}</span> · Remaining:{' '}
                <span className="font-mono">{formatCurrency(receiptInvoice.amount - receiptInvoice.paidAmount)}</span>
              </p>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {receiptInvoice.payments.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#0F172A]">{p.reference}</p>
                    <p className="text-xs text-[#64748B]">
                      {p.date} · {p.method} · Recorded by {p.receivedBy}
                    </p>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-[#15803D]">
                    {formatCurrency(p.amount)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] no-print">
              <button type="button" onClick={() => window.print()} className={btnSecondaryClass}>
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>
              <button type="button" onClick={() => setReceiptInvoice(null)} className={btnPrimaryClass}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
