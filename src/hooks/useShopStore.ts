import { useCallback, useEffect, useState } from 'react';
import { createDemoShopData, createEmptyShopData } from '../data/demoData';
import {
  BakiEntry,
  Customer,
  PaymentType,
  Product,
  ProductCategory,
  ProductUnit,
  SaleItem,
  SaleRecord,
  ShopData,
  ShopProfile,
  StockInRecord,
} from '../types/shop';
import { generateId, generateInvoiceNo, getTodayISO } from '../utils/formatters';

const STORAGE_KEY = 'mudi_khata_shop_data_v1';

function loadInitialShopData(): ShopData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ShopData;
      if (
        parsed &&
        Array.isArray(parsed.products) &&
        Array.isArray(parsed.stockIns) &&
        Array.isArray(parsed.sales) &&
        Array.isArray(parsed.customers) &&
        Array.isArray(parsed.bakiEntries)
      ) {
        return parsed;
      }
    }
  } catch {
    // Fall back to demo data if storage is corrupted or unavailable
  }
  return createDemoShopData();
}

export interface AddStockInInput {
  productId?: string;
  productName: string;
  category: ProductCategory;
  unit: ProductUnit;
  quantity: number;
  buyPricePerUnit: number;
  sellPricePerUnit: number;
  lowStockThreshold?: number;
  supplierName?: string;
  date: string;
  note?: string;
}

export interface RecordSaleInput {
  items: {
    productId?: string;
    productName: string;
    unit: ProductUnit;
    quantity: number;
    costPricePerUnit: number;
    sellPricePerUnit: number;
  }[];
  paymentType: PaymentType;
  paidAmount: number;
  customerId?: string;
  date: string;
  note?: string;
}

export interface AddCustomerInput {
  name: string;
  phone: string;
  address?: string;
  openingDue?: number;
}

export function useShopStore() {
  const [data, setData] = useState<ShopData>(() => loadInitialShopData());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [data]);

  const addStockIn = useCallback((input: AddStockInInput): StockInRecord => {
    const now = new Date().toISOString();
    const qty = Math.max(0, Number(input.quantity) || 0);
    const buyPrice = Math.max(0, Number(input.buyPricePerUnit) || 0);
    const sellPrice = Math.max(0, Number(input.sellPricePerUnit) || 0);
    const totalCost = Math.round(qty * buyPrice * 100) / 100;

    let resolvedProductId = input.productId || '';

    const recordId = generateId('si');
    let createdRecord: StockInRecord | null = null;

    setData((prev) => {
      let updatedProducts = [...prev.products];
      const existingIndex = resolvedProductId
        ? updatedProducts.findIndex((p) => p.id === resolvedProductId)
        : updatedProducts.findIndex(
            (p) =>
              p.name.trim().toLowerCase() === input.productName.trim().toLowerCase() &&
              p.unit === input.unit
          );

      if (existingIndex >= 0) {
        const existing = updatedProducts[existingIndex];
        resolvedProductId = existing.id;
        const oldQty = Math.max(0, existing.quantity);
        const newQty = oldQty + qty;
        const weightedAvgCost =
          newQty > 0
            ? Math.round(
                ((oldQty * existing.avgCostPrice + qty * buyPrice) / newQty) * 100
              ) / 100
            : buyPrice;

        updatedProducts[existingIndex] = {
          ...existing,
          category: input.category,
          quantity: Math.round(newQty * 1000) / 1000,
          avgCostPrice: weightedAvgCost,
          latestCostPrice: buyPrice,
          defaultSellPrice: sellPrice > 0 ? sellPrice : existing.defaultSellPrice,
          lowStockThreshold:
            input.lowStockThreshold !== undefined
              ? input.lowStockThreshold
              : existing.lowStockThreshold,
          updatedAt: now,
        };
      } else {
        resolvedProductId = generateId('prod');
        const newProduct: Product = {
          id: resolvedProductId,
          name: input.productName.trim(),
          category: input.category,
          unit: input.unit,
          quantity: Math.round(qty * 1000) / 1000,
          avgCostPrice: buyPrice,
          latestCostPrice: buyPrice,
          defaultSellPrice: sellPrice,
          lowStockThreshold: input.lowStockThreshold ?? 5,
          updatedAt: now,
        };
        updatedProducts = [newProduct, ...updatedProducts];
      }

      createdRecord = {
        id: recordId,
        productId: resolvedProductId,
        productName: input.productName.trim(),
        category: input.category,
        unit: input.unit,
        quantity: qty,
        buyPricePerUnit: buyPrice,
        sellPricePerUnit: sellPrice,
        totalCost,
        supplierName: input.supplierName?.trim() || undefined,
        date: input.date || getTodayISO(),
        createdAt: now,
        note: input.note?.trim() || undefined,
      };

      return {
        ...prev,
        products: updatedProducts,
        stockIns: [createdRecord, ...prev.stockIns],
      };
    });

    return (
      createdRecord ?? {
        id: recordId,
        productId: resolvedProductId,
        productName: input.productName.trim(),
        category: input.category,
        unit: input.unit,
        quantity: qty,
        buyPricePerUnit: buyPrice,
        sellPricePerUnit: sellPrice,
        totalCost,
        supplierName: input.supplierName?.trim() || undefined,
        date: input.date || getTodayISO(),
        createdAt: now,
        note: input.note?.trim() || undefined,
      }
    );
  }, []);

  const updateProduct = useCallback(
    (
      productId: string,
      updates: Partial<
        Pick<
          Product,
          'name' | 'category' | 'unit' | 'defaultSellPrice' | 'avgCostPrice' | 'lowStockThreshold'
        >
      >
    ) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, ...updates, updatedAt: now } : p
        ),
      }));
    },
    []
  );

  const deleteProduct = useCallback((productId: string) => {
    setData((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== productId),
    }));
  }, []);

  const recordSale = useCallback((input: RecordSaleInput): SaleRecord => {
    const now = new Date().toISOString();
    const saleId = generateId('sale');
    const invoiceNo = generateInvoiceNo();
    const saleDate = input.date || getTodayISO();

    const saleItems: SaleItem[] = input.items.map((item) => {
      const qty = Math.max(0, Number(item.quantity) || 0);
      const costUnit = Math.max(0, Number(item.costPricePerUnit) || 0);
      const sellUnit = Math.max(0, Number(item.sellPricePerUnit) || 0);
      const totalCost = Math.round(qty * costUnit * 100) / 100;
      const totalSell = Math.round(qty * sellUnit * 100) / 100;
      const profit = Math.round((totalSell - totalCost) * 100) / 100;
      return {
        id: generateId('item'),
        productId: item.productId,
        productName: item.productName,
        unit: item.unit,
        quantity: qty,
        costPricePerUnit: costUnit,
        sellPricePerUnit: sellUnit,
        totalCost,
        totalSell,
        profit,
      };
    });

    const totalAmount =
      Math.round(saleItems.reduce((sum, i) => sum + i.totalSell, 0) * 100) / 100;
    const totalCost =
      Math.round(saleItems.reduce((sum, i) => sum + i.totalCost, 0) * 100) / 100;
    const totalProfit = Math.round((totalAmount - totalCost) * 100) / 100;

    const paidAmount =
      input.paymentType === 'cash'
        ? totalAmount
        : Math.min(totalAmount, Math.max(0, Number(input.paidAmount) || 0));
    const bakiAmount =
      input.paymentType === 'cash'
        ? 0
        : Math.max(0, Math.round((totalAmount - paidAmount) * 100) / 100);

    let resolvedCustomerName: string | undefined;

    const newSale: SaleRecord = {
      id: saleId,
      invoiceNo,
      items: saleItems,
      totalAmount,
      totalCost,
      totalProfit,
      paymentType: input.paymentType,
      paidAmount,
      bakiAmount,
      customerId: input.paymentType === 'baki' ? input.customerId : undefined,
      date: saleDate,
      createdAt: now,
      note: input.note?.trim() || undefined,
    };

    setData((prev) => {
      // Deduct stock quantities
      const updatedProducts = prev.products.map((prod) => {
        const soldQty = saleItems
          .filter((si) => si.productId === prod.id)
          .reduce((sum, si) => sum + si.quantity, 0);
        if (soldQty <= 0) return prod;
        return {
          ...prod,
          quantity: Math.max(0, Math.round((prod.quantity - soldQty) * 1000) / 1000),
          updatedAt: now,
        };
      });

      let updatedCustomers = prev.customers;
      let updatedBakiEntries = prev.bakiEntries;

      if (input.paymentType === 'baki' && input.customerId) {
        const cust = prev.customers.find((c) => c.id === input.customerId);
        if (cust) {
          resolvedCustomerName = cust.name;
          newSale.customerName = cust.name;
          if (bakiAmount > 0) {
            updatedCustomers = prev.customers.map((c) =>
              c.id === cust.id
                ? {
                    ...c,
                    totalDue: Math.round((c.totalDue + bakiAmount) * 100) / 100,
                    lastActivityAt: now,
                  }
                : c
            );

            const itemSummary = saleItems
              .map((i) => `${i.productName} (${i.quantity} ${i.unit})`)
              .slice(0, 3)
              .join(', ');
            const extraCount = saleItems.length > 3 ? ` ও আরও ${saleItems.length - 3}টি` : '';

            const bakiEntry: BakiEntry = {
              id: generateId('bk'),
              customerId: cust.id,
              customerName: cust.name,
              type: 'baki_given',
              amount: bakiAmount,
              saleId,
              invoiceNo,
              date: saleDate,
              createdAt: now,
              note:
                paidAmount > 0
                  ? `${itemSummary}${extraCount} · মোট ${totalAmount}৳, নগদ ${paidAmount}৳`
                  : `${itemSummary}${extraCount}`,
            };
            updatedBakiEntries = [bakiEntry, ...prev.bakiEntries];
          }
        }
      }

      return {
        ...prev,
        products: updatedProducts,
        sales: [newSale, ...prev.sales],
        customers: updatedCustomers,
        bakiEntries: updatedBakiEntries,
      };
    });

    if (resolvedCustomerName) {
      newSale.customerName = resolvedCustomerName;
    }

    return newSale;
  }, []);

  const addCustomer = useCallback((input: AddCustomerInput): Customer => {
    const now = new Date().toISOString();
    const today = getTodayISO();
    const openingDue = Math.max(0, Number(input.openingDue) || 0);
    const customer: Customer = {
      id: generateId('cust'),
      name: input.name.trim(),
      phone: input.phone.trim(),
      address: input.address?.trim() || undefined,
      totalDue: openingDue,
      createdAt: now,
      lastActivityAt: now,
    };

    setData((prev) => {
      const nextEntries = [...prev.bakiEntries];
      if (openingDue > 0) {
        nextEntries.unshift({
          id: generateId('bk'),
          customerId: customer.id,
          customerName: customer.name,
          type: 'baki_given',
          amount: openingDue,
          date: today,
          createdAt: now,
          note: 'পূর্বের খাতার বাকি জের',
        });
      }
      return {
        ...prev,
        customers: [customer, ...prev.customers],
        bakiEntries: nextEntries,
      };
    });

    return customer;
  }, []);

  const collectBaki = useCallback(
    (customerId: string, amount: number, date: string, note?: string) => {
      const now = new Date().toISOString();
      const payDate = date || getTodayISO();
      const cleanAmount = Math.max(0, Number(amount) || 0);
      if (cleanAmount <= 0) return;

      setData((prev) => {
        const target = prev.customers.find((c) => c.id === customerId);
        if (!target) return prev;
        const appliedAmount = Math.min(target.totalDue, cleanAmount);

        const entry: BakiEntry = {
          id: generateId('bk'),
          customerId: target.id,
          customerName: target.name,
          type: 'baki_collected',
          amount: appliedAmount,
          date: payDate,
          createdAt: now,
          note:
            note?.trim() ||
            (appliedAmount >= target.totalDue
              ? 'সম্পূর্ণ বাকি পরিশোধ'
              : 'আংশিক বাকি আদায়'),
        };

        return {
          ...prev,
          customers: prev.customers.map((c) =>
            c.id === customerId
              ? {
                  ...c,
                  totalDue: Math.max(0, Math.round((c.totalDue - appliedAmount) * 100) / 100),
                  lastActivityAt: now,
                }
              : c
          ),
          bakiEntries: [entry, ...prev.bakiEntries],
        };
      });
    },
    []
  );

  const addManualBaki = useCallback(
    (customerId: string, amount: number, date: string, note?: string) => {
      const now = new Date().toISOString();
      const bakiDate = date || getTodayISO();
      const cleanAmount = Math.max(0, Number(amount) || 0);
      if (cleanAmount <= 0) return;

      setData((prev) => {
        const target = prev.customers.find((c) => c.id === customerId);
        if (!target) return prev;

        const entry: BakiEntry = {
          id: generateId('bk'),
          customerId: target.id,
          customerName: target.name,
          type: 'baki_given',
          amount: cleanAmount,
          date: bakiDate,
          createdAt: now,
          note: note?.trim() || 'হাতে লেখা বাকি হিসাব',
        };

        return {
          ...prev,
          customers: prev.customers.map((c) =>
            c.id === customerId
              ? {
                  ...c,
                  totalDue: Math.round((c.totalDue + cleanAmount) * 100) / 100,
                  lastActivityAt: now,
                }
              : c
          ),
          bakiEntries: [entry, ...prev.bakiEntries],
        };
      });
    },
    []
  );

  const updateShopProfile = useCallback((profile: ShopProfile) => {
    setData((prev) => ({
      ...prev,
      profile,
    }));
  }, []);

  const clearDemoData = useCallback(() => {
    setData((prev) => createEmptyShopData(prev.profile));
  }, []);

  const restoreDemoData = useCallback(() => {
    setData(createDemoShopData());
  }, []);

  const importBackupJSON = useCallback((imported: ShopData) => {
    setData({
      ...imported,
      version: imported.version ?? 1,
      isDemoData: Boolean(imported.isDemoData),
    });
  }, []);

  return {
    data,
    addStockIn,
    updateProduct,
    deleteProduct,
    recordSale,
    addCustomer,
    collectBaki,
    addManualBaki,
    updateShopProfile,
    clearDemoData,
    restoreDemoData,
    importBackupJSON,
  };
}
