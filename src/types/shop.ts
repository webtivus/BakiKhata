export type TabId = 'dashboard' | 'pos' | 'stock' | 'baki' | 'reports';

export type PeriodFilter = 'today' | 'month' | 'all';

export type ProductCategory =
  | 'চাল'
  | 'ডাল'
  | 'তেল'
  | 'মসলা'
  | 'বিস্কুট'
  | 'চা-কফি'
  | 'নিত্যপণ্য'
  | 'অন্যান্য';

export type ProductUnit = 'কেজি' | 'লিটার' | 'পিস' | 'প্যাকেট' | 'কার্টন' | 'ডজন';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'চাল',
  'ডাল',
  'তেল',
  'মসলা',
  'বিস্কুট',
  'চা-কফি',
  'নিত্যপণ্য',
  'অন্যান্য',
];

export const PRODUCT_UNITS: ProductUnit[] = [
  'কেজি',
  'লিটার',
  'পিস',
  'প্যাকেট',
  'কার্টন',
  'ডজন',
];

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  unit: ProductUnit;
  quantity: number;
  avgCostPrice: number;
  latestCostPrice: number;
  defaultSellPrice: number;
  lowStockThreshold: number;
  updatedAt: string;
}

export interface StockInRecord {
  id: string;
  productId: string;
  productName: string;
  category: ProductCategory;
  unit: ProductUnit;
  quantity: number;
  buyPricePerUnit: number;
  sellPricePerUnit: number;
  totalCost: number;
  supplierName?: string;
  date: string; // YYYY-MM-DD
  createdAt: string; // ISO timestamp
  note?: string;
}

export interface SaleItem {
  id: string;
  productId?: string; // undefined for quick custom item
  productName: string;
  unit: ProductUnit;
  quantity: number;
  costPricePerUnit: number;
  sellPricePerUnit: number;
  totalCost: number;
  totalSell: number;
  profit: number;
}

export type PaymentType = 'cash' | 'baki';

export interface SaleRecord {
  id: string;
  invoiceNo: string;
  items: SaleItem[];
  totalAmount: number;
  totalCost: number;
  totalProfit: number;
  paymentType: PaymentType;
  paidAmount: number;
  bakiAmount: number;
  customerId?: string;
  customerName?: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  note?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  totalDue: number;
  createdAt: string;
  lastActivityAt: string;
}

export type BakiEntryType = 'baki_given' | 'baki_collected';

export interface BakiEntry {
  id: string;
  customerId: string;
  customerName: string;
  type: BakiEntryType;
  amount: number;
  saleId?: string;
  invoiceNo?: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  note?: string;
}

export interface ShopProfile {
  shopName: string;
  ownerName: string;
  phone: string;
  address: string;
}

export interface ShopData {
  version: number;
  isDemoData: boolean;
  profile: ShopProfile;
  products: Product[];
  stockIns: StockInRecord[];
  sales: SaleRecord[];
  customers: Customer[];
  bakiEntries: BakiEntry[];
}
