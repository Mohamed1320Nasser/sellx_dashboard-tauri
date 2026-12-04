// Business Entity Types
import type { PaymentStatus } from "./salary";

// Absence Types
export enum AbsenceType {
  SICK_LEAVE = "SICK_LEAVE",
  VACATION = "VACATION",
  PERSONAL_LEAVE = "PERSONAL_LEAVE",
  MATERNITY_LEAVE = "MATERNITY_LEAVE",
  PATERNITY_LEAVE = "PATERNITY_LEAVE",
  BEREAVEMENT = "BEREAVEMENT",
  OTHER = "OTHER",
}

export enum AbsenceStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  CANCELLED = "CANCELLED",
}

export enum LeaveCategory {
  PAID_LEAVE = "PAID_LEAVE",
  UNPAID_LEAVE = "UNPAID_LEAVE",
}

export interface Absence {
  id: string;
  userId: number;
  companyId: number;
  type: AbsenceType;
  leaveCategory: LeaveCategory;
  status: AbsenceStatus;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason?: string;
  notes?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: number;
    fullname: string;
    email: string;
  };
  company?: {
    id: number;
    name: string;
  };
}

export interface CreateAbsenceRequest {
  userId: string;
  companyId: number;
  type: AbsenceType;
  leaveCategory: LeaveCategory;
  startDate: string;
  endDate: string;
  reason?: string;
  notes?: string;
}

export interface UpdateAbsenceRequest {
  type?: AbsenceType;
  startDate?: string;
  endDate?: string;
  reason?: string;
  notes?: string;
}

export interface ApproveAbsenceRequest {
  status: AbsenceStatus;
  notes?: string;
}

export interface GetAbsenceListRequest {
  companyId: number;
  page?: number;
  limit?: number;
  search?: string;
  userId?: string;
  type?: AbsenceType;
  status?: AbsenceStatus;
  leaveCategory?: LeaveCategory;
  startDate?: string;
  endDate?: string;
}

export interface AbsenceStatistics {
  totalAbsences: number;
  pendingAbsences: number;
  approvedAbsences: number;
  rejectedAbsences: number;
  cancelledAbsences: number;
  paidLeaveCount: number;
  unpaidLeaveCount: number;
  totalDays: number;
  typeBreakdown: Array<{
    type: AbsenceType;
    _count: { type: number };
  }>;
  statusBreakdown: Array<{
    status: AbsenceStatus;
    _count: { status: number };
  }>;
  recentAbsences: Array<{
    id: string;
    type: AbsenceType;
    status: AbsenceStatus;
    startDate: string;
    endDate: string;
    totalDays: number;
    createdAt: string;
    user?: {
      id: number;
      fullname: string;
    };
  }>;
}

// Category Types
export interface Category {
  id: string;
  name: string;
  description?: string;
  companyId: number;
  createdAt: string;
  updatedAt: string;
  _count?: {
    products: number;
  };
}

// Product Types
export interface Product {
  id: string;
  name: string;
  sku: string;
  description?: string;
  originalBarcode?: string; // Factory/manufacturer barcode
  localBarcode?: string; // System-generated barcode
  barcodeFormat?: string; // Barcode format (CODE128, EAN13, etc.)
  purchasePrice: number;
  sellingPrice: number;
  stockQuantity: number;
  currentStock: number; // Add currentStock for sales
  minStockLevel: number;
  /** Unit label next to quantities (e.g. "كجم"); empty = piece */
  unit?: string | null;
  /** Sold by weight / length: quantities may have up to 3 decimals */
  allowDecimalQty?: boolean;
  categoryId: string;
  companyId: number;
  createdAt: string;
  updatedAt: string;
  category?: Category;
  _count?: {
    saleItems: number;
    purchaseItems: number;
    stockMovements: number;
  };
}

// Stock Movement Types
export enum StockMovementType {
  PURCHASE = "PURCHASE",
  SALE = "SALE",
  ADJUSTMENT = "ADJUSTMENT",
  RETURN = "RETURN",
  STOCKTAKE = "STOCKTAKE",
  TRANSFER = "TRANSFER",
}

export interface StockMovement {
  id: string;
  productId: string;
  companyId: number;
  userId: number;
  type: StockMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  reference?: string;
  createdAt: string;
  product?: {
    id: string;
    name: string;
    sku: string;
    stockQuantity?: number;
  };
  user?: {
    id: number;
    fullname: string;
  };
  company?: {
    id: number;
    name: string;
  };
}

export interface StockMovementSummary {
  totalMovements: number;
  typeBreakdown: Array<{
    type: StockMovementType;
    _count: { type: number };
    _sum: { quantity: number | null };
  }>;
  recentMovements: Array<{
    id: string;
    type: StockMovementType;
    quantity: number;
    reference?: string;
    createdAt: string;
    product: {
      name: string;
      sku: string;
    };
  }>;
}

export interface ProductStockHistory {
  product: {
    id: string;
    name: string;
    sku: string;
    currentStock: number;
  };
  movements: Array<{
    id: string;
    type: StockMovementType;
    quantity: number;
    previousStock: number;
    newStock: number;
    reference?: string;
    createdAt: string;
    user: {
      fullname: string;
    };
  }>;
  summary: {
    totalIn: number;
    totalOut: number;
    netChange: number;
  };
}

export interface LowStockProduct {
  id: string;
  name: string;
  sku: string;
  stockQuantity: number;
  minStockLevel: number;
  category: {
    name: string;
  };
}

// Supplier Types
export interface Supplier {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  companyId: number;
  createdAt: string;
  updatedAt: string;
  _count?: {
    purchases: number;
  };
}

// Client Types
export interface Client {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  companyId: number;
  createdAt: string;
  updatedAt: string;
  _count?: {
    sales: number;
  };
}

// Tax Setting Types
export enum TaxAppliesTo {
  ALL = "ALL",
  PRODUCTS = "PRODUCTS",
  SERVICES = "SERVICES",
}

export interface TaxSetting {
  id: string;
  companyId: number;
  name: string;
  rate: number;
  description?: string;
  isDefault: boolean;
  isActive: boolean;
  appliesTo: TaxAppliesTo;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaxSettingRequest {
  companyId: number;
  name: string;
  rate: number;
  description?: string;
  isDefault?: boolean;
  isActive?: boolean;
  appliesTo?: TaxAppliesTo;
}

export interface UpdateTaxSettingRequest {
  companyId: number;
  name?: string;
  rate?: number;
  description?: string;
  isDefault?: boolean;
  isActive?: boolean;
  appliesTo?: TaxAppliesTo;
}

export interface GetTaxSettingsRequest {
  companyId: number;
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}

// Payment Status Type
export type SalePaymentStatus = "PAID" | "PARTIAL" | "UNPAID";

// Sale Types
export interface SaleItem {
  id: number;
  saleId: number;
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  costPrice: number; // Historical cost at time of sale
  profit?: number;
  createdAt: string;
  product?: Product;
}

export interface Sale {
  id: number;
  receiptNumber: string;
  clientId?: number;
  companyId: number;
  userId: number;
  // Financial fields
  subtotal: number;
  discountAmount?: number;
  discountPercent?: number;
  taxSettingId?: string;
  taxRate?: number;
  taxAmount?: number;
  additionalFee?: number;
  additionalFeeLabel?: string;
  totalAmount: number;
  // Payment tracking
  paidAmount: number;
  paymentStatus: SalePaymentStatus;
  paymentMethod?: "CASH" | "CARD" | "MOBILE_WALLET" | "BANK_TRANSFER" | "CREDIT" | "SPLIT";
  /** Money taken at the till per method (split payment: cash 200 + card 300) */
  checkoutParts?: { method: string; amount: number }[];
  // Profit tracking
  totalCost?: number;
  totalProfit?: number;
  // Timestamps
  saleDate: string;
  createdAt: string;
  updatedAt: string;
  // Relations
  client?: Client;
  user?: any; // User type
  taxSetting?: TaxSetting;
  items?: SaleItem[];
  payments?: Payment[];
  _sum?: {
    payments: {
      amount: number;
    };
  };
}

export interface CreateSaleItemRequest {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateSaleRequest {
  companyId: number;
  receiptNumber: string;
  clientId?: number;
  paymentMethod?: "CASH" | "CARD" | "MOBILE_WALLET" | "BANK_TRANSFER" | "CREDIT";
  saleDate?: string;
  /** Split payment: amount per method. Replaces paymentMethod + paidAmount; the rest is debt. */
  payments?: { method: string; amount: number }[];
  additionalFee?: number;
  additionalFeeLabel?: string;
  // New fields for tax and discount
  discountAmount?: number;
  discountPercent?: number;
  taxSettingId?: string;
  paidAmount?: number;
  items: CreateSaleItemRequest[];
}

export interface GetSaleListRequest {
  companyId: number;
  page?: number;
  limit?: number;
  search?: string;
  clientId?: number;
  paymentMethod?: string;
  paymentStatus?: PaymentStatus;
  startDate?: string;
  endDate?: string;
}

// Purchase Types
export interface PurchaseItem {
  id: string;
  purchaseId: number;
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  createdAt: string;
  product?: Product;
}

export interface Purchase {
  id: number;
  invoiceNumber: string;
  supplierId: number;
  companyId: number;
  userId: number;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: "PAID" | "PARTIAL" | "UNPAID";
  dueDate?: string;
  purchaseDate: string;
  createdAt: string;
  updatedAt: string;
  supplier?: Supplier;
  user?: any; // User type
  items?: PurchaseItem[];
}

// Payment Types
export interface Payment {
  id: string;
  saleId: string;
  companyId: number;
  userId: number;
  amount: number;
  paymentMethod:
    | "CASH"
    | "CARD"
    | "BANK_TRANSFER"
    | "CHECK"
    | "MOBILE_PAYMENT"
    | "OTHER";
  paymentStatus: "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED";
  reference?: string;
  notes?: string;
  paymentDate: string;
  createdAt: string;
  updatedAt: string;
  sale?: Sale;
  user?: any; // User type
}

// Stock Movement Types (already defined above)

// HR Types

// Salary types moved to salary.ts to avoid duplication

// Quote Types
export interface QuoteItem {
  id: string;
  quoteId: string;
  /** null for a custom line (not in the products) */
  productId: string | null;
  isCustom?: boolean;
  productName: string;
  productSku?: string | null;
  description?: string | null;
  unit?: string | null;
  sortOrder?: number;
  /** pieces (or the custom line's quantity) */
  quantity: number;
  /** per piece */
  unitPrice: number;
  costPrice?: number | null;
  discountPercent?: number;
  lineDiscount: number;
  packagingFee: number;
  /** after the line discount */
  lineTotal: number;
  lineProfit?: number | null;
  packId?: string | null;
  packName?: string | null;
  packFactor?: number | null;
  packQty?: number | null;
  packPrice?: number | null;
  createdAt: string;
  updatedAt: string;
  product?: Product | null;
}

export interface QuoteTerm {
  label: string;
  value: string;
}

export type QuoteStatus = "DRAFT" | "SENT" | "PRINTED" | "ACCEPTED" | "REJECTED";

export interface Quote {
  id: string;
  quoteNumber: string;
  companyId: number;
  clientId?: number | null;
  customerName?: string;
  customerContact?: string;
  customerEmail?: string;
  /** what the quote is for, printed under the title */
  subject?: string | null;
  /** customer link /q/<shareToken>; null = none or turned off */
  shareToken?: string | null;
  /** when the PDF behind the link was sent; null = none, or edited since */
  sharePdfAt?: string | null;
  viewCount?: number;
  firstViewedAt?: string | null;
  lastViewedAt?: string | null;
  currency: string;
  priceListId?: string | null;
  /** sum of the line totals */
  subtotal: number;
  /** invoice discount amount */
  totalDiscount: number;
  discountPercent?: number | null;
  orderDiscountType?: "PERCENT" | "AMOUNT" | null;
  orderDiscountValue?: number | null;
  taxSettingId?: string | null;
  taxPercent: number;
  taxAmount: number;
  additionalFee?: number;
  additionalFeeLabel?: string | null;
  total: number;
  totalCost?: number | null;
  totalProfit?: number | null;
  status: QuoteStatus;
  notes?: string | null;
  validUntil?: string | null;
  terms?: QuoteTerm[];
  convertedToSaleId?: number | null;
  convertedToSale?: { id: number; receiptNumber: string; createdAt?: string } | null;
  createdAt: string;
  updatedAt: string;
  items?: QuoteItem[];
  company?: any;
  client?: { id: number; name: string; phone?: string; email?: string | null; priceListId?: string | null } | null;
}

// Quote Request/Response Types
export interface QuoteLineRequest {
  custom?: boolean;
  productId?: string;
  packId?: string;
  name?: string;
  description?: string;
  unit?: string;
  quantity: number;
  /** per pack for a pack line; left out = the price list's price */
  unitPrice?: number;
  costPrice?: number;
  discountPercent?: number;
}

export interface QuoteFormRequest {
  companyId: number;
  clientId?: number;
  customerName?: string;
  customerContact?: string;
  customerEmail?: string;
  /** what the quote is for, printed under the title */
  subject?: string | null;
  currency?: string;
  priceListId?: string;
  taxSettingId?: string;
  discountType?: "PERCENT" | "AMOUNT";
  discountValue?: number;
  additionalFee?: number;
  additionalFeeLabel?: string;
  notes?: string;
  validUntil?: string;
  terms?: QuoteTerm[];
  items: QuoteLineRequest[];
}

export type CreateQuoteRequest = QuoteFormRequest;
export type CalculateQuoteRequest = QuoteFormRequest;
export type UpdateQuoteRequest = Partial<QuoteFormRequest> & { status?: QuoteStatus };

/** What happens to a custom line when the quote becomes an invoice */
export interface CustomLineResolution {
  itemId: string;
  action: "CREATE" | "LINK" | "SKIP";
  productId?: string;
  categoryId?: string;
}

export interface GetQuoteListRequest {
  companyId: number;
  page?: number;
  limit?: number;
  search?: string;
  /** a status, or "EXPIRED" (past its date, no answer yet) */
  status?: string;
  startDate?: string;
  endDate?: string;
}

/** The cards above the quotes list: the whole company, not the page shown */
export interface QuoteListSummary {
  total: number;
  draft: number;
  sent: number;
  accepted: number;
  rejected: number;
  converted: number;
  expired: number;
  /** still valid and waiting for the customer */
  openCount: number;
  openValue: number;
}

// Financial Report Types
export enum ReportPeriod {
  DAILY = "daily",
  WEEKLY = "weekly",
  MONTHLY = "monthly",
  QUARTERLY = "quarterly",
  YEARLY = "yearly",
  CUSTOM = "custom",
}

export interface SalesReportFilters {
  companyId: number;
  page?: number;
  limit?: number;
  search?: string;
  startDate?: string;
  endDate?: string;
  period?: ReportPeriod;
  productId?: string;
  clientId?: number;
}

export interface ProfitLossReportFilters {
  companyId: number;
  startDate?: string;
  endDate?: string;
  period?: ReportPeriod;
}

export interface SalesReportSummary {
  totalSales: number;
  totalOrders: number;
  averageOrderValue: number;
  totalCost: number;
  totalProfit: number;
  profitMargin: number;
  totalPaid: number;
  outstandingBalance: number;
  totalDiscount: number;
  totalTax: number;
}

export interface SalesReportItem {
  id: string;
  receiptNumber: string;
  subtotal: number;
  discountAmount?: number;
  taxAmount?: number;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: SalePaymentStatus;
  paymentMethod?: string;
  totalCost?: number;
  totalProfit?: number;
  saleDate: string;
  createdAt: string;
  client?: {
    id: number;
    name: string;
  };
  user?: {
    id: number;
    fullname: string;
  };
  taxSetting?: {
    name: string;
    rate: number;
  };
  _count: {
    items: number;
  };
  items: Array<{
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    costPrice: number;
    profit?: number;
    product: {
      id: string;
      name: string;
      sku: string;
    };
  }>;
}

export interface SalesReportResponse {
  list: SalesReportItem[];
  totalCount: number;
  filterCount: number;
  summary: SalesReportSummary;
}

export interface ProfitLossReport {
  period: {
    startDate: string;
    endDate: string;
  };
  revenue: {
    grossRevenue: number;
    discounts: number;
    taxCollected: number;
    totalRevenue: number;
    totalReturns: number;
    totalRefunds: number;
    netRevenue: number;
    totalSalesOrders: number;
    totalReturnOrders: number;
    averageOrderValue: number;
    averageReturnValue: number;
  };
  costs: {
    costOfGoodsSold: number;
    operatingExpenses: number;
    totalPurchases: number;
    totalPurchaseOrders: number;
  };
  profit: {
    grossProfit: number;
    grossProfitMargin: number;
    netProfit: number;
    netProfitMargin: number;
  };
  cashFlow: {
    salesReceived: number;
    salesOutstanding: number;
    purchasesPaid: number;
    purchasesOutstanding: number;
    refundsPaid: number;
    netCashFlow: number;
  };
  summary: {
    totalRevenue: number;
    netRevenue: number;
    costOfGoodsSold: number;
    grossProfit: number;
    grossProfitMargin: number;
    operatingExpenses: number;
    netProfit: number;
    netProfitMargin: number;
    inventoryPurchases: number;
  };
}

export interface TopSellingProduct {
  product: {
    id: string;
    name: string;
    sku: string;
    stockQuantity: number;
    sellingPrice?: number;
    purchasePrice?: number;
    category?: {
      name: string;
    };
  };
  totalQuantity: number;
  totalRevenue: number;
  totalProfit: number;
  profitMargin: number;
  orderCount: number;
}

export interface SalesTrend {
  date: string;
  revenue: number;
  cost: number;
  profit: number;
  profitMargin: number;
  orders: number;
}

export interface SalesTrendsResponse {
  period: {
    startDate: string;
    endDate: string;
    days: number;
  };
  trends: SalesTrend[];
  summary: {
    totalRevenue: number;
    totalCost: number;
    totalProfit: number;
    totalOrders: number;
    averageDailyRevenue: number;
    averageDailyProfit: number;
    overallProfitMargin: number;
  };
}

// Payment Summary Types (new)
export interface PaymentSummaryByStatus {
  status: PaymentStatus;
  count: number;
  totalAmount: number;
  paidAmount: number;
  outstanding: number;
}

export interface PaymentSummaryResponse {
  period: {
    startDate: string;
    endDate: string;
    days: number;
  };
  summary: {
    totalSales: number;
    totalPaid: number;
    outstanding: number;
    collectionRate: number;
    salesCount: number;
  };
  byStatus: PaymentSummaryByStatus[];
}

// Analytics Types
export enum TrendPeriod {
  DAILY = "DAILY",
  WEEKLY = "WEEKLY",
  MONTHLY = "MONTHLY",
  QUARTERLY = "QUARTERLY",
  YEARLY = "YEARLY",
}

export enum TrendMetric {
  REVENUE = "REVENUE",
  ORDERS = "ORDERS",
  UNITS_SOLD = "UNITS_SOLD",
  AVERAGE_ORDER_VALUE = "AVERAGE_ORDER_VALUE",
}

export enum PerformanceMetric {
  REVENUE = "REVENUE",
  UNITS_SOLD = "UNITS_SOLD",
  PROFIT_MARGIN = "PROFIT_MARGIN",
  TURNOVER_RATE = "TURNOVER_RATE",
  GROWTH_RATE = "GROWTH_RATE",
}

export enum CustomerMetric {
  TOTAL_SPENT = "TOTAL_SPENT",
  ORDER_COUNT = "ORDER_COUNT",
  AVERAGE_ORDER_VALUE = "AVERAGE_ORDER_VALUE",
  LAST_PURCHASE = "LAST_PURCHASE",
  PURCHASE_FREQUENCY = "PURCHASE_FREQUENCY",
}

export enum InventoryMetric {
  STOCK_LEVEL = "STOCK_LEVEL",
  TURNOVER_RATE = "TURNOVER_RATE",
  DAYS_OF_INVENTORY = "DAYS_OF_INVENTORY",
  STOCK_VALUE = "STOCK_VALUE",
  LOW_STOCK_ALERTS = "LOW_STOCK_ALERTS",
}

export enum SortOrder {
  ASC = "ASC",
  DESC = "DESC",
}

// Sales Trends Analytics
export interface SalesTrendData {
  period: string;
  value: number;
}

export interface SalesTrendsAnalyticsResponse {
  trends: SalesTrendData[];
  period: TrendPeriod;
  metric: TrendMetric;
  summary: {
    totalPeriods: number;
    averageValue: number;
    maxValue: number;
    minValue: number;
  };
}

// Product Performance Analytics
export interface ProductPerformanceItem {
  product: {
    id: string;
    name: string;
    sku: string;
    category: {
      id: string;
      name: string;
    };
    stockQuantity: number;
    minStockLevel: number;
  };
  metrics: {
    revenue: number;
    unitsSold: number;
    averagePrice: number;
    turnoverRate: number;
    growthRate: number;
    profitMargin: number;
  };
}

export interface ProductPerformanceResponse {
  products: ProductPerformanceItem[];
  metric: PerformanceMetric;
  sortOrder: SortOrder;
  summary: {
    totalProducts: number;
    averageRevenue: number;
    totalRevenue: number;
    totalUnitsSold: number;
  };
}

// Customer Analytics
export interface CustomerAnalyticsItem {
  customer: {
    id: number;
    name: string;
    email: string;
    phone: string;
  };
  metrics: {
    totalSpent: number;
    orderCount: number;
    averageOrderValue: number;
    lastPurchase: string | null;
    purchaseFrequency: number;
    totalUnits: number;
  };
}

export interface CustomerAnalyticsResponse {
  customers: CustomerAnalyticsItem[];
  metric: CustomerMetric;
  summary: {
    totalCustomers: number;
    averageTotalSpent: number;
    totalRevenue: number;
    averageOrderValue: number;
  };
}

// Inventory Analytics
export interface InventoryAnalyticsItem {
  product: {
    id: string;
    name: string;
    sku: string;
    category: {
      id: string;
      name: string;
    };
    stockQuantity: number;
    minStockLevel: number;
  };
  metrics: {
    stockLevel: number;
    turnoverRate: number;
    daysOfInventory: number;
    stockValue: number;
    stockStatus: "LOW" | "MEDIUM" | "GOOD";
    isLowStock: boolean;
    totalUnitsSold: number;
  };
}

export interface InventoryAnalyticsResponse {
  inventory: InventoryAnalyticsItem[];
  metric: InventoryMetric;
  summary: {
    totalProducts: number;
    totalStockValue: number;
    averageStockLevel: number;
    lowStockCount: number;
    averageTurnoverRate: number;
  };
}

// Dashboard Summary
/** A cashier's own day (the dashboard of a cashier the owner hasn't allowed the whole shop) */
export interface OwnDay {
  todaysRevenue: number;
  todaysOrders: number;
  todaysAverageOrderValue: number;
  /** invoices this cashier put on hold */
  heldCount: number;
  /** this cashier's open shift, if any */
  shift: { id: string; startTime: string; register: string | null; openingBalance: number; sales: number; orders: number } | null;
}

export interface DashboardSummary {
  /** "own": a cashier's own day (own + stock alerts only); "shop": everything below */
  scope?: "shop" | "own";
  own?: OwnDay;
  /** the days the "current" figures cover (shop days, yyyy-MM-dd) */
  period?: { days: number; from: string; to: string; previousFrom: string; previousTo: string };
  overview: {
    currentRevenue: number;
    currentReturns: number;
    currentNetRevenue: number;
    previousRevenue: number;
    previousReturns: number;
    previousNetRevenue: number;
    /** null = nothing to compare with */
    revenueGrowth: number | null;
    netRevenueGrowth?: number | null;
    currentOrders: number;
    previousOrders: number;
    orderGrowth: number | null;
    currentReturnOrders?: number;
    currentRefunds?: number;
    currentTax?: number;
    totalRevenue: number;
    customerCount: number;
    /** customers who bought in the period */
    activeCustomers?: number;
    newCustomersToday: number;
    totalProducts: number;
    totalSuppliers: number;
    currentPurchases: number;
    previousPurchases: number;
    purchaseGrowth: number | null;
    currentPurchaseOrders: number;
    previousPurchaseOrders: number;
    purchaseOrderGrowth: number | null;
    totalPurchaseValue: number;
    /** null for cashiers (cost and profit are for managers) */
    grossProfit: number | null;
    previousGrossProfit?: number | null;
    profitGrowth?: number | null;
    /** gross profit / net revenue (without tax), % */
    profitMargin: number | null;
    averageOrderValue: number;
    returnRate: number;
    todaysRevenue: number;
    todaysOrders: number;
    todaysAverageOrderValue?: number;
  };
  /** one row per shop day of the period */
  dailySales?: Array<{ date: string; revenue: number; orders: number }>;
  /** money taken in the period per method, and what the period's invoices still owe */
  collections?: { byMethod: Array<{ method: string; amount: number }>; total: number; unpaid: number };
  /** best sellers of the period, by sales value */
  topProducts: Array<{
    id: string;
    name: string;
    sku: string;
    unitsSold: number;
    revenue: number;
    currentStock: number;
  }>;
  lowStockProducts: Array<{
    id: string;
    name: string;
    sku: string;
    stockQuantity: number;
    minStockLevel: number;
  }>;
  alerts: {
    lowStockCount: number;
    outOfStockCount: number;
  };
}

// Analytics Filters
export interface AnalyticsFilters {
  startDate?: string;
  endDate?: string;
  period?: TrendPeriod;
  metric?: TrendMetric | PerformanceMetric | CustomerMetric | InventoryMetric;
  sortOrder?: SortOrder;
  limit?: number;
  categoryId?: number;
}

// Return Types
export enum ReturnStatus {
  PENDING = "PENDING",
  COMPLETED = "COMPLETED",
  REJECTED = "REJECTED",
}

export interface ReturnItem {
  id: string;
  returnId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  reason?: string;
  condition?: "NEW" | "USED" | "DAMAGED" | "DEFECTIVE";
  createdAt: string;
  updatedAt: string;
  product?: Product;
}

export interface Return {
  id: string;
  returnNumber: string;
  originalSaleId: number;
  clientId?: number;
  companyId: number;
  userId: number;
  totalAmount: number;
  refundAmount: number;
  /** how the refund went back: CASH (out of a drawer), CARD, MOBILE_WALLET, BANK_TRANSFER; null = no refund */
  refundMethod?: string | null;
  status: ReturnStatus;
  reason?: string;
  notes?: string;
  returnDate: string;
  processedDate?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  originalSale?: {
    id: number;
    receiptNumber: string;
    saleDate: string;
    paymentMethod?: string;
    totalAmount?: number;
    items?: SaleItem[];
  };
  /** the drawer movements of the cash refund (return page) */
  drawer?: {
    id: string;
    type: string;
    amount: number;
    reason: string;
    createdAt: string;
    shift: { id: string; status: string; register?: { name: string } | null; user?: { fullname: string } | null };
  }[];
  /** the viewer may approve / reject (return page) */
  canManage?: boolean;
  client?: Client;
  user?: {
    id: number;
    fullname: string;
    email: string;
  };
  items?: ReturnItem[];
}

// Return Request/Response Types
export interface CreateReturnItemRequest {
  productId: string;
  quantity: number;
  unitPrice: number;
  reason?: string;
  condition?: "NEW" | "USED" | "DAMAGED" | "DEFECTIVE";
}

export interface CreateReturnRequest {
  originalSaleId: number;
  clientId?: number;
  companyId: number;
  userId?: number; // ignored by the server: the logged-in user is recorded
  items: CreateReturnItemRequest[];
  reason?: string;
  notes?: string;
  refundAmount?: number;
  refundMethod?: string;
  completeNow?: boolean; // approve in the same step (managers only)
}

export interface UpdateReturnStatusRequest {
  status: ReturnStatus;
  notes?: string;
  refundAmount?: number;
  refundMethod?: string;
  companyId: number;
}

export interface GetReturnListRequest {
  companyId: number;
  page?: number;
  limit?: number;
  search?: string;
  status?: ReturnStatus;
  clientId?: number;
  originalSaleId?: number;
  startDate?: string;
  endDate?: string;
}

export interface ReturnStatistics {
  totalReturns: number;
  pendingReturns: number;
  completedReturns: number;
  rejectedReturns: number;
  totalRefundAmount: number;
}

// Note: The ProfitLossReport and DashboardSummary interfaces are already defined above
// The backend will return the updated data with returns included

// Label Preset Types - For barcode label printing
export interface LabelPreset {
  id: string;
  companyId: number;
  name: string;
  description?: string;
  labelWidth: number;
  labelHeight: number;
  barcodeHeight: number;
  barcodeWidth: number;
  barcodeFormat: string;
  barcodeFontSize: number;
  showBarcodeText: boolean;
  headerFontSize: number;
  footerFontSize: number;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLabelPresetRequest {
  companyId: number;
  name: string;
  description?: string;
  labelWidth: number;
  labelHeight: number;
  barcodeHeight: number;
  barcodeWidth: number;
  barcodeFormat?: string;
  barcodeFontSize?: number;
  showBarcodeText?: boolean;
  headerFontSize?: number;
  footerFontSize?: number;
  isDefault?: boolean;
  isActive?: boolean;
}

export interface UpdateLabelPresetRequest {
  companyId: number;
  name?: string;
  description?: string;
  labelWidth?: number;
  labelHeight?: number;
  barcodeHeight?: number;
  barcodeWidth?: number;
  barcodeFormat?: string;
  barcodeFontSize?: number;
  showBarcodeText?: boolean;
  headerFontSize?: number;
  footerFontSize?: number;
  isDefault?: boolean;
  isActive?: boolean;
}

export interface GetLabelPresetsRequest {
  companyId: number;
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}

// ==================== EXPENSE MANAGEMENT ====================

// Expense Category Types
export interface ExpenseCategory {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  isActive: boolean;
  companyId: number;
  createdAt: string;
  updatedAt: string;
  _count?: {
    expenses: number;
  };
}

export interface CreateExpenseCategoryRequest {
  name: string;
  description?: string;
  icon?: string;
  color?: string;
}

export interface UpdateExpenseCategoryRequest {
  name?: string;
  description?: string;
  icon?: string;
  color?: string;
  isActive?: boolean;
}

// Expense Types
export interface Expense {
  id: string;
  expenseNumber: string;
  companyId: number;
  categoryId: string;
  userId: number;
  amount: number;
  paymentMethod: string;
  title: string;
  description?: string;
  notes?: string;
  expenseDate: string;
  receiptFileId?: number;
  createdAt: string;
  updatedAt: string;
  category?: {
    id: string;
    name: string;
    icon?: string;
    color?: string;
  };
  user?: {
    id: number;
    fullname: string;
    email: string;
  };
  receiptFile?: {
    id: number;
    title: string;
    format: string;
    size: number;
  };
}

export interface CreateExpenseRequest {
  categoryId: string;
  amount: number;
  paymentMethod?: string;
  title: string;
  description?: string;
  notes?: string;
  expenseDate?: string;
  receiptFileId?: number;
  /** treasury account it is paid from (default: the method's default) */
  accountId?: string;
}

export interface UpdateExpenseRequest {
  categoryId?: string;
  amount?: number;
  paymentMethod?: string;
  title?: string;
  description?: string;
  notes?: string;
  expenseDate?: string;
  receiptFileId?: number;
  accountId?: string;
}

export interface GetExpenseListRequest {
  companyId: number;
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  startDate?: string;
  endDate?: string;
}

export interface GetExpenseListResponse {
  list: Expense[];
  totalCount: number;
  totalAmount: number;
}

export interface ExpenseSummaryResponse {
  totalAmount: number;
  totalCount: number;
  byCategory: Array<{
    categoryId: string;
    categoryName: string;
    icon?: string;
    color?: string;
    amount: number;
    count: number;
  }>;
}
