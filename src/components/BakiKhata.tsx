import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  MapPin,
  Phone,
  Plus,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { BakiEntry, Customer } from '../types/shop';
import { formatDateBangla, formatTaka, getTodayISO } from '../utils/formatters';

interface BakiKhataProps {
  customers: Customer[];
  bakiEntries: BakiEntry[];
  selectedCustomerId: string | null;
  onSelectCustomer: (customerId: string | null) => void;
  onOpenNewCustomer: (onCreated?: (cust: Customer) => void) => void;
  onOpenCollectBaki: (customerId: string) => void;
  onAddManualBaki: (customerId: string, amount: number, date: string, note?: string) => void;
}

type DueFilter = 'all' | 'due' | 'settled';

export const BakiKhata: React.FC<BakiKhataProps> = ({
  customers,
  bakiEntries,
  selectedCustomerId,
  onSelectCustomer,
  onOpenNewCustomer,
  onOpenCollectBaki,
  onAddManualBaki,
}) => {
  const [search, setSearch] = useState('');
  const [dueFilter, setDueFilter] = useState<DueFilter>('all');
  const [showManualBakiModal, setShowManualBakiModal] = useState(false);
  const [manualAmount, setManualAmount] = useState('');
  const [manualDate, setManualDate] = useState(getTodayISO());
  const [manualNote, setManualNote] = useState('');

  // Auto-select first customer on desktop if none selected
  useEffect(() => {
    if (!selectedCustomerId && customers.length > 0 && window.innerWidth >= 1024) {
      onSelectCustomer(customers[0].id);
    }
  }, [customers, selectedCustomerId, onSelectCustomer]);

  const summary = useMemo(() => {
    const totalDue = customers.reduce((s, c) => s + c.totalDue, 0);
    const dueCount = customers.filter((c) => c.totalDue > 0).length;
    const totalCollected = bakiEntries
      .filter((e) => e.type === 'baki_collected')
      .reduce((s, e) => s + e.amount, 0);
    return { totalDue, dueCount, totalCollected };
  }, [customers, bakiEntries]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (dueFilter === 'due' && c.totalDue <= 0) return false;
        if (dueFilter === 'settled' && c.totalDue > 0) return false;
        if (
          q &&
          !c.name.toLowerCase().includes(q) &&
          !c.phone.toLowerCase().includes(q) &&
          !(c.address ?? '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.totalDue - a.totalDue);
  }, [customers, search, dueFilter]);

  const activeCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  // Compute chronological ledger with running balance
  const customerLedger = useMemo(() => {
    if (!activeCustomer) return [];
    const entries = bakiEntries
      .filter((e) => e.customerId === activeCustomer.id)
      .slice()
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    let running = 0;
    const withBalance = entries.map((entry) => {
      if (entry.type === 'baki_given') {
        running += entry.amount;
      } else {
        running = Math.max(0, running - entry.amount);
      }
      return {
        ...entry,
        runningBalance: Math.round(running * 100) / 100,
      };
    });

    return withBalance.reverse(); // Most recent first for display
  }, [activeCustomer, bakiEntries]);

  const handleSaveManualBaki = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomer) return;
    const amt = Number(manualAmount) || 0;
    if (amt <= 0) return;
    onAddManualBaki(activeCustomer.id, amt, manualDate, manualNote);
    setManualAmount('');
    setManualNote('');
    setShowManualBakiModal(false);
  };

  return (
    <div className="space-y-5">
      {/* Top Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">মোট বাকি পাওনা</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-red-600">
            {formatTaka(summary.totalDue)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">বাকি থাকা গ্রাহক</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {summary.dueCount} জন
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">সর্বমোট বাকি আদায়</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {formatTaka(summary.totalCollected)}
          </div>
        </div>
      </div>

      {/* Master-Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Customer List (hidden on mobile when a customer is opened) */}
        <div
          className={`lg:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden ${
            activeCustomer ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">গ্রাহকদের বাকি তালিকা</h2>
              <button
                type="button"
                onClick={() =>
                  onOpenNewCustomer((created) => onSelectCustomer(created.id))
                }
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>নতুন খাতা</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="নাম বা মোবাইল নম্বর খুঁজুন..."
                className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: 'সবাই' },
                  { id: 'due', label: 'বাকি আছে' },
                  { id: 'settled', label: 'পরিশোধিত' },
                ] as { id: DueFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDueFilter(tab.id)}
                  className={`min-h-[34px] rounded-md text-xs font-semibold transition-colors ${
                    dueFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredCustomers.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <BookOpen className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">
                {customers.length === 0
                  ? 'এখনো কোনো বাকির খাতা খোলা হয়নি'
                  : 'এই তালিকায় কোনো গ্রাহক নেই'}
              </p>
              {customers.length === 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenNewCustomer((created) => onSelectCustomer(created.id))
                  }
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন বাকির খাতা খুলুন</span>
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {filteredCustomers.map((c) => {
                const isSelected = activeCustomer?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectCustomer(c.id)}
                    className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                      isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{c.name}</div>
                      <div className="text-xs text-slate-500 font-mono truncate">
                        {c.phone}
                        {c.address ? ` · ${c.address}` : ''}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`text-sm font-bold font-mono tabular-nums ${
                          c.totalDue > 0 ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      >
                        {c.totalDue > 0 ? formatTaka(c.totalDue) : 'পরিশোধিত'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {formatDateBangla(c.lastActivityAt.slice(0, 10))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Customer Detailed Ledger (খাতার বিবরণ) */}
        <div
          className={`lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden ${
            activeCustomer ? 'block' : 'hidden lg:block'
          }`}
        >
          {!activeCustomer ? (
            <div className="p-12 text-center space-y-2">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-700">
                গ্রাহকের খাতার বিবরণ দেখতে বাম পাশ থেকে নির্বাচন করুন
              </div>
              <p className="text-xs text-slate-500">
                প্রতিটি বাকি ক্রয় ও পরিশোধের সম্পূর্ণ হিসাব এখানে দেখা যাবে।
              </p>
            </div>
          ) : (
            <div>
              {/* Customer Header */}
              <div className="p-5 border-b border-slate-200 space-y-4">
                <button
                  type="button"
                  onClick={() => onSelectCustomer(null)}
                  className="lg:hidden inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>গ্রাহক তালিকায় ফিরুন</span>
                </button>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-slate-900">{activeCustomer.name}</h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Phone className="w-3.5 h-3.5" />
                        {activeCustomer.phone}
                      </span>
                      {activeCustomer.address && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {activeCustomer.address}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <div className="text-xs text-slate-500">বর্তমান মোট বাকি</div>
                    <div
                      className={`text-2xl font-bold font-mono tabular-nums ${
                        activeCustomer.totalDue > 0 ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      {formatTaka(activeCustomer.totalDue)}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={activeCustomer.totalDue <= 0}
                    onClick={() => onOpenCollectBaki(activeCustomer.id)}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <ArrowDownLeft className="w-4 h-4" />
                    <span>বাকি জমা নিন / টাকা পরিশোধ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setManualDate(getTodayISO());
                      setManualAmount('');
                      setManualNote('');
                      setShowManualBakiModal(true);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>নতুন বাকি লিখুন</span>
                  </button>
                </div>
              </div>

              {/* Ledger History Table */}
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">খাতার বিবরণ (লেনদেন ইতিহাস)</span>
                <span className="text-xs text-slate-500">{customerLedger.length} টি এন্ট্রি</span>
              </div>

              {customerLedger.length === 0 ? (
                <div className="p-8 text-center space-y-1.5">
                  <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm text-slate-600">এই গ্রাহকের কোনো লেনদেন এখনো নেই।</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-2.5 px-4 text-left">তারিখ ও বিবরণ</th>
                        <th className="py-2.5 px-4 text-right">বাকি (+)</th>
                        <th className="py-2.5 px-4 text-right">জমা (-)</th>
                        <th className="py-2.5 px-4 text-right">জের / বাকি</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {customerLedger.map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <div className="text-xs font-semibold text-slate-800">
                              {entry.type === 'baki_given' ? 'বাকি ক্রয়' : 'টাকা জমা / আদায়'}
                              {entry.invoiceNo ? ` · ${entry.invoiceNo}` : ''}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {formatDateBangla(entry.date)}
                              {entry.note ? ` · ${entry.note}` : ''}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-red-600 whitespace-nowrap">
                            {entry.type === 'baki_given' ? `+${formatTaka(entry.amount)}` : '—'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                            {entry.type === 'baki_collected'
                              ? `-${formatTaka(entry.amount)}`
                              : '—'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                            {formatTaka(entry.runningBalance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Manual Baki Entry Modal */}
      {showManualBakiModal && activeCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">হাতে বাকি যোগ করুন</h3>
                <p className="text-xs text-slate-500">গ্রাহক: {activeCustomer.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowManualBakiModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveManualBaki} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  বাকি টাকার পরিমাণ (৳) *
                </label>
                <input
                  type="number"
                  step="any"
                  min="1"
                  required
                  value={manualAmount}
                  onChange={(e) => setManualAmount(e.target.value)}
                  placeholder="০"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-base font-bold font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">তারিখ</label>
                <input
                  type="date"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  বিবরণ / নোট
                </label>
                <input
                  type="text"
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="যেমন: খুচরা বাকি বা পুরনো হিসাব"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowManualBakiModal(false)}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold"
                >
                  বাকি যোগ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
