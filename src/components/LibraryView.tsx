import React, { useMemo, useState } from 'react';
import { Bell, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { ASSETS } from '../assets';
import { getScopedStudents } from '../rbac';
import { TODAY } from '../seedData';
import { computeDaysBetween, formatCurrency, useSchool } from '../store';
import { LibraryBook } from '../types';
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

export function LibraryView() {
  const { state, can, addBook, deleteBook, issueLoan, returnLoan, renewLoan, sendLibraryReminder } = useSchool();
  const [tab, setTab] = useState<'catalog' | 'loans' | 'overdue'>('catalog');
  const [search, setSearch] = useState('');
  const [addBookOpen, setAddBookOpen] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);

  const canManage = can('library', 'create');
  const canProcess = can('library', 'process');
  const scopedStudents = useMemo(
    () => getScopedStudents(state.students, state.activeRole),
    [state.students, state.activeRole]
  );
  const allowedStudentIds = useMemo(() => new Set(scopedStudents.map((s) => s.id)), [scopedStudents]);

  const [bookForm, setBookForm] = useState({
    title: '',
    author: '',
    isbn: '',
    category: 'Literature' as LibraryBook['category'],
    shelfLocation: 'L-03-A',
    totalCopies: 3,
    publishedYear: 2024,
  });

  const [loanForm, setLoanForm] = useState({
    bookId: state.books.find((b) => b.availableCopies > 0)?.id ?? state.books[0]?.id ?? '',
    studentId: state.students[0]?.id ?? 'stu-1',
    dueDate: '2027-01-06',
  });

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.books.filter(
      (b) =>
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
    );
  }, [state.books, search]);

  const visibleLoans = useMemo(() => {
    const base =
      state.activeRole === 'parent' || state.activeRole === 'student'
        ? state.loans.filter((l) => allowedStudentIds.has(l.studentId))
        : state.loans;
    if (tab === 'overdue') {
      return base.filter((l) => l.status !== 'Returned' && computeDaysBetween(TODAY, l.dueDate) < 0);
    }
    return base;
  }, [state.loans, state.activeRole, allowedStudentIds, tab]);

  const activeLoanCount = state.loans.filter(
    (l) =>
      l.status !== 'Returned' &&
      (state.activeRole === 'parent' || state.activeRole === 'student'
        ? allowedStudentIds.has(l.studentId)
        : true)
  ).length;
  const overdueCount = state.loans.filter(
    (l) =>
      l.status !== 'Returned' &&
      computeDaysBetween(TODAY, l.dueDate) < 0 &&
      (state.activeRole === 'parent' || state.activeRole === 'student'
        ? allowedStudentIds.has(l.studentId)
        : true)
  ).length;

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm.title.trim() || !bookForm.author.trim()) return;
    addBook({
      ...bookForm,
      totalCopies: Math.max(1, Number(bookForm.totalCopies) || 1),
      publishedYear: Number(bookForm.publishedYear) || 2024,
    });
    setBookForm({
      title: '',
      author: '',
      isbn: '',
      category: 'Literature',
      shelfLocation: 'L-03-A',
      totalCopies: 3,
      publishedYear: 2024,
    });
    setAddBookOpen(false);
  };

  const handleIssueLoan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loanForm.bookId || !loanForm.studentId) return;
    issueLoan(loanForm.bookId, loanForm.studentId, loanForm.dueDate);
    setIssueOpen(false);
    setTab('loans');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Library Management"
        subtitle="Track catalog inventory, active book loans, renewals, late fees ($0.50/day), and automated due-date email alerts."
        action={
          <div className="flex items-center gap-2">
            {canProcess && (
              <button type="button" onClick={() => setIssueOpen(true)} className={btnSecondaryClass}>
                Issue Loan
              </button>
            )}
            {canManage && (
              <button type="button" onClick={() => setAddBookOpen(true)} className={btnPrimaryClass}>
                <Plus className="w-4 h-4" />
                Add Title
              </button>
            )}
          </div>
        }
      />

      {/* Library Banner Card */}
      <div className="relative h-40 rounded-lg overflow-hidden border border-[#E2E8F0] bg-[#E2E8F0]">
        <img
          src={ASSETS.libraryReadingRoom}
          alt="EskwelaCloud main library reading room"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/80 via-[#0F172A]/45 to-transparent" />
        <div className="absolute inset-0 p-6 flex flex-col justify-between text-white">
          <div>
            <p className="text-xs text-white/80 font-medium">Main Reading Room · Circulation Desk</p>
            <h2 className="text-xl font-semibold mt-1">Catalog & Loan Inventory</h2>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-mono tabular-nums text-white/95">
            <span>{state.books.length} titles</span>
            <span>{state.books.reduce((s, b) => s + b.availableCopies, 0)} copies available</span>
            <span>{activeLoanCount} active loans</span>
            <span className={overdueCount > 0 ? 'text-[#FCA5A5]' : 'text-[#BBF7D0]'}>
              {overdueCount} overdue
            </span>
          </div>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedTabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'catalog', label: 'Book Catalog', count: state.books.length },
            { id: 'loans', label: 'Loans & Returns', count: activeLoanCount },
            { id: 'overdue', label: 'Overdue Alerts', count: overdueCount },
          ]}
        />
        {tab === 'catalog' && (
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, author, ISBN…"
              className={`${inputClass} pl-9`}
            />
          </div>
        )}
      </div>

      {/* Catalog Table */}
      {tab === 'catalog' ? (
        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                  <th className="py-3 px-4">Title & Author</th>
                  <th className="py-3 px-4">ISBN</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Shelf</th>
                  <th className="py-3 px-4 text-right">Available</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filteredBooks.map((book) => (
                  <tr key={book.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#0F172A]">{book.title}</p>
                      <p className="text-xs text-[#64748B]">
                        {book.author} · {book.publishedYear}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#475569] whitespace-nowrap">
                      {book.isbn}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#475569]">{book.category}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#475569]">{book.shelfLocation}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                      <span
                        className={
                          book.availableCopies > 0
                            ? 'text-[#15803D] font-semibold'
                            : 'text-[#B91C1C] font-semibold'
                        }
                      >
                        {book.availableCopies}/{book.totalCopies}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {canProcess && book.availableCopies > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setLoanForm({ ...loanForm, bookId: book.id });
                              setIssueOpen(true);
                            }}
                            className="px-2.5 py-1.5 text-xs font-medium text-[#1E3A5F] border border-[#CBD5E1] rounded hover:bg-white"
                          >
                            Loan Out
                          </button>
                        )}
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => deleteBook(book.id)}
                            aria-label={`Delete ${book.title}`}
                            className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredBooks.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-[#64748B]">
                      No books match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Loans & Overdue Table */
        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                  <th className="py-3 px-4">Book Title</th>
                  <th className="py-3 px-4">Borrower</th>
                  <th className="py-3 px-4">Issued</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Late Fee</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {visibleLoans.map((loan) => {
                  const book = state.books.find((b) => b.id === loan.bookId);
                  const student = state.students.find((s) => s.id === loan.studentId);
                  const daysRemaining = computeDaysBetween(TODAY, loan.dueDate);
                  const isReturned = loan.status === 'Returned';
                  const isOverdue = !isReturned && daysRemaining < 0;
                  const lateFee = isOverdue ? Math.abs(daysRemaining) * 0.5 : 0;
                  const statusLabel = isReturned
                    ? 'Returned'
                    : isOverdue
                    ? `Overdue (${Math.abs(daysRemaining)}d)`
                    : daysRemaining <= 2
                    ? `Due in ${daysRemaining}d`
                    : 'Active';
                  const tone = isReturned
                    ? 'neutral'
                    : isOverdue
                    ? 'critical'
                    : daysRemaining <= 2
                    ? 'warning'
                    : 'positive';

                  return (
                    <tr key={loan.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#0F172A]">{book?.title ?? 'Removed Title'}</p>
                        <p className="text-xs text-[#64748B]">{book?.author}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-[#0F172A]">
                          {student ? `${student.firstName} ${student.lastName}` : 'Student'}
                        </p>
                        <p className="text-xs text-[#64748B]">{student?.section}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#64748B]">
                        {loan.issuedDate}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#0F172A]">
                        {loan.dueDate}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#0F172A]">
                        {lateFee > 0 ? formatCurrency(lateFee) : '—'}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <StatusText label={statusLabel} tone={tone} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {!isReturned && (
                          <div className="inline-flex items-center gap-1.5">
                            {canProcess && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => returnLoan(loan.id)}
                                  className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] rounded hover:bg-[#162C47]"
                                >
                                  Return
                                </button>
                                <button
                                  type="button"
                                  onClick={() => renewLoan(loan.id)}
                                  className="px-2.5 py-1.5 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded hover:bg-white inline-flex items-center gap-1"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  Renew
                                </button>
                                <button
                                  type="button"
                                  onClick={() => sendLibraryReminder(loan.id)}
                                  className="px-2.5 py-1.5 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded hover:bg-white inline-flex items-center gap-1"
                                >
                                  <Bell className="w-3 h-3" />
                                  Alert
                                </button>
                              </>
                            )}
                          </div>
                        )}
                        {isReturned && (
                          <span className="text-xs font-mono text-[#64748B]">
                            Returned {loan.returnedDate}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {visibleLoans.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-[#64748B]">
                      {tab === 'overdue' ? 'No overdue books right now.' : 'No loan records found.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Book Modal */}
      <Modal
        open={addBookOpen}
        title="Catalog New Library Title"
        onClose={() => setAddBookOpen(false)}
      >
        <form onSubmit={handleAddBook} className="space-y-4">
          <div>
            <label className={labelClass}>Book Title *</label>
            <input
              required
              className={inputClass}
              value={bookForm.title}
              onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
              placeholder="Thinking, Fast and Slow"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Author *</label>
              <input
                required
                className={inputClass}
                value={bookForm.author}
                onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
                placeholder="Daniel Kahneman"
              />
            </div>
            <div>
              <label className={labelClass}>ISBN</label>
              <input
                className={inputClass}
                value={bookForm.isbn}
                onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                placeholder="978-0-374-53355-7"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Category</label>
              <select
                className={inputClass}
                value={bookForm.category}
                onChange={(e) => setBookForm({ ...bookForm, category: e.target.value as LibraryBook['category'] })}
              >
                <option value="Literature">Literature</option>
                <option value="Science">Science</option>
                <option value="History">History</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Reference">Reference</option>
                <option value="Arts">Arts</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Shelf Location</label>
              <input
                className={inputClass}
                value={bookForm.shelfLocation}
                onChange={(e) => setBookForm({ ...bookForm, shelfLocation: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Total Copies</label>
              <input
                type="number"
                min={1}
                className={inputClass}
                value={bookForm.totalCopies}
                onChange={(e) => setBookForm({ ...bookForm, totalCopies: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className={labelClass}>Publication Year</label>
              <input
                type="number"
                className={inputClass}
                value={bookForm.publishedYear}
                onChange={(e) => setBookForm({ ...bookForm, publishedYear: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setAddBookOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Add to Catalog
            </button>
          </div>
        </form>
      </Modal>

      {/* Issue Loan Modal */}
      <Modal
        open={issueOpen}
        title="Issue Book Loan"
        subtitle="Decrements available stock and sends a due-date email confirmation to student & guardian."
        onClose={() => setIssueOpen(false)}
      >
        <form onSubmit={handleIssueLoan} className="space-y-4">
          <div>
            <label className={labelClass}>Book Title</label>
            <select
              className={inputClass}
              value={loanForm.bookId}
              onChange={(e) => setLoanForm({ ...loanForm, bookId: e.target.value })}
            >
              {state.books
                .filter((b) => b.availableCopies > 0)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.availableCopies} available)
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Student Borrower</label>
            <select
              className={inputClass}
              value={loanForm.studentId}
              onChange={(e) => setLoanForm({ ...loanForm, studentId: e.target.value })}
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} · {s.section}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Return Due Date</label>
            <input
              type="date"
              required
              className={inputClass}
              value={loanForm.dueDate}
              onChange={(e) => setLoanForm({ ...loanForm, dueDate: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
            <button type="button" onClick={() => setIssueOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryClass}>
              Confirm Checkout
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
