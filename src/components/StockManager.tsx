import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  Package,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  PRODUCT_CATEGORIES,
  PRODUCT_UNITS,
  Product,
  ProductCategory,
  ProductUnit,
  StockInRecord,
} from '../types/shop';
import { formatDateBangla, formatNumber, formatTaka } from '../utils/formatters';

interface StockManagerProps {
  products: Product[];
  stockIns: StockInRecord[];
  onOpenStockIn: (productId?: string) => void;
  onUpdateProduct: (
    productId: string,
    updates: Partial<
      Pick<
        Product,
        'name' | 'category' | 'unit' | 'defaultSellPrice' | 'avgCostPrice' | 'lowStockThreshold'
      >
    >
  ) => void;
  onDeleteProduct: (productId: string) => void;
}

export const StockManager: React.FC<StockManagerProps> = ({
  products,
  stockIns,
  onOpenStockIn,
  onUpdateProduct,
  onDeleteProduct,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Edit form state
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<ProductCategory>('চাল');
  const [editUnit, setEditUnit] = useState<ProductUnit>('কেজি');
  const [editBuyPrice, setEditBuyPrice] = useState('');
  const [editSellPrice, setEditSellPrice] = useState('');
  const [editThreshold, setEditThreshold] = useState('');

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setEditName(p.name);
    setEditCategory(p.category);
    setEditUnit(p.unit);
    setEditBuyPrice(String(p.avgCostPrice));
    setEditSellPrice(String(p.defaultSellPrice));
    setEditThreshold(String(p.lowStockThreshold));
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editName.trim()) return;
    onUpdateProduct(editingProduct.id, {
      name: editName.trim(),
      category: editCategory,
      unit: editUnit,
      avgCostPrice: Math.max(0, Number(editBuyPrice) || 0),
      defaultSellPrice: Math.max(0, Number(editSellPrice) || 0),
      lowStockThreshold: Math.max(0, Number(editThreshold) || 0),
    });
    setEditingProduct(null);
  };

  const summary = useMemo(() => {
    const totalItems = products.length;
    const totalCostValue = products.reduce((s, p) => s + p.quantity * p.avgCostPrice, 0);
    const totalSellValue = products.reduce((s, p) => s + p.quantity * p.defaultSellPrice, 0);
    const lowStockCount = products.filter((p) => p.quantity <= p.lowStockThreshold).length;
    return { totalItems, totalCostValue, totalSellValue, lowStockCount };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
        if (onlyLowStock && p.quantity > p.lowStockThreshold) return false;
        if (q && !p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aLow = a.quantity <= a.lowStockThreshold ? 0 : 1;
        const bLow = b.quantity <= b.lowStockThreshold ? 0 : 1;
        if (aLow !== bLow) return aLow - bLow;
        return a.name.localeCompare(b.name, 'bn');
      });
  }, [products, search, categoryFilter, onlyLowStock]);

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">মোট পণ্যের ধরন</div>
          <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
            {summary.totalItems} টি
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">মজুদ স্টকের ক্রয়মূল্য</div>
          <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
            {formatTaka(summary.totalCostValue)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">সম্ভাব্য বিক্রয়মূল্য</div>
          <div className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-700">
            {formatTaka(summary.totalSellValue)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">কম স্টক সতর্কতা</div>
          <div
            className={`mt-1 text-xl font-bold font-mono tabular-nums ${
              summary.lowStockCount > 0 ? 'text-amber-600' : 'text-emerald-700'
            }`}
          >
            {summary.lowStockCount} টি
          </div>
        </div>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="পণ্যের নাম দিয়ে খুঁজুন..."
              className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="all">সব ক্যাটাগরি</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyLowStock((prev) => !prev)}
            className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors ${
              onlyLowStock
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>শুধু কম স্টক ({summary.lowStockCount})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenStockIn()}
          className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <PackagePlus className="w-4 h-4" />
          <span>+ মাল ইন করুন</span>
        </button>
      </div>

      {/* Stock List */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Package className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="text-sm font-semibold text-slate-800">
              {products.length === 0 ? 'দোকানে এখনো কোনো পণ্য যোগ করা হয়নি' : 'কোনো পণ্য পাওয়া যায়নি'}
            </div>
            <p className="text-xs text-slate-500">
              {products.length === 0
                ? 'শুরু করতে "+ মাল ইন করুন" বাটনে ক্লিক করে প্রথম পণ্য যোগ করুন।'
                : 'অন্য নাম বা ক্যাটাগরি দিয়ে খুঁজে দেখুন।'}
            </p>
            {products.length === 0 && (
              <button
                type="button"
                onClick={() => onOpenStockIn()}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>প্রথম মাল ইন করুন</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 text-left">পণ্যের নাম ও ক্যাটাগরি</th>
                    <th className="py-3 px-4 text-right">বর্তমান স্টক</th>
                    <th className="py-3 px-4 text-right">গড় ক্রয় দর</th>
                    <th className="py-3 px-4 text-right">বিক্রয় দর</th>
                    <th className="py-3 px-4 text-right">মোট স্টক মূল্য</th>
                    <th className="py-3 px-4 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((p) => {
                    const isLow = p.quantity <= p.lowStockThreshold;
                    const stockVal = p.quantity * p.avgCostPrice;
                    const unitProfit = p.defaultSellPrice - p.avgCostPrice;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/75">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{p.name}</div>
                          <div className="text-xs text-slate-500 flex items-center gap-1.5">
                            <span>{p.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>প্রতি {p.unit} লাভ: {formatTaka(unitProfit)}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div
                            className={`font-mono font-bold tabular-nums ${
                              p.quantity === 0
                                ? 'text-red-600'
                                : isLow
                                ? 'text-amber-700'
                                : 'text-slate-900'
                            }`}
                          >
                            {formatNumber(p.quantity)} {p.unit}
                          </div>
                          {isLow && (
                            <div className="text-[11px] text-amber-700 font-medium inline-flex items-center gap-1 justify-end">
                              <AlertTriangle className="w-3 h-3" />
                              <span>{p.quantity === 0 ? 'স্টক শেষ' : 'কম স্টক'}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {formatTaka(p.avgCostPrice)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                          {formatTaka(p.defaultSellPrice)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {formatTaka(stockVal)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenStockIn(p.id)}
                              className="min-h-[36px] px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 whitespace-nowrap"
                            >
                              + স্টক
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                              aria-label={`${p.name} সম্পাদনা`}
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Rows */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredProducts.map((p) => {
                const isLow = p.quantity <= p.lowStockThreshold;
                return (
                  <div key={p.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900">{p.name}</div>
                        <div className="text-xs text-slate-500">
                          {p.category} · ক্রয়: {formatTaka(p.avgCostPrice)} · বিক্রয়:{' '}
                          {formatTaka(p.defaultSellPrice)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`text-sm font-bold font-mono tabular-nums ${
                            p.quantity === 0
                              ? 'text-red-600'
                              : isLow
                              ? 'text-amber-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {formatNumber(p.quantity)} {p.unit}
                        </div>
                        {isLow && (
                          <div className="text-[11px] text-amber-700 font-medium flex items-center justify-end gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            <span>{p.quantity === 0 ? 'স্টক শেষ' : 'কম স্টক'}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs text-slate-500 font-mono tabular-nums">
                        মোট মূল্য: {formatTaka(p.quantity * p.avgCostPrice)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
                        >
                          সম্পাদনা
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenStockIn(p.id)}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
                        >
                          + স্টক যোগ
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Recent Stock In History */}
      {stockIns.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-bold text-slate-900">সাম্প্রতিক মাল ইন (ক্রয়) ইতিহাস</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4 text-left">তারিখ</th>
                  <th className="py-2.5 px-4 text-left">পণ্য ও সাপ্লায়ার</th>
                  <th className="py-2.5 px-4 text-right">পরিমাণ</th>
                  <th className="py-2.5 px-4 text-right">দর</th>
                  <th className="py-2.5 px-4 text-right">মোট খরচ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stockIns.slice(0, 10).map((si) => (
                  <tr key={si.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateBangla(si.date)}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-900">{si.productName}</div>
                      {si.supplierName && (
                        <div className="text-xs text-slate-500">সাপ্লায়ার: {si.supplierName}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      +{formatNumber(si.quantity)} {si.unit}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatTaka(si.buyPricePerUnit)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {formatTaka(si.totalCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">পণ্যের তথ্য সম্পাদনা</h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-5 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">পণ্যের নাম</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">ক্যাটাগরি</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as ProductCategory)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">একক</label>
                  <select
                    value={editUnit}
                    onChange={(e) => setEditUnit(e.target.value as ProductUnit)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    {PRODUCT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">গড় ক্রয় দর</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={editBuyPrice}
                    onChange={(e) => setEditBuyPrice(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">বিক্রয় দর</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={editSellPrice}
                    onChange={(e) => setEditSellPrice(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">কম স্টক সীমা</label>
                  <input
                    type="number"
                    min="0"
                    value={editThreshold}
                    onChange={(e) => setEditThreshold(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteProduct(editingProduct.id);
                    setEditingProduct(null);
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>মুছুন</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
                  >
                    সেভ করুন
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
