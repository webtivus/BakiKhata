import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Printer, X } from 'lucide-react';
import {
  Customer,
  PRODUCT_CATEGORIES,
  PRODUCT_UNITS,
  Product,
  ProductCategory,
  ProductUnit,
  SaleRecord,
  ShopProfile,
} from '../types/shop';
import { AddCustomerInput, AddStockInInput } from '../hooks/useShopStore';
import { formatDateBangla, formatNumber, formatTaka, getTodayISO } from '../utils/formatters';

interface StockInModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  initialProductId?: string;
  onSave: (input: AddStockInInput) => void;
}

export const StockInModal: React.FC<StockInModalProps> = ({
  isOpen,
  onClose,
  products,
  initialProductId,
  onSave,
}) => {
  const [mode, setMode] = useState<'existing' | 'new'>(
    initialProductId || products.length > 0 ? 'existing' : 'new'
  );
  const [selectedProductId, setSelectedProductId] = useState<string>(initialProductId || '');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('চাল');
  const [unit, setUnit] = useState<ProductUnit>('কেজি');
  const [quantity, setQuantity] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [lowThreshold, setLowThreshold] = useState('5');
  const [supplier, setSupplier] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setDate(getTodayISO());
    setQuantity('');
    setSupplier('');
    setNote('');

    if (initialProductId) {
      const found = products.find((p) => p.id === initialProductId);
      if (found) {
        setMode('existing');
        setSelectedProductId(found.id);
        setName(found.name);
        setCategory(found.category);
        setUnit(found.unit);
        setBuyPrice(String(found.latestCostPrice));
        setSellPrice(String(found.defaultSellPrice));
        setLowThreshold(String(found.lowStockThreshold));
        return;
      }
    }

    if (products.length > 0) {
      const first = products[0];
      setMode('existing');
      setSelectedProductId(first.id);
      setName(first.name);
      setCategory(first.category);
      setUnit(first.unit);
      setBuyPrice(String(first.latestCostPrice));
      setSellPrice(String(first.defaultSellPrice));
      setLowThreshold(String(first.lowStockThreshold));
    } else {
      setMode('new');
      setSelectedProductId('');
      setName('');
      setCategory('চাল');
      setUnit('কেজি');
      setBuyPrice('');
      setSellPrice('');
      setLowThreshold('5');
    }
  }, [isOpen, initialProductId, products]);

  const handleSelectExisting = (id: string) => {
    setSelectedProductId(id);
    const found = products.find((p) => p.id === id);
    if (found) {
      setName(found.name);
      setCategory(found.category);
      setUnit(found.unit);
      setBuyPrice(String(found.latestCostPrice));
      setSellPrice(String(found.defaultSellPrice));
      setLowThreshold(String(found.lowStockThreshold));
    }
  };

  if (!isOpen) return null;

  const qtyNum = Number(quantity) || 0;
  const buyNum = Number(buyPrice) || 0;
  const sellNum = Number(sellPrice) || 0;
  const totalCost = qtyNum * buyNum;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'new' && !name.trim()) {
      setError('পণ্যের নাম লিখুন।');
      return;
    }
    if (mode === 'existing' && !selectedProductId) {
      setError('তালিকা থেকে একটি পণ্য নির্বাচন করুন।');
      return;
    }
    if (qtyNum <= 0) {
      setError('সঠিক পরিমাণ লিখুন (০-এর বেশি)।');
      return;
    }
    if (buyNum <= 0) {
      setError('ক্রয় মূল্য লিখুন।');
      return;
    }

    onSave({
      productId: mode === 'existing' ? selectedProductId : undefined,
      productName: name.trim(),
      category,
      unit,
      quantity: qtyNum,
      buyPricePerUnit: buyNum,
      sellPricePerUnit: sellNum > 0 ? sellNum : buyNum,
      lowStockThreshold: Math.max(0, Number(lowThreshold) || 5),
      supplierName: supplier.trim() || undefined,
      date,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">মাল ইন / স্টক যোগ করুন</h2>
            <p className="text-xs text-slate-500">নতুন পণ্য বা পূর্বের পণ্যের স্টক বাড়ান</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {products.length > 0 && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMode('existing');
                  if (!selectedProductId && products[0]) {
                    handleSelectExisting(products[0].id);
                  }
                }}
                className={`min-h-[40px] text-xs font-semibold rounded-md transition-colors ${
                  mode === 'existing'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                পুরনো পণ্যে স্টক যোগ
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('new');
                  setName('');
                  setBuyPrice('');
                  setSellPrice('');
                }}
                className={`min-h-[40px] text-xs font-semibold rounded-md transition-colors ${
                  mode === 'new'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                + নতুন পণ্য তৈরি
              </button>
            </div>
          )}

          {mode === 'existing' ? (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                পণ্য নির্বাচন করুন *
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => handleSelectExisting(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (বর্তমান: {formatNumber(p.quantity)} {p.unit})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  পণ্যের নাম *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="যেমন: মিনিকেট চাল, সয়াবিন তেল ১ লিটার"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    ক্যাটাগরি
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    একক (Unit)
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as ProductUnit)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {PRODUCT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                পরিমাণ ({unit}) *
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="০"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                ক্রয় মূল্য (৳) *
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={buyPrice}
                onChange={(e) => setBuyPrice(e.target.value)}
                placeholder="০"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                বিক্রয় মূল্য (৳)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
                placeholder="০"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                সাপ্লায়ার (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="মহাজন / কোম্পানির নাম"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">তারিখ</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          {mode === 'new' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                কম স্টক সতর্কতা সীমা ({unit})
              </label>
              <input
                type="number"
                min="0"
                value={lowThreshold}
                onChange={(e) => setLowThreshold(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          )}

          {totalCost > 0 && (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-sm">
              <span className="text-slate-600">মোট ক্রয় খরচ:</span>
              <span className="text-base font-bold font-mono tabular-nums text-slate-900">
                {formatTaka(totalCost)}
              </span>
            </div>
          )}

          {error && (
            <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
            >
              স্টক সংরক্ষণ করুন
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface CollectBakiModalProps {
  isOpen: boolean;
  onClose: () => void;
  customers: Customer[];
  initialCustomerId?: string;
  onCollect: (customerId: string, amount: number, date: string, note?: string) => void;
}

export const CollectBakiModal: React.FC<CollectBakiModalProps> = ({
  isOpen,
  onClose,
  customers,
  initialCustomerId,
  onCollect,
}) => {
  const dueCustomers = customers.filter((c) => c.totalDue > 0);
  const [customerId, setCustomerId] = useState(initialCustomerId || '');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setDate(getTodayISO());
    setNote('');
    const targetId =
      initialCustomerId ||
      (dueCustomers.length > 0 ? dueCustomers[0].id : customers[0]?.id || '');
    setCustomerId(targetId);
    const target = customers.find((c) => c.id === targetId);
    setAmount(target && target.totalDue > 0 ? String(target.totalDue) : '');
  }, [isOpen, initialCustomerId, customers]);

  if (!isOpen) return null;

  const selectedCustomer = customers.find((c) => c.id === customerId);
  const maxDue = selectedCustomer?.totalDue ?? 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount) || 0;
    if (!customerId || !selectedCustomer) {
      setError('গ্রাহক নির্বাচন করুন।');
      return;
    }
    if (numAmount <= 0) {
      setError('জমা টাকার পরিমাণ লিখুন।');
      return;
    }
    if (numAmount > maxDue) {
      setError(`সর্বোচ্চ বাকি ${formatTaka(maxDue)} এর বেশি জমা নেওয়া যাবে না।`);
      return;
    }
    onCollect(customerId, numAmount, date, note);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 max-h-[90vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">বাকি জমা নিন / টাকা পরিশোধ</h2>
            <p className="text-xs text-slate-500">গ্রাহকের বাকি হিসাব থেকে টাকা কমান</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {dueCustomers.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <p className="text-sm font-medium text-slate-800">কোনো গ্রাহকের কাছে বাকি পাওনা নেই</p>
              <p className="text-xs text-slate-500">সকল গ্রাহকের হিসাব পরিশোধিত আছে।</p>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  গ্রাহক নির্বাচন করুন *
                </label>
                <select
                  value={customerId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setCustomerId(nextId);
                    const nextCust = customers.find((c) => c.id === nextId);
                    setAmount(nextCust ? String(nextCust.totalDue) : '');
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {dueCustomers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — বাকি: {formatTaka(c.totalDue)}
                    </option>
                  ))}
                </select>
              </div>

              {selectedCustomer && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center justify-between">
                  <span className="text-xs font-medium text-red-800">বর্তমান মোট বাকি</span>
                  <span className="text-base font-bold font-mono tabular-nums text-red-700">
                    {formatTaka(selectedCustomer.totalDue)}
                  </span>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-slate-700">জমা টাকা (৳) *</label>
                  {maxDue > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAmount(String(Math.round(maxDue / 2)))}
                        className="text-xs font-medium text-emerald-700 hover:underline"
                      >
                        ৫০%
                      </button>
                      <span className="text-slate-300">·</span>
                      <button
                        type="button"
                        onClick={() => setAmount(String(maxDue))}
                        className="text-xs font-medium text-emerald-700 hover:underline"
                      >
                        সম্পূর্ণ ({formatTaka(maxDue)})
                      </button>
                    </div>
                  )}
                </div>
                <input
                  type="number"
                  step="any"
                  min="1"
                  max={maxDue}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="টাকার পরিমাণ লিখুন"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-base font-bold font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">তারিখ</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    নোট (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="যেমন: বিকাশ / নগদ"
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>
            </>
          )}

          {error && (
            <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              বন্ধ করুন
            </button>
            {dueCustomers.length > 0 && (
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
              >
                জমা সংরক্ষণ করুন
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

interface NewCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (input: AddCustomerInput) => Customer;
  onCreated?: (customer: Customer) => void;
}

export const NewCustomerModal: React.FC<NewCustomerModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onCreated,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [openingDue, setOpeningDue] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setPhone('');
    setAddress('');
    setOpeningDue('');
    setError('');
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('গ্রাহকের নাম লিখুন।');
      return;
    }
    if (!phone.trim()) {
      setError('মোবাইল নম্বর লিখুন।');
      return;
    }
    const created = onSave({
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim() || undefined,
      openingDue: Math.max(0, Number(openingDue) || 0),
    });
    onCreated?.(created);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 max-h-[90vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">নতুন বাকির খাতা খুলুন</h2>
            <p className="text-xs text-slate-500">নতুন গ্রাহকের নাম ও তথ্য যোগ করুন</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              গ্রাহকের নাম *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="যেমন: মোঃ কামাল হোসেন"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              মোবাইল নম্বর *
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XX-XXXXXX"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              ঠিকানা (ঐচ্ছিক)
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="যেমন: পশ্চিম পাড়া, বাসা ১২"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              পূর্বের বাকি জের (যদি থাকে, ৳)
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={openingDue}
              onChange={(e) => setOpeningDue(e.target.value)}
              placeholder="০"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
            >
              খাতা খুলুন
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  danger = true,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
              danger ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            বাতিল
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold text-white ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-700 hover:bg-emerald-800'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

interface SaleReceiptModalProps {
  sale: SaleRecord | null;
  profile: ShopProfile;
  onClose: () => void;
}

export const SaleReceiptModal: React.FC<SaleReceiptModalProps> = ({
  sale,
  profile,
  onClose,
}) => {
  if (!sale) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="w-5 h-5" />
            <h3 className="text-base font-bold text-slate-900">বিক্রয় রসিদ</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="text-center border-b border-dashed border-slate-300 pb-3">
            <div className="text-base font-bold text-slate-900">{profile.shopName}</div>
            {profile.address && <div className="text-xs text-slate-500">{profile.address}</div>}
            <div className="mt-1.5 text-xs text-slate-500 font-mono">
              {sale.invoiceNo} · {formatDateBangla(sale.date)}
            </div>
            {sale.customerName && (
              <div className="mt-1 text-xs font-medium text-slate-700">
                গ্রাহক: {sale.customerName}
              </div>
            )}
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-1.5 text-left font-medium">পণ্য</th>
                <th className="py-1.5 text-right font-medium">পরিমাণ</th>
                <th className="py-1.5 text-right font-medium">দর</th>
                <th className="py-1.5 text-right font-medium">মোট</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sale.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2 pr-2 text-slate-800">{item.productName}</td>
                  <td className="py-2 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {formatNumber(item.quantity)} {item.unit}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {formatTaka(item.sellPricePerUnit)}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {formatTaka(item.totalSell)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t border-dashed border-slate-300 pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between font-bold text-slate-900 text-base">
              <span>সর্বমোট বিল</span>
              <span className="font-mono tabular-nums">{formatTaka(sale.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>নগদ জমা</span>
              <span className="font-mono tabular-nums">{formatTaka(sale.paidAmount)}</span>
            </div>
            {sale.bakiAmount > 0 && (
              <div className="flex justify-between text-red-600 font-semibold">
                <span>বাকি রাখা হয়েছে</span>
                <span className="font-mono tabular-nums">{formatTaka(sale.bakiAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-emerald-700 text-xs pt-1 border-t border-slate-100">
              <span>এই বিক্রিতে নিট লাভ</span>
              <span className="font-mono tabular-nums font-semibold">
                {formatTaka(sale.totalProfit)}
              </span>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium flex items-center gap-2 hover:bg-slate-50"
          >
            <Printer className="w-4 h-4" />
            <span>প্রিন্ট</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
          >
            ঠিক আছে
          </button>
        </div>
      </div>
    </div>
  );
};
