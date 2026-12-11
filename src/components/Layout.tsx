import React from 'react';
import {
  BookOpen,
  FileBarChart2,
  LayoutDashboard,
  PackagePlus,
  Plus,
  ShoppingCart,
  Store,
  Trash2,
} from 'lucide-react';
import { TabId } from '../types/shop';

interface LayoutProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  shopName: string;
  isDemoData: boolean;
  lowStockCount: number;
  onQuickNewSale: () => void;
  onRequestClearDemo: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: TabId; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'ড্যাশবোর্ড', shortLabel: 'ড্যাশবোর্ড', icon: LayoutDashboard },
  { id: 'pos', label: 'বিক্রি / POS', shortLabel: 'বিক্রি', icon: ShoppingCart },
  { id: 'stock', label: 'মাল ইন / স্টক', shortLabel: 'স্টক', icon: PackagePlus },
  { id: 'baki', label: 'বাকির খাতা', shortLabel: 'বাকি খাতা', icon: BookOpen },
  { id: 'reports', label: 'রিপোর্ট ও ব্যাকআপ', shortLabel: 'রিপোর্ট', icon: FileBarChart2 },
];

const PAGE_TITLES: Record<TabId, string> = {
  dashboard: 'ড্যাশবোর্ড (সারসংক্ষেপ)',
  pos: 'সেল / বিক্রি এন্ট্রি (POS)',
  stock: 'মাল ইন ও স্টক তালিকা',
  baki: 'বাকির খাতা (গ্রাহক হিসাব)',
  reports: 'রিপোর্ট ও ডেটা ব্যাকআপ',
};

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onTabChange,
  shopName,
  isDemoData,
  lowStockCount,
  onQuickNewSale,
  onRequestClearDemo,
  children,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200">
          <div className="w-9 h-9 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold text-slate-900 truncate whitespace-nowrap">
              {shopName || 'মুদি খাতা'}
            </div>
            <div className="text-xs text-slate-500 truncate whitespace-nowrap">
              দোকানের হিসাব ও বাকি খাতা
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="প্রধান মেনু">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg flex items-center justify-between text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-emerald-700' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </span>
                {item.id === 'stock' && lowStockCount > 0 && (
                  <span className="text-xs font-mono font-semibold text-amber-700 tabular-nums">
                    {lowStockCount} কম
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2">
          {isDemoData && (
            <button
              type="button"
              onClick={onRequestClearDemo}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>ডেমো ডেটা মুছুন</span>
            </button>
          )}
          <div className="text-xs text-slate-500 leading-relaxed px-1">
            সব হিসাব ব্রাউজারে সংরক্ষিত থাকে। নিয়মিত ব্যাকআপ ডাউনলোড রাখুন।
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Header Bar (single row, compact on mobile) */}
        <header className="sticky top-0 z-20 h-13 lg:h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </div>
            <h1 className="text-base lg:text-lg font-bold text-slate-900 truncate">
              <span className="lg:hidden">{shopName || 'মুদি খাতা'}</span>
              <span className="hidden lg:inline">{PAGE_TITLES[activeTab]}</span>
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isDemoData && (
              <button
                type="button"
                onClick={onRequestClearDemo}
                className="lg:hidden min-h-[40px] px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-xs font-medium whitespace-nowrap shrink-0"
              >
                ডেমো মুছুন
              </button>
            )}
            <button
              type="button"
              onClick={onQuickNewSale}
              className="min-h-[40px] lg:min-h-[42px] px-3.5 lg:px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-xs lg:text-sm font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>নতুন বিক্রি</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 py-5 lg:px-8 lg:py-7 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
        aria-label="মোবাইল মেনু"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 transition-colors relative ${
                isActive ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
