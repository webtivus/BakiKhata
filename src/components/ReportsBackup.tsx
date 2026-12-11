import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Search,
  Store,
  Trash2,
  Upload,
} from 'lucide-react';
import { ShopData, ShopProfile } from '../types/shop';
import {
  formatDateBangla,
  formatTaka,
  getOffsetDateISO,
  getTodayISO,
  isSameMonth,
} from '../utils/formatters';

interface ReportsBackupProps {
  data: ShopData;
  onImportBackup: (imported: ShopData) => void;
  onUpdateProfile: (profile: ShopProfile) => void;
  onRequestClearDemo: () => void;
  onRestoreDemo: () => void;
}

type TxTypeFilter = 'all' | 'sale' | 'stock_in' | 'baki_given' | 'baki_collected';
type DateRangePreset = 'today' | '7days' | 'month' | 'all' | 'custom';

interface UnifiedTransaction {
  id: string;
  date: string;
  createdAt: string;
  type: Exclude<TxTypeFilter, 'all'>;
  typeLabel: string;
  title: string;
  subtitle: string;
  amount: number;
  profit?: number;
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCSV(val: string | number | undefined): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const ReportsBackup: React.FC<ReportsBackupProps> = ({
  data,
  onImportBackup,
  onUpdateProfile,
  onRequestClearDemo,
  onRestoreDemo,
}) => {
  const today = getTodayISO();
  const [typeFilter, setTypeFilter] = useState<TxTypeFilter>('all');
  const [datePreset, setDatePreset] = useState<DateRangePreset>('month');
  const [fromDate, setFromDate] = useState(getOffsetDateISO(-30));
  const [toDate, setToDate] = useState(today);
  const [search, setSearch] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Shop Profile editing
  const [shopName, setShopName] = useState(data.profile.shopName);
  const [ownerName, setOwnerName] = useState(data.profile.ownerName);
  const [phone, setPhone] = useState(data.profile.phone);
  const [address, setAddress] = useState(data.profile.address);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const allTransactions = useMemo<UnifiedTransaction[]>(() => {
    const list: UnifiedTransaction[] = [];

    for (const s of data.sales) {
      const itemText = s.items.map((i) => `${i.productName} (${i.quantity})`).join(', ');
      list.push({
        id: `tx_${s.id}`,
        date: s.date,
        createdAt: s.createdAt,
        type: 'sale',
        typeLabel: s.bakiAmount > 0 ? 'বিক্রি (বাকি)' : 'বিক্রি (নগদ)',
        title: `${s.invoiceNo} · ${itemText}`,
        subtitle: s.customerName ? `গ্রাহক: ${s.customerName}` : 'নগদ ক্রেতা',
        amount: s.totalAmount,
        profit: s.totalProfit,
      });
    }

    for (const si of data.stockIns) {
      list.push({
        id: `tx_${si.id}`,
        date: si.date,
        createdAt: si.createdAt,
        type: 'stock_in',
        typeLabel: 'মাল ইন (স্টক)',
        title: `${si.productName} (+${si.quantity} ${si.unit})`,
        subtitle: si.supplierName ? `সাপ্লায়ার: ${si.supplierName}` : 'ক্রয় চালান',
        amount: si.totalCost,
      });
    }

    for (const b of data.bakiEntries) {
      list.push({
        id: `tx_${b.id}`,
        date: b.date,
        createdAt: b.createdAt,
        type: b.type,
        typeLabel: b.type === 'baki_given' ? 'বাকি দেওয়া' : 'বাকি আদায়',
        title: b.customerName,
        subtitle: b.note || (b.invoiceNo ? `বিল: ${b.invoiceNo}` : 'খাতার এন্ট্রি'),
        amount: b.amount,
      });
    }

    return list.sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [data]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sevenDaysAgo = getOffsetDateISO(-6);

    return allTransactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;

      if (datePreset === 'today' && tx.date !== today) return false;
      if (datePreset === '7days' && (tx.date < sevenDaysAgo || tx.date > today)) return false;
      if (datePreset === 'month' && !isSameMonth(tx.date, today)) return false;
      if (datePreset === 'custom') {
        if (fromDate && tx.date < fromDate) return false;
        if (toDate && tx.date > toDate) return false;
      }

      if (
        q &&
        !tx.title.toLowerCase().includes(q) &&
        !tx.subtitle.toLowerCase().includes(q) &&
        !tx.typeLabel.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allTransactions, typeFilter, datePreset, fromDate, toDate, search, today]);

  const filteredTotals = useMemo(() => {
    let salesSum = 0;
    let profitSum = 0;
    let stockInSum = 0;
    let bakiGivenSum = 0;
    let bakiCollectedSum = 0;

    for (const tx of filteredTransactions) {
      if (tx.type === 'sale') {
        salesSum += tx.amount;
        profitSum += tx.profit ?? 0;
      } else if (tx.type === 'stock_in') {
        stockInSum += tx.amount;
      } else if (tx.type === 'baki_given') {
        bakiGivenSum += tx.amount;
      } else if (tx.type === 'baki_collected') {
        bakiCollectedSum += tx.amount;
      }
    }
    return { salesSum, profitSum, stockInSum, bakiGivenSum, bakiCollectedSum };
  }, [filteredTransactions]);

  const handleExportJSON = () => {
    const json = JSON.stringify(data, null, 2);
    downloadBlob(json, `mudi-khata-backup-${today}.json`, 'application/json;charset=utf-8');
    setStatusMessage({ type: 'ok', text: 'সম্পূর্ণ JSON ব্যাকআপ ডাউনলোড হয়েছে।' });
  };

  const handleExportTransactionsCSV = () => {
    const header = ['তারিখ', 'ধরন', 'বিবরণ', 'গ্রাহক / সাপ্লায়ার', 'টাকা (৳)', 'লাভ (৳)'];
    const rows = filteredTransactions.map((tx) => [
      tx.date,
      tx.typeLabel,
      tx.title,
      tx.subtitle,
      tx.amount,
      tx.profit ?? '',
    ]);
    const csv =
      '\uFEFF' +
      [header, ...rows].map((row) => row.map(escapeCSV).join(',')).join('\n');
    downloadBlob(csv, `mudi-khata-transactions-${today}.csv`, 'text/csv;charset=utf-8');
    setStatusMessage({ type: 'ok', text: 'লেনদেনের CSV রিপোর্ট ডাউনলোড হয়েছে।' });
  };

  const handleExportStockAndBakiCSV = () => {
    const header = ['ধরন', 'নাম', 'ক্যাটাগরি / ফোন', 'পরিমাণ / ঠিকানা', 'দর / বাকি (৳)'];
    const stockRows = data.products.map((p) => [
      'স্টক পণ্য',
      p.name,
      p.category,
      `${p.quantity} ${p.unit}`,
      `ক্রয়: ${p.avgCostPrice} / বিক্রয়: ${p.defaultSellPrice}`,
    ]);
    const customerRows = data.customers.map((c) => [
      'বাকি গ্রাহক',
      c.name,
      c.phone,
      c.address ?? '',
      c.totalDue,
    ]);
    const csv =
      '\uFEFF' +
      [header, ...stockRows, ...customerRows]
        .map((row) => row.map(escapeCSV).join(','))
        .join('\n');
    downloadBlob(csv, `mudi-khata-stock-baki-${today}.csv`, 'text/csv;charset=utf-8');
    setStatusMessage({ type: 'ok', text: 'স্টক ও বাকি গ্রাহকের CSV ডাউনলোড হয়েছে।' });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ShopData;
        if (
          !parsed ||
          !Array.isArray(parsed.products) ||
          !Array.isArray(parsed.sales) ||
          !Array.isArray(parsed.customers) ||
          !Array.isArray(parsed.bakiEntries)
        ) {
          setStatusMessage({
            type: 'err',
            text: 'সঠিক মুদি খাতা JSON ব্যাকআপ ফাইল নির্বাচন করুন।',
          });
          return;
        }
        onImportBackup(parsed);
        setShopName(parsed.profile?.shopName ?? 'আমার মুদি দোকান');
        setOwnerName(parsed.profile?.ownerName ?? '');
        setPhone(parsed.profile?.phone ?? '');
        setAddress(parsed.profile?.address ?? '');
        setStatusMessage({
          type: 'ok',
          text: 'ব্যাকআপ ডেটা সফলভাবে রিস্টোর করা হয়েছে!',
        });
      } catch {
        setStatusMessage({
          type: 'err',
          text: 'ফাইলটি পড়া যায়নি। অনুগ্রহ করে বৈধ JSON ব্যাকআপ ফাইল দিন।',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      shopName: shopName.trim() || 'আমার মুদি দোকান',
      ownerName: ownerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
    });
    setStatusMessage({ type: 'ok', text: 'দোকানের তথ্য সংরক্ষণ করা হয়েছে।' });
  };

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium flex items-center justify-between gap-3 ${
            statusMessage.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {statusMessage.text}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-semibold underline"
          >
            বন্ধ
          </button>
        </div>
      )}

      {/* Backup, Restore & Shop Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Data Backup & Restore Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">ডেটা ব্যাকআপ ও রিস্টোর</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              আপনার দোকানের সব হিসাব নিরাপদ রাখতে নিয়মিত JSON বা CSV ব্যাকআপ ডাউনলোড করুন।
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExportJSON}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>JSON ব্যাকআপ ডাউনলোড</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>JSON ব্যাকআপ রিস্টোর</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={handleExportTransactionsCSV}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>লেনদেন CSV ডাউনলোড</span>
            </button>

            <button
              type="button"
              onClick={handleExportStockAndBakiCSV}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4 text-slate-600 shrink-0" />
              <span>স্টক ও বাকি CSV</span>
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={onRequestClearDemo}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>সব ডেটা মুছে নতুন শুরু করুন</span>
            </button>

            {!data.isDemoData && (
              <button
                type="button"
                onClick={onRestoreDemo}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>নমুনা ডেমো ডেটা লোড করুন</span>
              </button>
            )}
          </div>
        </div>

        {/* Shop Profile Settings */}
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-xl border border-slate-200 p-5 space-y-3.5"
        >
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-emerald-700" />
            <h2 className="text-base font-bold text-slate-900">দোকানের তথ্য (রসিদে প্রদর্শিত)</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">দোকানের নাম</label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">মালিকের নাম</label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">মোবাইল নম্বর</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ঠিকানা</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              তথ্য সেভ করুন
            </button>
          </div>
        </form>
      </div>

      {/* Filterable Transaction History */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">সকল লেনদেনের রিপোর্ট</h2>
              <p className="text-xs text-slate-500">
                তারিখ ও ধরন অনুযায়ী বিক্রি, মাল ইন এবং বাকি হিসাব দেখুন
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="পণ্য, বিল বা গ্রাহক খুঁজুন..."
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            {/* Transaction Type Tabs */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              {(
                [
                  { id: 'all', label: 'সব' },
                  { id: 'sale', label: 'বিক্রি' },
                  { id: 'stock_in', label: 'মাল ইন' },
                  { id: 'baki_given', label: 'বাকি দেওয়া' },
                  { id: 'baki_collected', label: 'বাকি আদায়' },
                ] as { id: TxTypeFilter; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    typeFilter === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Date Preset & Custom Range */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'today', label: 'আজ' },
                  { id: '7days', label: '৭ দিন' },
                  { id: 'month', label: 'এই মাস' },
                  { id: 'all', label: 'সর্বমোট' },
                  { id: 'custom', label: 'কাস্টম তারিখ' },
                ] as { id: DateRangePreset; label: string }[]
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDatePreset(d.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-md border text-xs font-medium whitespace-nowrap ${
                    datePreset === d.id
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-800 font-semibold'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {datePreset === 'custom' && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-600">শুরু:</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-600">শেষ:</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 font-mono"
                />
              </div>
            </div>
          )}

          {/* Filtered Summary Totals */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
            <div>
              <span className="text-slate-500 block">মোট বিক্রি (লাভ)</span>
              <span className="font-mono font-bold tabular-nums text-slate-900">
                {formatTaka(filteredTotals.salesSum)}
              </span>{' '}
              <span className="font-mono font-semibold text-emerald-700">
                (+{formatTaka(filteredTotals.profitSum)})
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">মোট মাল ইন</span>
              <span className="font-mono font-bold tabular-nums text-slate-900">
                {formatTaka(filteredTotals.stockInSum)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">বাকি দেওয়া হয়েছে</span>
              <span className="font-mono font-bold tabular-nums text-red-600">
                {formatTaka(filteredTotals.bakiGivenSum)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">বাকি আদায় হয়েছে</span>
              <span className="font-mono font-bold tabular-nums text-emerald-700">
                {formatTaka(filteredTotals.bakiCollectedSum)}
              </span>
            </div>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            নির্বাচিত ফিল্টারে কোনো লেনদেন পাওয়া যায়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 text-left">তারিখ</th>
                  <th className="py-3 px-4 text-left">ধরন</th>
                  <th className="py-3 px-4 text-left">বিবরণ</th>
                  <th className="py-3 px-4 text-right">টাকা</th>
                  <th className="py-3 px-4 text-right">লাভ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateBangla(tx.date)}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          tx.type === 'baki_given'
                            ? 'text-red-600'
                            : tx.type === 'baki_collected' || tx.type === 'sale'
                            ? 'text-emerald-700'
                            : 'text-slate-700'
                        }
                      >
                        {tx.typeLabel}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-sm font-medium text-slate-900">{tx.title}</div>
                      <div className="text-xs text-slate-500">{tx.subtitle}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                      {formatTaka(tx.amount)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                      {tx.profit !== undefined ? `+${formatTaka(tx.profit)}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
