import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingCart,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  Customer,
  PRODUCT_CATEGORIES,
  PRODUCT_UNITS,
  PaymentType,
  Product,
  ProductUnit,
  SaleRecord,
} from '../types/shop';
import { RecordSaleInput } from '../hooks/useShopStore';
import {
  formatDateBangla,
  formatNumber,
  formatTaka,
  generateId,
  getTodayISO,
} from '../utils/formatters';

interface CartItem {
  cartId: string;
  productId?: string;
  productName: string;
  unit: ProductUnit;
  quantity: number;
  maxStock?: number;
  costPricePerUnit: number;
  sellPricePerUnit: number;
}

interface SalesPOSProps {
  products: Product[];
  customers: Customer[];
  sales: SaleRecord[];
  onRecordSale: (input: RecordSaleInput) => SaleRecord;
  onOpenNewCustomer: (onCreated: (cust: Customer) => void) => void;
  onViewReceipt: (sale: SaleRecord) => void;
}

export const SalesPOS: React.FC<SalesPOSProps> = ({
  products,
  customers,
  sales,
  onRecordSale,
  onOpenNewCustomer,
  onViewReceipt,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentType, setPaymentType] = useState<PaymentType>('cash');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(customers[0]?.id || '');
  const [partialPaid, setPartialPaid] = useState<string>('0');
  const [saleDate, setSaleDate] = useState<string>(getTodayISO());
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [lastCompletedSale, setLastCompletedSale] = useState<SaleRecord | null>(null);

  // Quick custom item form state
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUnit, setCustomUnit] = useState<ProductUnit>('পিস');
  const [customQty, setCustomQty] = useState('1');
  const [customCost, setCustomCost] = useState('');
  const [customSell, setCustomSell] = useState('');

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, search, categoryFilter]);

  const addProductToCart = (product: Product) => {
    setError('');
    setLastCompletedSale(null);
    if (product.quantity <= 0) {
      setError(`"${product.name}" এর স্টক শেষ। আগে মাল ইন করুন অথবা দ্রুত আইটেম যোগ করুন।`);
      return;
    }

    setCart((prev) => {
      const existingIdx = prev.findIndex((item) => item.productId === product.id);
      if (existingIdx >= 0) {
        const existing = prev[existingIdx];
        if (existing.quantity + 1 > product.quantity) {
          setError(`সর্বোচ্চ মজুদ ${formatNumber(product.quantity)} ${product.unit}।`);
          return prev;
        }
        const copy = [...prev];
        copy[existingIdx] = { ...existing, quantity: existing.quantity + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          cartId: generateId('cart'),
          productId: product.id,
          productName: product.name,
          unit: product.unit,
          quantity: Math.min(1, product.quantity),
          maxStock: product.quantity,
          costPricePerUnit: product.avgCostPrice,
          sellPricePerUnit: product.defaultSellPrice,
        },
      ];
    });
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(customQty) || 0;
    const sell = Number(customSell) || 0;
    const cost = Number(customCost) || 0;
    if (!customName.trim() || qty <= 0 || sell <= 0) {
      setError('দ্রুত আইটেমের নাম, পরিমাণ এবং বিক্রয় দর লিখুন।');
      return;
    }
    setError('');
    setCart((prev) => [
      ...prev,
      {
        cartId: generateId('cart'),
        productName: customName.trim(),
        unit: customUnit,
        quantity: qty,
        costPricePerUnit: cost,
        sellPricePerUnit: sell,
      },
    ]);
    setCustomName('');
    setCustomQty('1');
    setCustomCost('');
    setCustomSell('');
    setShowCustomForm(false);
  };

  const updateCartQty = (cartId: string, newQty: number) => {
    setError('');
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.cartId !== cartId) return item;
          const clamped =
            item.maxStock !== undefined ? Math.min(item.maxStock, newQty) : newQty;
          return { ...item, quantity: Math.max(0, clamped) };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const updateCartSellPrice = (cartId: string, newPrice: number) => {
    setCart((prev) =>
      prev.map((item) =>
        item.cartId === cartId ? { ...item, sellPricePerUnit: Math.max(0, newPrice) } : item
      )
    );
  };

  const removeCartItem = (cartId: string) => {
    setCart((prev) => prev.filter((item) => item.cartId !== cartId));
  };

  const cartSummary = useMemo(() => {
    const totalAmount = cart.reduce((s, i) => s + i.quantity * i.sellPricePerUnit, 0);
    const totalCost = cart.reduce((s, i) => s + i.quantity * i.costPricePerUnit, 0);
    const totalProfit = totalAmount - totalCost;
    const paidNum =
      paymentType === 'cash'
        ? totalAmount
        : Math.min(totalAmount, Math.max(0, Number(partialPaid) || 0));
    const bakiNum = paymentType === 'cash' ? 0 : Math.max(0, totalAmount - paidNum);
    return { totalAmount, totalCost, totalProfit, paidNum, bakiNum };
  }, [cart, paymentType, partialPaid]);

  const handleCompleteSale = () => {
    if (cart.length === 0) {
      setError('বিলে অন্তত একটি পণ্য যোগ করুন।');
      return;
    }
    if (paymentType === 'baki' && !selectedCustomerId) {
      setError('বাকি বিক্রির জন্য একজন গ্রাহক নির্বাচন করুন অথবা নতুন খাতা খুলুন।');
      return;
    }
    for (const item of cart) {
      if (item.quantity <= 0) {
        setError(`"${item.productName}" এর সঠিক পরিমাণ দিন।`);
        return;
      }
      if (item.maxStock !== undefined && item.quantity > item.maxStock) {
        setError(`"${item.productName}" এর স্টক মাত্র ${item.maxStock} ${item.unit} আছে।`);
        return;
      }
    }

    const sale = onRecordSale({
      items: cart.map((i) => ({
        productId: i.productId,
        productName: i.productName,
        unit: i.unit,
        quantity: i.quantity,
        costPricePerUnit: i.costPricePerUnit,
        sellPricePerUnit: i.sellPricePerUnit,
      })),
      paymentType,
      paidAmount: cartSummary.paidNum,
      customerId: paymentType === 'baki' ? selectedCustomerId : undefined,
      date: saleDate || getTodayISO(),
      note: note.trim() || undefined,
    });

    setCart([]);
    setPartialPaid('0');
    setNote('');
    setError('');
    setLastCompletedSale(sale);
  };

  return (
    <div className="space-y-6">
      {lastCompletedSale && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <div>
              <div className="text-sm font-bold text-emerald-950">
                বিক্রি সম্পন্ন হয়েছে ({lastCompletedSale.invoiceNo})
              </div>
              <div className="text-xs text-emerald-800">
                মোট বিল: {formatTaka(lastCompletedSale.totalAmount)} · লাভ:{' '}
                {formatTaka(lastCompletedSale.totalProfit)}
                {lastCompletedSale.bakiAmount > 0
                  ? ` · বাকি: ${formatTaka(lastCompletedSale.bakiAmount)} (${lastCompletedSale.customerName})`
                  : ' · নগদ পরিশোধ'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onViewReceipt(lastCompletedSale)}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Receipt className="w-4 h-4" />
            <span>রসিদ দেখুন / প্রিন্ট</span>
          </button>
        </div>
      )}

      {/* Main POS Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Product Selection & Custom Item */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="স্টকের পণ্য খুঁজুন (যেমন: চাল, তেল, ডাল)..."
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowCustomForm((s) => !s)}
                className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs sm:text-sm font-semibold text-slate-800 whitespace-nowrap"
              >
                {showCustomForm ? 'বন্ধ করুন' : '+ দ্রুত আইটেম (স্টকের বাইরে)'}
              </button>
            </div>

            {/* Category filter strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  categoryFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                সব পণ্য
              </button>
              {PRODUCT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    categoryFilter === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Quick Custom Item Inline Form */}
            {showCustomForm && (
              <form
                onSubmit={handleAddCustomItem}
                className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="text-xs font-bold text-slate-800">
                  স্টকে নেই এমন দ্রুত পণ্য যোগ করুন
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="পণ্যের নাম *"
                    className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={customQty}
                      onChange={(e) => setCustomQty(e.target.value)}
                      placeholder="পরিমাণ"
                      className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-mono"
                    />
                    <select
                      value={customUnit}
                      onChange={(e) => setCustomUnit(e.target.value as ProductUnit)}
                      className="min-h-[40px] px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                    >
                      {PRODUCT_UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={customCost}
                    onChange={(e) => setCustomCost(e.target.value)}
                    placeholder="ক্রয় দর (ঐচ্ছিক ৳)"
                    className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-mono"
                  />
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={customSell}
                    onChange={(e) => setCustomSell(e.target.value)}
                    placeholder="বিক্রয় দর (৳) *"
                    className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-mono"
                  />
                  <button
                    type="submit"
                    className="col-span-2 sm:col-span-1 min-h-[40px] px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                  >
                    + বিলে যোগ করুন
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Clickable Product Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredProducts.length === 0 ? (
              <div className="sm:col-span-2 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                কোনো পণ্য পাওয়া যায়নি। ওপরের "+ দ্রুত আইটেম" ব্যবহার করে বিক্রি করতে পারেন।
              </div>
            ) : (
              filteredProducts.map((p) => {
                const outOfStock = p.quantity <= 0;
                const inCart = cart.find((c) => c.productId === p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addProductToCart(p)}
                    disabled={outOfStock}
                    className={`text-left bg-white rounded-xl border p-4 transition-colors flex items-center justify-between gap-3 min-h-[76px] ${
                      outOfStock
                        ? 'border-slate-200 opacity-55 cursor-not-allowed'
                        : inCart
                        ? 'border-emerald-600 bg-emerald-50/40'
                        : 'border-slate-200 hover:border-emerald-500 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{p.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {p.category} ·{' '}
                        <span
                          className={
                            outOfStock
                              ? 'text-red-600 font-semibold'
                              : p.quantity <= p.lowStockThreshold
                              ? 'text-amber-700 font-medium'
                              : ''
                          }
                        >
                          {outOfStock
                            ? 'স্টক শেষ'
                            : `মজুদ: ${formatNumber(p.quantity)} ${p.unit}`}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold font-mono tabular-nums text-emerald-700">
                        {formatTaka(p.defaultSellPrice)}
                      </div>
                      <div className="text-[11px] text-slate-500">প্রতি {p.unit}</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Active Bill Cart & Checkout */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-emerald-700" />
              <h2 className="text-base font-bold text-slate-900">বর্তমান বিক্রির বিল</h2>
            </div>
            <span className="text-xs font-mono text-slate-500">{cart.length} টি আইটেম</span>
          </div>

          {cart.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="text-sm font-medium text-slate-600">বিল তালিকা খালি</p>
              <p className="text-xs text-slate-400">
                বাম পাশ থেকে পণ্যের ওপর ক্লিক করে বিলে যোগ করুন
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-1">
              {cart.map((item) => {
                const lineTotal = item.quantity * item.sellPricePerUnit;
                const lineProfit =
                  (item.sellPricePerUnit - item.costPricePerUnit) * item.quantity;
                return (
                  <div key={item.cartId} className="py-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {item.productName}
                        </div>
                        <div className="text-xs text-slate-500">
                          ক্রয়: {formatTaka(item.costPricePerUnit)} · লাভ:{' '}
                          <span
                            className={`font-mono font-semibold ${
                              lineProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          >
                            {formatTaka(lineProfit)}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.cartId)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                        aria-label="মুছুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {/* Quantity Stepper */}
                      <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.cartId, item.quantity - 1)}
                          className="w-8 h-8 flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-slate-700"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={item.quantity}
                          onChange={(e) =>
                            updateCartQty(item.cartId, Number(e.target.value) || 0)
                          }
                          className="w-14 h-8 text-center text-xs font-mono font-semibold border-x border-slate-300 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.cartId, item.quantity + 1)}
                          className="w-8 h-8 flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-slate-700"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Editable Unit Sell Price */}
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-slate-500">৳</span>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={item.sellPricePerUnit}
                          onChange={(e) =>
                            updateCartSellPrice(item.cartId, Number(e.target.value) || 0)
                          }
                          className="w-16 h-8 px-1.5 text-right text-xs font-mono font-semibold rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                        />
                      </div>

                      <div className="text-sm font-bold font-mono tabular-nums text-slate-900 min-w-[68px] text-right">
                        {formatTaka(lineTotal)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Payment Type Selector */}
          <div className="pt-2 border-t border-slate-200 space-y-3">
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setPaymentType('cash')}
                className={`min-h-[42px] rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                  paymentType === 'cash'
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                নগদ বিক্রি (Cash)
              </button>
              <button
                type="button"
                onClick={() => setPaymentType('baki')}
                className={`min-h-[42px] rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                  paymentType === 'baki'
                    ? 'bg-red-600 text-white'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                বাকি বিক্রি (Credit)
              </button>
            </div>

            {paymentType === 'baki' && (
              <div className="space-y-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    বাকির গ্রাহক নির্বাচন *
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenNewCustomer((newCust) => setSelectedCustomerId(newCust.id))
                    }
                    className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>নতুন গ্রাহক</span>
                  </button>
                </div>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                >
                  <option value="">-- গ্রাহক বাছাই করুন --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone}) — বর্তমান বাকি: {formatTaka(c.totalDue)}
                    </option>
                  ))}
                </select>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    নগদ আংশিক জমা (যদি কিছু দেয়, ৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={cartSummary.totalAmount}
                    step="any"
                    value={partialPaid}
                    onChange={(e) => setPartialPaid(e.target.value)}
                    placeholder="০"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs text-slate-500 mb-1">তারিখ</label>
                <input
                  type="date"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">নোট (ঐচ্ছিক)</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="মন্তব্য..."
                  className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Bill Summary Totals */}
          <div className="pt-3 border-t border-slate-200 space-y-1.5 text-sm">
            <div className="flex justify-between text-xs text-slate-500">
              <span>মোট ক্রয়মূল্য (Cost)</span>
              <span className="font-mono tabular-nums">{formatTaka(cartSummary.totalCost)}</span>
            </div>
            <div className="flex justify-between text-xs font-semibold text-emerald-700">
              <span>এই বিক্রিতে নিট লাভ</span>
              <span className="font-mono tabular-nums">{formatTaka(cartSummary.totalProfit)}</span>
            </div>
            {paymentType === 'baki' && cartSummary.bakiNum > 0 && (
              <div className="flex justify-between text-xs font-semibold text-red-600">
                <span>খাতায় বাকি যোগ হবে</span>
                <span className="font-mono tabular-nums">{formatTaka(cartSummary.bakiNum)}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-base font-bold text-slate-900">
              <span>সর্বমোট বিল</span>
              <span className="text-xl font-mono tabular-nums">
                {formatTaka(cartSummary.totalAmount)}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleCompleteSale}
            disabled={cart.length === 0}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-bold transition-colors"
          >
            বিক্রি সম্পন্ন করুন
          </button>
        </div>
      </div>

      {/* Recent Sales List */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">সাম্প্রতিক বিক্রি তালিকা</h3>
          <span className="text-xs text-slate-500">মোট {sales.length} টি বিল</span>
        </div>

        {sales.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            এখনো কোনো বিক্রি রেকর্ড করা হয়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 text-left">বিল নং ও তারিখ</th>
                  <th className="py-3 px-4 text-left">পণ্য ও গ্রাহক</th>
                  <th className="py-3 px-4 text-left">ধরন</th>
                  <th className="py-3 px-4 text-right">মোট বিল</th>
                  <th className="py-3 px-4 text-right">লাভ</th>
                  <th className="py-3 px-4 text-right">রসিদ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sales.slice(0, 12).map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-slate-800">
                        {sale.invoiceNo}
                      </div>
                      <div className="text-xs text-slate-500">{formatDateBangla(sale.date)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-sm font-medium text-slate-900">
                        {sale.items.map((i) => `${i.productName} (${i.quantity})`).join(', ')}
                      </div>
                      {sale.customerName && (
                        <div className="text-xs text-slate-500">গ্রাহক: {sale.customerName}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold">
                      {sale.bakiAmount > 0 ? (
                        <span className="text-red-600">
                          বাকি ({formatTaka(sale.bakiAmount)})
                        </span>
                      ) : (
                        <span className="text-emerald-700">নগদ</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                      {formatTaka(sale.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                      +{formatTaka(sale.totalProfit)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onViewReceipt(sale)}
                        className="min-h-[36px] px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700"
                      >
                        দেখুন
                      </button>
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
