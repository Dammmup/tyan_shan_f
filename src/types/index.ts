export type UserStatus = 'ACTIVE' | 'ARCHIVED' | 'BLOCKED';
export type TableStatus = 'FREE' | 'OCCUPIED' | 'RESERVED' | 'DISABLED';
export type OrderStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'READY'
  | 'SERVED'
  | 'PAID'
  | 'CANCELLED';
export type OrderItemStatus =
  | 'NEW'
  | 'SENT'
  | 'COOKING'
  | 'READY'
  | 'SERVED'
  | 'CANCELLED';
export type KitchenStatus =
  | 'NEW'
  | 'ACCEPTED'
  | 'COOKING'
  | 'READY'
  | 'SERVED'
  | 'CANCELLED';
export type ProductionCenter =
  | 'COLD'
  | 'KITCHEN'
  | 'BAR'
  | 'GRILL'
  | 'DESSERT'
  | 'OTHER';
export type PaymentMethod = 'CASH' | 'CARD' | 'SPLIT';
export type ShiftStatus = 'OPEN' | 'CLOSED';
export type DiscountType = 'PERCENT' | 'FIXED';
export type ProductAvailability = 'AVAILABLE' | 'STOPPED' | 'HIDDEN';

export type AppRole =
  | 'OWNER'
  | 'ADMIN'
  | 'MANAGER'
  | 'CASHIER'
  | 'WAITER'
  | 'SENIOR_WAITER'
  | 'KITCHEN'
  | 'BAR'
  | string;

export interface AuthUser {
  id: string;
  email?: string;
  name: string;
  role: AppRole;
  roleId?: string;
  organizationId: string;
  restaurantId: string | null;
  permissions: string[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface Hall {
  _id: string;
  name: string;
  restaurantId: string;
  sortOrder?: number;
}

export interface Table {
  _id: string;
  name: string;
  hallId: string;
  restaurantId: string;
  status: TableStatus;
  seats?: number;
  capacity?: number;
  positionX?: number;
  positionY?: number;
  width?: number;
  height?: number;
  currentOrderId?: string | null;
}

export interface Category {
  _id: string;
  name: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface Modifier {
  _id: string;
  name: string;
  groupId?: string;
  priceTiyns: number;
  isActive?: boolean;
}

export interface ModifierGroup {
  _id: string;
  name: string;
  minSelect?: number;
  maxSelect?: number;
  required?: boolean;
  modifiers: Modifier[];
}

export interface Employee {
  id: string;
  _id?: string;
  name: string;
  email?: string;
  roleId: string;
  roleName?: string;
  status: UserStatus;
  restaurantId?: string | null;
  hasPin?: boolean;
  /** Visible to owner/admin only. */
  pinCode?: string | null;
}

export interface Product {
  _id: string;
  name: string;
  categoryId: string;
  basePriceTiyns?: number;
  priceTiyns: number;
  availability: ProductAvailability;
  productionCenter: ProductionCenter;
  description?: string;
  isActive?: boolean;
  modifierGroupIds?: string[];
  modifierGroups?: ModifierGroup[];
  trackStock?: boolean;
  stockQty?: number;
}

export interface OrderItemModifier {
  modifierId: string;
  name?: string;
  nameSnapshot?: string;
  priceTiyns?: number;
  priceSnapshot?: number;
}

export interface OrderItem {
  _id: string;
  productId: string;
  nameSnapshot: string;
  priceSnapshot: number;
  quantity: number;
  status: OrderItemStatus;
  productionCenter?: ProductionCenter;
  modifiers?: OrderItemModifier[];
  /** Line total in tiyns (API field). */
  lineTotalTiyns?: number;
  /** Legacy alias — prefer lineTotalTiyns. */
  totalTiyns?: number;
  note?: string;
}

export interface Order {
  _id: string;
  number?: number | string;
  tableId: string;
  tableName?: string;
  hallId?: string;
  waiterId?: string;
  waiterName?: string;
  status: OrderStatus;
  guests?: number;
  items: OrderItem[];
  subtotalTiyns: number;
  discountTiyns?: number;
  serviceChargeTiyns?: number;
  totalTiyns: number;
  prepaidTiyns?: number;
  prepaidMethod?: 'CASH' | 'CARD' | null;
  prepaidNote?: string;
  createdAt?: string;
  updatedAt?: string;
  paidAt?: string | null;
  precheckPrintedAt?: string | null;
}

export interface DashboardOrderSummary {
  _id: string;
  status: OrderStatus;
  subtotalTiyns?: number;
  discountTiyns?: number;
  serviceChargeTiyns?: number;
  totalTiyns: number;
  prepaidTiyns?: number;
  guests?: number;
  tableId: string;
  tableName?: string;
  waiterId?: string;
  waiterName?: string;
  createdAt?: string;
  paidAt?: string | null;
  precheckPrintedAt?: string | null;
  methods?: string[];
  number?: string;
}

/** Scope a report was actually computed for, echoed back by the API. */
export interface ReportScope {
  mode: 'shift' | 'range';
  timezone: string;
  dateFrom: string | null;
  dateTo: string | null;
  shiftId: string | null;
}

/**
 * Shared revenue figures. Every report derives from the same order fields, so
 * `reconciliationDeltaTiyns` should always be 0 — anything else means the data
 * is inconsistent and is surfaced in the UI rather than hidden.
 */
export interface RevenueSummary {
  ordersCount: number;
  guestsCount: number;
  subtotalTiyns: number;
  discountTiyns: number;
  serviceChargeTiyns: number;
  revenueTiyns: number;
  averageCheckTiyns: number;
  prepaidTiyns: number;
  paymentsTiyns: number;
  changeTiyns: number;
  reconciliationDeltaTiyns: number;
}

/** One row of a tabular report, already flattened for display. */
export interface ReportRow {
  label: string;
  count?: number;
  amountTiyns: number;
  extra?: Record<string, number | string | undefined>;
}

export interface ReportTableResult {
  rows: ReportRow[];
  total: { count: number; amountTiyns: number };
  scope?: ReportScope;
  summary?: RevenueSummary;
}

export interface CancellationsReport {
  scope: ReportScope;
  summary: {
    itemsCancelled: number;
    itemsAmountTiyns: number;
    itemsAfterSend: number;
    ordersCancelled: number;
    ordersAmountTiyns: number;
  };
  byUser: Array<{
    userId: string;
    name: string;
    items: number;
    amountTiyns: number;
    afterSend: number;
  }>;
  items: Array<{
    _id: string;
    orderId: string;
    name: string;
    quantity: number;
    lineTotalTiyns: number;
    fromStatus?: string | null;
    cancelledAt?: string | null;
    cancelledBy: string;
  }>;
  orders: Array<{
    _id: string;
    number: string;
    tableName: string;
    totalTiyns: number;
    cancelledAt?: string | null;
    cancelledBy: string;
    precheckPrinted: boolean;
  }>;
}

/** A check the OFD has not accepted; these block closing the shift. */
export interface UnsentReceipt {
  paymentId: string;
  orderId: string;
  amountTiyns: number;
  method?: PaymentMethod;
  attempts?: number;
  error?: string | null;
  createdAt?: string;
}

export interface ShiftCloseBlockers {
  shiftId: string | null;
  canClose: boolean;
  pendingOrders: Array<{
    orderId: string;
    tableId: string;
    tableName: string;
    totalTiyns: number;
    precheckPrintedAt?: string | null;
  }>;
  unsentReceipts: UnsentReceipt[];
}

export interface PrintJob {
  _id: string;
  orderId: string;
  status: 'PENDING' | 'SENT' | 'PRINTED' | 'FAILED' | 'ACKED';
  productionCenter?: ProductionCenter;
  attempts: number;
  lastError?: string;
  createdAt?: string;
  ackedAt?: string;
  payload?: { type?: string; agent?: { centerLabel?: string } };
}

export interface KitchenOrderItem {
  name: string;
  quantity: number;
  modifiers?: Array<string | { name?: string }>;
  note?: string;
}

export interface KitchenOrder {
  _id: string;
  orderId: string;
  orderNumber?: number | string;
  tableName?: string;
  status: KitchenStatus;
  productionCenter: ProductionCenter;
  items: KitchenOrderItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentSplit {
  method: 'CASH' | 'CARD';
  amountTiyns: number;
}

export interface Shift {
  _id: string;
  status: ShiftStatus;
  openedAt: string;
  closedAt?: string;
  openingCashTiyns: number;
  closingCashTiyns?: number;
  actualCashTiyns?: number;
  expectedCashTiyns?: number;
  discrepancyTiyns?: number;
  openedByName?: string;
  closeNote?: string;
  /** Z-report identifiers, present once the fiscal shift was closed. */
  fiscalZReportNumber?: string | null;
  fiscalShiftNumber?: string | null;
  fiscalClosedAt?: string | null;
  fiscalError?: string | null;
}

export interface ShiftReport {
  shift: Shift;
  summary: RevenueSummary;
  byMethod: Record<string, { count: number; amountTiyns: number }>;
  paymentsCount: number;
  paymentsTotalTiyns: number;
  prepaidTotalTiyns: number;
  changeTotalTiyns: number;
  ordersCount: number;
  paidOrders: number;
  openOrders: number;
  cancelledOrders: number;
  cancelledTotalTiyns: number;
  openingCashTiyns: number;
  expectedCashTiyns?: number | null;
  actualCashTiyns?: number | null;
  discrepancyTiyns?: number | null;
}

export interface Role {
  _id: string;
  name: string;
  permissions: string[];
}

export interface FiscalConfig {
  mode?: string;
  apiUrl?: string;
  login?: string;
  /** Write-only: the API never returns secrets, only the hasX flags. */
  password?: string;
  cashboxUniqueNumber?: string;
  apiKey?: string;
  hasPassword?: boolean;
  hasApiKey?: boolean;
  vatEnabled?: boolean;
  taxPercent?: number;
  taxType?: number;
  checkPath?: string;
  zReportPath?: string;
  xReportPath?: string;
  moneyOperationPath?: string;
  cashboxRegistrationNumber?: string;
  taxPayerBin?: string;
  taxPayerName?: string;
  ofdName?: string;
}

export interface Restaurant {
  _id: string;
  name: string;
  address?: string;
  timezone?: string;
  serviceChargePercent?: number;
  isActive?: boolean;
  fiscal?: FiscalConfig;
}

export interface Ingredient {
  _id: string;
  name: string;
  unit: string;
  stockQty: number;
  isActive?: boolean;
}

export interface RecipeLine {
  ingredientId: string;
  qty: number;
}

export interface ProductRecipe {
  _id?: string;
  productId: string;
  lines: RecipeLine[];
}

export interface Printer {
  _id: string;
  name: string;
  ip: string;
  port: number;
  productionCenter?: ProductionCenter;
  isActive?: boolean;
}

export interface Discount {
  _id: string;
  name: string;
  type: DiscountType;
  value: number;
  isActive?: boolean;
  maxPercent?: number;
  maxPercentAllowed?: number;
}

export interface DashboardStats {
  revenueTodayTiyns: number;
  ordersCount: number;
  avgCheckTiyns: number;
  guestsCount: number;
  ordersOpen?: number;
  ordersPaid?: number;
  openTotalTiyns?: number;
  summary?: RevenueSummary;
  scope?: ReportScope;
  paidOrders?: DashboardOrderSummary[];
  openOrders?: DashboardOrderSummary[];
}

export interface AuditLogEntry {
  _id: string;
  action: string;
  entity?: string;
  entityId?: string;
  userName?: string;
  createdAt: string;
  meta?: Record<string, unknown>;
}

export interface ReportRow {
  label: string;
  count?: number;
  amountTiyns: number;
}
