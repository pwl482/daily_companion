import React, { useMemo, useRef, useState } from 'react';
import { AppData, EXPENSE_CATEGORIES, Expense, FlowType, RecurrenceFrequency, RecurringFlow } from '../../types';
import { formatFrequencyLabel } from '../../utils/cronHelper';
import { formatDisplayDate, formatEuro, getTodayDateString } from '../../utils/dateUtils';
import { Plus, Trash2, Check, AlertCircle, Euro, X, Pencil, ChevronLeft, ChevronRight } from 'lucide-react';

const MANAGE_STORES_VALUE = '__manage_stores__';

function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(parseInt(yStr, 10), parseInt(mStr, 10) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthKeyLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(parseInt(yStr, 10), parseInt(mStr, 10) - 1, 1);
  return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

interface FinanceInputTabProps {
  data: AppData;
  onUpdateData: (newData: AppData) => void;
}

export const FinanceInputTab: React.FC<FinanceInputTabProps> = ({ data, onUpdateData }) => {
  const formRef = useRef<HTMLElement>(null);
  const todayStr = getTodayDateString();
  const currentMonthKey = todayStr.slice(0, 7);

  const [mode, setMode] = useState<'one_time' | 'recurring'>('one_time');
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [viewMonth, setViewMonth] = useState<string>(currentMonthKey);

  // Edit mode state
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [editingRecurringId, setEditingRecurringId] = useState<string | null>(null);

  const stores = useMemo(() => (Array.isArray(data.stores) ? data.stores : []), [data.stores]);

  // Minimal One-Time Expense fields: Date + Store + Category + Amount
  const [date, setDate] = useState<string>(todayStr);
  const [store, setStore] = useState<string>(() =>
    Array.isArray(data.stores) && data.stores.length > 0 ? data.stores[0] : ''
  );
  const [category, setCategory] = useState<string>('Groceries');
  const [amount, setAmount] = useState<string>('');
  const [managingStores, setManagingStores] = useState<boolean>(false);
  const [newStoreName, setNewStoreName] = useState<string>('');

  // Recurring Flow fields (including optional End Date)
  const [recTitle, setRecTitle] = useState<string>('');
  const [recType, setRecType] = useState<FlowType>('expense');
  const [recCategory, setRecCategory] = useState<string>('Rent');
  const [recFrequency, setRecFrequency] = useState<RecurrenceFrequency>('monthly');
  const [recAmount, setRecAmount] = useState<string>('');
  const [recStartDate, setRecStartDate] = useState<string>(todayStr);
  const [recEndDate, setRecEndDate] = useState<string>('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const scrollFormIntoView = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const monthExpenses = useMemo(() => {
    return data.expenses
      .filter((e) => e.date.startsWith(viewMonth))
      .sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [data.expenses, viewMonth]);

  const monthSpendTotal = useMemo(() => {
    return monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  }, [monthExpenses]);

  const storeOptions = useMemo(() => {
    if (store && !stores.includes(store)) {
      return [...stores, store];
    }
    return stores;
  }, [stores, store]);

  const resetExpenseForm = () => {
    setEditingExpenseId(null);
    setDate(todayStr);
    setStore(stores[0] || '');
    setCategory('Groceries');
    setAmount('');
    setError(null);
  };

  const resetRecurringForm = () => {
    setEditingRecurringId(null);
    setRecTitle('');
    setRecType('expense');
    setRecCategory('Rent');
    setRecFrequency('monthly');
    setRecAmount('');
    setRecStartDate(todayStr);
    setRecEndDate('');
    setError(null);
  };

  const startEditExpense = (exp: Expense) => {
    setMode('one_time');
    setEditingExpenseId(exp.id);
    setDate(exp.date);
    setStore(exp.store);
    setCategory(exp.category);
    setAmount(String(exp.amount));
    setManagingStores(false);
    setError(null);
    scrollFormIntoView();
  };

  const startEditRecurring = (flow: RecurringFlow) => {
    setMode('recurring');
    setEditingRecurringId(flow.id);
    setRecTitle(flow.title);
    setRecType(flow.type);
    setRecCategory(flow.category);
    setRecFrequency(flow.frequency);
    setRecAmount(String(flow.amount));
    setRecStartDate(flow.startDate);
    setRecEndDate(flow.endDate || '');
    setError(null);
    scrollFormIntoView();
  };

  const handleAddStore = () => {
    const trimmed = newStoreName.trim();
    if (!trimmed) {
      setError('Enter a store name to add.');
      return;
    }
    setError(null);
    const existing = stores.find((s) => s.toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      setStore(existing);
      setNewStoreName('');
      showToast(`Selected ${existing}`);
      return;
    }
    const nextStores = [...stores, trimmed];
    onUpdateData({
      ...data,
      stores: nextStores,
    });
    setStore(trimmed);
    setNewStoreName('');
    showToast(`Added ${trimmed}`);
  };

  const handleRemoveStore = (storeToRemove: string) => {
    const nextStores = stores.filter((s) => s !== storeToRemove);
    onUpdateData({
      ...data,
      stores: nextStores,
    });
    if (store === storeToRemove) {
      setStore(nextStores[0] || '');
    }
    showToast(`Removed ${storeToRemove}`);
  };

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (!store.trim()) {
      setManagingStores(true);
      setError('Add and select a store first.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }

    setError(null);
    const finalDate = date || todayStr;
    const roundedAmount = Math.round(numericAmount * 100) / 100;

    if (editingExpenseId) {
      const updatedExpenses = data.expenses.map((item) =>
        item.id === editingExpenseId
          ? {
              ...item,
              date: finalDate,
              store: store.trim(),
              category,
              amount: roundedAmount,
            }
          : item
      );
      onUpdateData({
        ...data,
        expenses: updatedExpenses,
      });
      setViewMonth(finalDate.slice(0, 7));
      resetExpenseForm();
      showToast(`Updated ${formatEuro(roundedAmount)}`);
    } else {
      const entry: Expense = {
        id: `exp-${Date.now()}`,
        date: finalDate,
        store: store.trim(),
        category,
        amount: roundedAmount,
        createdAt: new Date().toISOString(),
      };

      onUpdateData({
        ...data,
        expenses: [entry, ...data.expenses],
      });
      setViewMonth(finalDate.slice(0, 7));
      setAmount('');
      showToast(`Saved ${formatEuro(entry.amount)}`);
    }
  };

  const handleDeleteExpense = (id: string) => {
    onUpdateData({
      ...data,
      expenses: data.expenses.filter((e) => e.id !== id),
    });
    setConfirmDeleteId(null);
    if (editingExpenseId === id) {
      resetExpenseForm();
    }
    showToast('Expense removed');
  };

  const handleSaveRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(recAmount.replace(',', '.'));
    if (!recTitle.trim()) {
      setError('Enter a title.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }

    const finalStart = recStartDate || todayStr;
    const finalEnd = recEndDate.trim() || undefined;
    if (finalEnd && finalEnd < finalStart) {
      setError('End date must be on or after the start date.');
      return;
    }

    setError(null);
    const roundedAmount = Math.round(numericAmount * 100) / 100;

    if (editingRecurringId) {
      const updatedRecurring = data.recurring.map((item) =>
        item.id === editingRecurringId
          ? {
              ...item,
              title: recTitle.trim(),
              type: recType,
              category: recCategory,
              frequency: recFrequency,
              amount: roundedAmount,
              startDate: finalStart,
              endDate: finalEnd,
            }
          : item
      );
      onUpdateData({
        ...data,
        recurring: updatedRecurring,
      });
      resetRecurringForm();
      showToast(`Updated ${recTitle.trim()}`);
    } else {
      const flow: RecurringFlow = {
        id: `rec-${Date.now()}`,
        title: recTitle.trim(),
        type: recType,
        category: recCategory,
        frequency: recFrequency,
        amount: roundedAmount,
        startDate: finalStart,
        endDate: finalEnd,
        createdAt: new Date().toISOString(),
      };

      onUpdateData({
        ...data,
        recurring: [flow, ...data.recurring],
      });
      resetRecurringForm();
      showToast(`Saved ${flow.title}`);
    }
  };

  const handleDeleteRecurring = (id: string) => {
    onUpdateData({
      ...data,
      recurring: data.recurring.filter((r) => r.id !== id),
    });
    setConfirmDeleteId(null);
    if (editingRecurringId === id) {
      resetRecurringForm();
    }
    showToast('Recurring entry removed');
  };

  const isEditingCurrent = mode === 'one_time' ? !!editingExpenseId : !!editingRecurringId;

  return (
    <div className="space-y-6 pb-8">
      {/* Feedback toast */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-2 rounded-[5px] bg-emerald-400 text-[#0c100e] font-mono text-xs font-bold shadow-xl whitespace-nowrap">
          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Row: Heading + Month Spend + Mode Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-mono text-xl sm:text-2xl font-bold text-[#f0f5f2] tracking-tight">
            Expenses
          </h1>
          <p className="text-xs font-mono text-[#7c9084] mt-1 tabular-nums">
            {formatMonthKeyLabel(viewMonth)}:{' '}
            <span className="text-amber-400 font-semibold">{formatEuro(monthSpendTotal)}</span> ·{' '}
            {monthExpenses.length} logged
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-[5px] bg-[#131916] border border-[#27342d] sm:w-auto w-full">
          <button
            type="button"
            onClick={() => {
              setMode('one_time');
              setError(null);
              setConfirmDeleteId(null);
            }}
            className={`min-h-[40px] sm:min-h-[34px] px-4 rounded-[3px] font-mono text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'one_time'
                ? 'bg-amber-500 text-[#0c100e]'
                : 'text-[#8ea095] hover:text-[#e6ece8]'
            }`}
          >
            One-Time
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('recurring');
              setError(null);
              setConfirmDeleteId(null);
            }}
            className={`min-h-[40px] sm:min-h-[34px] px-4 rounded-[3px] font-mono text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'recurring'
                ? 'bg-amber-500 text-[#0c100e]'
                : 'text-[#8ea095] hover:text-[#e6ece8]'
            }`}
          >
            Recurring
          </button>
        </div>
      </div>

      {/* Desktop 2-col layout: Entry form + List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Panel */}
        <section
          ref={formRef}
          className={`lg:col-span-5 bg-[#131916] border rounded-md p-4 sm:p-5 scroll-mt-18 transition-colors ${
            isEditingCurrent ? 'border-amber-400/70' : 'border-[#27342d]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-mono text-sm font-semibold text-[#f0f5f2]">
              {mode === 'one_time'
                ? editingExpenseId
                  ? 'Edit Expense'
                  : 'Log Expense'
                : editingRecurringId
                ? 'Edit Recurring Flow'
                : 'Add Recurring Flow'}
            </h2>

            {isEditingCurrent && (
              <button
                type="button"
                onClick={mode === 'one_time' ? resetExpenseForm : resetRecurringForm}
                className="min-h-[32px] px-2.5 rounded-[4px] border border-[#27342d] bg-[#0c100e] hover:bg-[#1a231e] font-mono text-[11px] text-[#c8d4cd] cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>

          {error && (
            <div className="mb-4 px-3 py-2.5 rounded-[5px] border border-red-500/40 bg-red-950/35 text-red-300 font-mono text-xs flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'one_time' ? (
            <form onSubmit={handleSaveExpense} className="space-y-3.5">
              {/* Row 1: Date + Amount */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="exp-date" className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                    Date
                  </label>
                  <input
                    id="exp-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full min-h-[46px] px-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] font-mono tabular-nums focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/30"
                  />
                </div>

                <div>
                  <label htmlFor="exp-amount" className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                    Amount (€)
                  </label>
                  <div className="relative">
                    <Euro className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="exp-amount"
                      type="text"
                      inputMode="decimal"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
                      placeholder="0.00"
                      required
                      className="w-full min-h-[46px] pl-8 pr-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] font-mono tabular-nums font-semibold focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/30"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Store dropdown + inline add/remove stores manager */}
              <div className="space-y-2">
                <label htmlFor="exp-store" className="block font-mono text-[11px] font-medium text-[#8ea095]">
                  Store
                </label>
                <div className="flex items-center gap-2">
                  <select
                    id="exp-store"
                    value={storeOptions.includes(store) ? store : ''}
                    onChange={(e) => {
                      if (e.target.value === MANAGE_STORES_VALUE) {
                        setManagingStores(true);
                        setError(null);
                      } else {
                        setStore(e.target.value);
                      }
                    }}
                    className="flex-1 min-w-0 min-h-[46px] px-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] font-mono focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/30"
                  >
                    {storeOptions.length === 0 && (
                      <option value="">No stores yet</option>
                    )}
                    {storeOptions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                    <option value={MANAGE_STORES_VALUE}>+ Manage stores...</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setManagingStores((v) => !v);
                      setError(null);
                    }}
                    className={`min-h-[46px] min-w-[46px] flex items-center justify-center rounded-[5px] border transition-colors cursor-pointer shrink-0 ${
                      managingStores
                        ? 'bg-[#1a231e] border-amber-400 text-amber-400'
                        : 'bg-[#0c100e] border-[#27342d] text-[#8ea095] hover:text-amber-400 hover:border-amber-400/60'
                    }`}
                    aria-label={managingStores ? 'Close store manager' : 'Add or remove stores'}
                    title="Add or remove stores"
                  >
                    {managingStores ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </button>
                </div>

                {managingStores && (
                  <div className="p-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] space-y-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        autoFocus
                        value={newStoreName}
                        onChange={(e) => setNewStoreName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddStore();
                          } else if (e.key === 'Escape') {
                            setManagingStores(false);
                            setNewStoreName('');
                          }
                        }}
                        placeholder="Add store name..."
                        className="flex-1 min-w-0 min-h-[42px] px-3 rounded-[5px] bg-[#131916] border border-[#374a40] text-[#f0f5f2] placeholder:text-[#55665c] focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={handleAddStore}
                        className="min-h-[42px] px-4 rounded-[5px] bg-emerald-400 hover:bg-emerald-300 text-[#0c100e] font-mono text-xs font-bold cursor-pointer shrink-0"
                      >
                        Add
                      </button>
                    </div>

                    {stores.length > 0 && (
                      <ul className="divide-y divide-[#202b25] max-h-48 overflow-y-auto">
                        {stores.map((s) => (
                          <li
                            key={s}
                            className="min-h-[42px] flex items-center justify-between gap-2"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setStore(s);
                                setManagingStores(false);
                              }}
                              className={`flex-1 min-w-0 text-left font-mono text-xs truncate py-2 cursor-pointer ${
                                store === s
                                  ? 'text-amber-400 font-semibold'
                                  : 'text-[#c8d4cd] hover:text-[#f0f5f2]'
                              }`}
                            >
                              {s}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveStore(s)}
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-[4px] text-[#6d8075] hover:text-red-400 hover:bg-red-950/30 transition-colors cursor-pointer shrink-0"
                              aria-label={`Remove ${s}`}
                              title={`Remove ${s}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* Row 3: Category */}
              <div>
                <label htmlFor="exp-category" className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                  Category
                </label>
                <select
                  id="exp-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] font-mono focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/30"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] mt-1 rounded-[5px] bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-[#0c100e] font-mono text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {editingExpenseId ? (
                  <>
                    <Check className="w-4 h-4 stroke-[2.5]" />
                    <span>Save Changes</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Save Expense</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSaveRecurring} className="space-y-3.5">
              <div>
                <label htmlFor="rec-title" className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                  Title
                </label>
                <input
                  id="rec-title"
                  type="text"
                  value={recTitle}
                  onChange={(e) => setRecTitle(e.target.value)}
                  placeholder="Rent, Salary, Internet..."
                  required
                  className="w-full min-h-[46px] px-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] placeholder:text-[#55665c] focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                    Type
                  </label>
                  <div className="grid grid-cols-2 p-1 rounded-[5px] bg-[#0c100e] border border-[#27342d] min-h-[46px]">
                    <button
                      type="button"
                      onClick={() => setRecType('expense')}
                      className={`rounded-[3px] font-mono text-xs font-semibold cursor-pointer transition-colors ${
                        recType === 'expense'
                          ? 'bg-red-500/20 text-red-300'
                          : 'text-[#7c9084]'
                      }`}
                    >
                      Out
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecType('income')}
                      className={`rounded-[3px] font-mono text-xs font-semibold cursor-pointer transition-colors ${
                        recType === 'income'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'text-[#7c9084]'
                      }`}
                    >
                      In
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="rec-amount" className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                    Amount (€)
                  </label>
                  <div className="relative">
                    <Euro className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="rec-amount"
                      type="text"
                      inputMode="decimal"
                      value={recAmount}
                      onChange={(e) => setRecAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
                      placeholder="0.00"
                      required
                      className="w-full min-h-[46px] pl-8 pr-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] font-mono tabular-nums font-semibold focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/30"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rec-freq" className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                    Frequency
                  </label>
                  <select
                    id="rec-freq"
                    value={recFrequency}
                    onChange={(e) => setRecFrequency(e.target.value as RecurrenceFrequency)}
                    className="w-full min-h-[46px] px-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] font-mono focus:outline-none focus:border-amber-400"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="rec-cat" className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                    Category
                  </label>
                  <select
                    id="rec-cat"
                    value={recCategory}
                    onChange={(e) => setRecCategory(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] font-mono focus:outline-none focus:border-amber-400"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="Income">Income</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rec-start" className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                    Starts
                  </label>
                  <input
                    id="rec-start"
                    type="date"
                    value={recStartDate}
                    onChange={(e) => setRecStartDate(e.target.value)}
                    required
                    className="w-full min-h-[46px] px-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] font-mono tabular-nums focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="rec-end" className="font-mono text-[11px] font-medium text-[#8ea095]">
                      Ends (optional)
                    </label>
                    {recEndDate && (
                      <button
                        type="button"
                        onClick={() => setRecEndDate('')}
                        className="font-mono text-[10px] text-amber-400 hover:text-amber-300 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    id="rec-end"
                    type="date"
                    value={recEndDate}
                    min={recStartDate || undefined}
                    onChange={(e) => setRecEndDate(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] font-mono tabular-nums focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] mt-1 rounded-[5px] bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-[#0c100e] font-mono text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {editingRecurringId ? (
                  <>
                    <Check className="w-4 h-4 stroke-[2.5]" />
                    <span>Save Changes</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Save Recurring</span>
                  </>
                )}
              </button>
            </form>
          )}
        </section>

        {/* Entries List */}
        <section className="lg:col-span-7 bg-[#131916] border border-[#27342d] rounded-md overflow-hidden">
          {mode === 'one_time' ? (
            <div className="px-3 sm:px-4 py-2.5 border-b border-[#27342d] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setViewMonth((m) => shiftMonthKey(m, -1))}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-[5px] border border-[#27342d] bg-[#0c100e] hover:border-amber-400/60 hover:text-amber-400 text-[#c8d4cd] transition-colors cursor-pointer shrink-0"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="text-center min-w-0">
                <h2 className="font-mono text-sm font-bold text-[#f0f5f2] truncate">
                  {formatMonthKeyLabel(viewMonth)}
                </h2>
                <p className="font-mono text-[11px] text-[#7c9084] tabular-nums">
                  {formatEuro(monthSpendTotal)} · {monthExpenses.length} {monthExpenses.length === 1 ? 'item' : 'items'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setViewMonth((m) => shiftMonthKey(m, 1))}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-[5px] border border-[#27342d] bg-[#0c100e] hover:border-amber-400/60 hover:text-amber-400 text-[#c8d4cd] transition-colors cursor-pointer shrink-0"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#27342d] flex items-center justify-between">
              <h2 className="font-mono text-sm font-semibold text-[#f0f5f2]">
                Recurring Flows
              </h2>
              <span className="font-mono text-xs text-[#7c9084] tabular-nums">
                {data.recurring.length} items
              </span>
            </div>
          )}

          {mode === 'one_time' ? (
            monthExpenses.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <p className="font-mono text-sm text-[#8ea095]">
                  No expenses in {formatMonthKeyLabel(viewMonth)}.
                </p>
                <p className="text-xs text-[#5d6f64] mt-1">
                  Use the arrows above to browse other months or log a new entry.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#202b25]">
                {monthExpenses.map((exp) => {
                  const isConfirming = confirmDeleteId === exp.id;
                  const isEditing = editingExpenseId === exp.id;
                  return (
                    <li
                      key={exp.id}
                      className={`min-h-[60px] px-4 sm:px-5 py-3 flex items-center justify-between gap-2 transition-colors ${
                        isEditing ? 'bg-amber-500/10' : 'hover:bg-[#1a231e]/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => startEditExpense(exp)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                        aria-label={`Edit ${exp.store} expense`}
                      >
                        <p className="text-sm font-semibold text-[#f0f5f2] truncate">
                          {exp.store}
                        </p>
                        <p className="font-mono text-xs text-[#7c9084] mt-0.5 tabular-nums truncate">
                          {formatDisplayDate(exp.date)} · {exp.category}
                        </p>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-mono text-sm font-bold text-[#f0f5f2] tabular-nums mr-1">
                          -{formatEuro(exp.amount)}
                        </span>

                        {isConfirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] px-2 rounded-[4px] bg-[#1a231e] border border-[#27342d] font-mono text-xs text-[#c8d4cd] cursor-pointer"
                            >
                              No
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(exp.id)}
                              className="min-h-[36px] px-2.5 rounded-[4px] bg-red-500 text-[#0c100e] font-mono text-xs font-bold cursor-pointer"
                            >
                              Del
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditExpense(exp)}
                              className={`min-h-[40px] min-w-[38px] flex items-center justify-center rounded-[5px] transition-colors cursor-pointer ${
                                isEditing
                                  ? 'text-amber-400 bg-amber-500/15'
                                  : 'text-[#6d8075] hover:text-amber-400 hover:bg-[#1a231e]'
                              }`}
                              aria-label={`Edit ${exp.store}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(exp.id)}
                              className="min-h-[40px] min-w-[38px] flex items-center justify-center rounded-[5px] text-[#6d8075] hover:text-red-400 hover:bg-red-950/30 transition-colors cursor-pointer"
                              aria-label={`Delete ${exp.store}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          ) : data.recurring.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="font-mono text-sm text-[#8ea095]">No recurring flows yet.</p>
              <p className="text-xs text-[#5d6f64] mt-1">
                Add rent, subscriptions, or salary to include them in Trends.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#202b25]">
              {data.recurring.map((flow) => {
                const isConfirming = confirmDeleteId === flow.id;
                const isEditing = editingRecurringId === flow.id;
                const isEnded = !!(flow.endDate && flow.endDate < todayStr);
                return (
                  <li
                    key={flow.id}
                    className={`min-h-[60px] px-4 sm:px-5 py-3 flex items-center justify-between gap-2 transition-colors ${
                      isEditing ? 'bg-amber-500/10' : 'hover:bg-[#1a231e]/60'
                    } ${isEnded ? 'opacity-60' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => startEditRecurring(flow)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                      aria-label={`Edit ${flow.title}`}
                    >
                      <p className="text-sm font-semibold text-[#f0f5f2] truncate">
                        {flow.title}
                        {isEnded && (
                          <span className="font-mono text-[11px] font-normal text-[#8ea095] ml-2">
                            Ended
                          </span>
                        )}
                      </p>
                      <p className="font-mono text-xs text-[#7c9084] mt-0.5 tabular-nums truncate">
                        {flow.category} · {formatFrequencyLabel(flow.frequency, flow.startDate)}
                        {flow.endDate ? ` · until ${formatDisplayDate(flow.endDate)}` : ''}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`font-mono text-sm font-bold tabular-nums mr-1 ${
                          flow.type === 'income' ? 'text-emerald-400' : 'text-[#f0f5f2]'
                        }`}
                      >
                        {flow.type === 'income' ? '+' : '-'}
                        {formatEuro(flow.amount)}
                      </span>

                      {isConfirming ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[36px] px-2 rounded-[4px] bg-[#1a231e] border border-[#27342d] font-mono text-xs text-[#c8d4cd] cursor-pointer"
                          >
                            No
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecurring(flow.id)}
                            className="min-h-[36px] px-2.5 rounded-[4px] bg-red-500 text-[#0c100e] font-mono text-xs font-bold cursor-pointer"
                          >
                            Del
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEditRecurring(flow)}
                            className={`min-h-[40px] min-w-[38px] flex items-center justify-center rounded-[5px] transition-colors cursor-pointer ${
                              isEditing
                                ? 'text-amber-400 bg-amber-500/15'
                                : 'text-[#6d8075] hover:text-amber-400 hover:bg-[#1a231e]'
                            }`}
                            aria-label={`Edit ${flow.title}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(flow.id)}
                            className="min-h-[40px] min-w-[38px] flex items-center justify-center rounded-[5px] text-[#6d8075] hover:text-red-400 hover:bg-red-950/30 transition-colors cursor-pointer"
                            aria-label={`Delete ${flow.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
