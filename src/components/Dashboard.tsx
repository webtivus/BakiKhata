import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Package,
  PackagePlus,
  Plus,
  ShoppingCart,
  TrendingUp,
  UserPlus,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PeriodFilter, ShopData } from '../types/shop';
import {
  formatNumber,
  formatShortDate,
  formatTaka,
  getOffsetDateISO,
  getTodayISO,
  isSameMonth,
} from '../utils/formatters';

interface DashboardProps {
  data: ShopData;
  onNewSale: () => void;
  onOpenStockIn: (productId?: string) => void;
  onOpenCollectBaki: (customerId?: string) => void;
  onOpenNewCustomer: () => void;
  onNavigateBakiCustomer: (customerId: string) => void;
  onNavigateTab: (tab: 'stock' | 'baki' | 'reports') => void;
}

const PERIOD_LABELS: Record<PeriodFilter, string> = {
  today: 'আজ',
  month: 'এই মাস',
  all: 'সর্বমোট',
};

export const Dashboard: React.FC<DashboardProps> = ({
  data,
  onNewSale,
  onOpenStockIn,
  onOpenCollectBaki,
  onOpenNewCustomer,
  onNavigateBakiCustomer,
  onNavigateTab,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('today');
  const today = getTodayISO();

  const metrics = useMemo(() => {
    const matchesPeriod = (dateISO: string) => {
      if (period === 'today') return dateISO === today;
      if (period === 'month') return isSameMonth(dateISO, today);
      return true;
    };

    const filteredSales = data.sales.filter((s) => matchesPeriod(s.date));
    const filteredStockIns = data.stockIns.filter((si) => matchesPeriod(si.date));
    const filteredCollections = data.bakiEntries.filter(
      (b) => b.type === 'baki_collected' && matchesPeriod(b.date)
    );

    const totalStockInValue = filteredStockIns.reduce((sum, s) => sum + s.totalCost, 0);
    const totalSalesValue = filteredSales.reduce((sum, s) => sum + s.totalAmount, 0);
    const totalProfit = filteredSales.reduce((sum, s) => sum + s.totalProfit, 0);
    const cashReceivedFromSales = filteredSales.reduce((sum, s) => sum + s.paidAmount, 0);
    const bakiGivenInSales = filteredSales.reduce((sum, s) => sum + s.bakiAmount, 0);
    const bakiCollected = filteredCollections.reduce((sum, b) => sum + b.amount, 0);

    const totalCustomerDue = data.customers.reduce((sum, c) => sum + c.totalDue, 0);
    const dueCustomerCount = data.customers.filter((c) => c.totalDue > 0).length;

    const totalInventoryValue = data.products.reduce(
      (sum, p) => sum + p.quantity * p.avgCostPrice,
      0
    );

    const profitMargin =
      totalSalesValue > 0 ? Math.round((totalProfit / totalSalesValue) * 1000) / 10 : 0;

    return {
      totalStockInValue,
      stockInCount: filteredStockIns.length,
      totalSalesValue,
      salesCount: filteredSales.length,
      totalProfit,
      profitMargin,
      cashReceivedFromSales,
      bakiGivenInSales,
      bakiCollected,
      totalCustomerDue,
      dueCustomerCount,
      totalInventoryValue,
    };
  }, [data, period, today]);

  // Last 7 days Daily Sales vs Profit chart data
  const dailyChartData = useMemo(() => {
    const days: { date: string; label: string; sales: number; profit: number }[] = [];
    for (let i = -6; i <= 0; i++) {
      const iso = getOffsetDateISO(i);
      const daySales = data.sales.filter((s) => s.date === iso);
      days.push({
        date: iso,
        label: i === 0 ? 'আজ' : formatShortDate(iso),
        sales: Math.round(daySales.reduce((s, x) => s + x.totalAmount, 0)),
        profit: Math.round(daySales.reduce((s, x) => s + x.totalProfit, 0)),
      });
    }
    return days;
  }, [data.sales]);

  // Stock value by category chart data
  const categoryStockData = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of data.products) {
      const val = p.quantity * p.avgCostPrice;
      if (val > 0) {
        map.set(p.category, (map.get(p.category) ?? 0) + val);
      }
    }
    return Array.from(map.entries())
      .map(([category, value]) => ({ category, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [data.products]);

  const lowStockProducts = useMemo(
    () =>
      data.products
        .filter((p) => p.quantity <= p.lowStockThreshold)
        .sort((a, b) => a.quantity - b.quantity),
    [data.products]
  );

  const topDueCustomers = useMemo(
    () =>
      data.customers
        .filter((c) => c.totalDue > 0)
        .sort((a, b) => b.totalDue - a.totalDue)
        .slice(0, 5),
    [data.customers]
  );

  const CATEGORY_COLORS = ['#047857', '#0d9488', '#0284c7', '#6366f1', '#d97706', '#64748b'];

  return (
    <div className="space-y-6">
      {/* Top Action & Period Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {/* Segmented Period Filter */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-lg self-start">
          {(['today', 'month', 'all'] as PeriodFilter[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              className={`min-h-[38px] px-4 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                period === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {PERIOD_LABELS[key]}
            </button>
          ))}
        </div>

        {/* Quick Actions Strip */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onNewSale}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>নতুন বিক্রি</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenStockIn()}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <PackagePlus className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>+ মাল ইন (স্টক)</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenCollectBaki()}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <ArrowDownLeft className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>+ বাকি আদায়</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewCustomer}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 text-slate-600 shrink-0" />
            <span>+ নতুন বাকির খাতা</span>
          </button>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Stock In */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>মোট মাল ক্রয় / ইন ({PERIOD_LABELS[period]})</span>
            <Package className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatTaka(metrics.totalStockInValue)}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{metrics.stockInCount}টি চালান</span>
            <span aria-hidden="true">·</span>
            <span>মজুদ স্টক: {formatTaka(metrics.totalInventoryValue)}</span>
          </div>
        </div>

        {/* KPI 2: Sales */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>মোট বিক্রি / সেল ({PERIOD_LABELS[period]})</span>
            <ShoppingCart className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatTaka(metrics.totalSalesValue)}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>নগদ: {formatTaka(metrics.cashReceivedFromSales)}</span>
            <span aria-hidden="true">·</span>
            <span>বাকি: {formatTaka(metrics.bakiGivenInSales)}</span>
          </div>
        </div>

        {/* KPI 3: Gross Profit */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>মোট লাভ / মুনাফা ({PERIOD_LABELS[period]})</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {formatTaka(metrics.totalProfit)}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{metrics.salesCount}টি বিক্রয় বিল</span>
            <span aria-hidden="true">·</span>
            <span>লাভের হার: {metrics.profitMargin}%</span>
          </div>
        </div>

        {/* KPI 4: Total Due / Baki */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>মোট বাকি পাওনা (সর্বমোট)</span>
            <Wallet className="w-4 h-4 text-red-500 shrink-0" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-red-600">
            {formatTaka(metrics.totalCustomerDue)}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{metrics.dueCustomerCount} জন গ্রাহক</span>
            <span aria-hidden="true">·</span>
            <span>{PERIOD_LABELS[period]} আদায়: {formatTaka(metrics.bakiCollected)}</span>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Chart 1: Daily Sales vs Profit (7 days) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">দৈনিক বিক্রি ও লাভ (গত ৭ দিন)</h2>
              <p className="text-xs text-slate-500">প্রতিদিনের মোট বিক্রয় বনাম নিট লাভ (টাকায়)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 self-start sm:self-auto"
            >
              <span>বিস্তারিত রিপোর্ট</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-68 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => `৳${val}`}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatTaka(Number(value) || 0),
                    name === 'sales' ? 'মোট বিক্রি' : 'মোট লাভ',
                  ]}
                />
                <Legend
                  formatter={(value) => (value === 'sales' ? 'মোট বিক্রি' : 'মোট লাভ')}
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                />
                <Bar dataKey="sales" name="sales" fill="#0f172a" radius={[4, 4, 0, 0]} maxBarSize={34} />
                <Bar dataKey="profit" name="profit" fill="#047857" radius={[4, 4, 0, 0]} maxBarSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Stock Value by Category + Baki Summary */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-bold text-slate-900">স্টক ও পুঁজির অবস্থান</h2>
              <button
                type="button"
                onClick={() => onNavigateTab('stock')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                সব স্টক
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">ক্যাটাগরি অনুযায়ী মজুদের ক্রয়মূল্য</p>
          </div>

          {categoryStockData.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              স্টক ডেটা নেই। "+ মাল ইন (স্টক)" থেকে পণ্য যোগ করুন।
            </div>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryStockData}
                  layout="vertical"
                  margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `৳${v}`}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={64}
                    tick={{ fill: '#334155', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [formatTaka(Number(value) || 0), 'স্টক মূল্য']}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={20}>
                    {categoryStockData.map((_, idx) => (
                      <Cell key={idx} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">বর্তমান দোকানের মোট মাল:</span>
            <span className="font-mono font-bold tabular-nums text-slate-900">
              {formatTaka(metrics.totalInventoryValue)}
            </span>
          </div>
        </div>
      </div>

      {/* Actionable Lists: Low Stock Alerts & Top Baki Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Low Stock Alert List */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <h2 className="text-base font-bold text-slate-900">কম স্টক সতর্কতা</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('stock')}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              স্টক তালিকা দেখুন
            </button>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              সব পণ্যের পর্যাপ্ত স্টক রয়েছে।
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockProducts.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{item.name}</div>
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-700 font-medium">
                        বাকি আছে: {formatNumber(item.quantity)} {item.unit}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenStockIn(item.id)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0"
                  >
                    + মাল ইন
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Due Customers */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-red-600 shrink-0" />
              <h2 className="text-base font-bold text-slate-900">শীর্ষ বাকি গ্রাহক</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('baki')}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              সব বাকি খাতা
            </button>
          </div>

          {topDueCustomers.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              কোনো গ্রাহকের কাছে বর্তমানে বাকি পাওনা নেই।
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {topDueCustomers.map((cust) => (
                <div
                  key={cust.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <button
                    type="button"
                    onClick={() => onNavigateBakiCustomer(cust.id)}
                    className="min-w-0 text-left flex-1"
                  >
                    <div className="text-sm font-semibold text-slate-900 truncate hover:text-emerald-700">
                      {cust.name}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      {cust.phone}
                      {cust.address ? ` · ${cust.address}` : ''}
                    </div>
                  </button>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-bold font-mono tabular-nums text-red-600">
                      {formatTaka(cust.totalDue)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenCollectBaki(cust.id)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold whitespace-nowrap"
                    >
                      আদায়
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
