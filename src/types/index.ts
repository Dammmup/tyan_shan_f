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
/** Ways money changes hands; SPLIT is a mix of them. */
export type Tender = 'CASH' | 'CARD' | 'QR';
export type PaymentMethod = Tender | 'SPLIT';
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
  /** Whether the person signed in may change this one. */
  canManage?: boolean;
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
  /** Why it is on the stop list: by hand, or because the stock ran out. */
  stoppedBy?: 'MANUAL' | 'AUTO' | null;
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
  note?: string;
  refundedQuantity?: number;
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
  prepaidMethod?: Tender | null;
  prepaidNote?: string;
  createdAt?: string;
  updatedAt?: string;
  paidAt?: string | null;
  precheckPrintedAt?: string | null;
  /** What the guest saw on the last printed pre-check. */
  precheckTotalTiyns?: number | null;
  refundedTiyns?: number;
  /** Joined to another table's bill. */
  mergedIntoOrderId?: string | null;
}

/** An order as the lists show it: no dishes. */
export type OrderSummary = Omit<Order, 'items'>;

export interface DashboardOrderSummary {
  _id: string;
  status: OrderStatus;
  subtotalTiyns?: number;
  discountTiyns?: number;
  serviceChargeTiyns?: number;
  totalTiyns: number;
  prepaidTiyns?: number;
  refundedTiyns?: number;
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
  /** Given back within the scope, whenever the sale was. */
  refundsTiyns: number;
  netRevenueTiyns: number;
  averageCheckTiyns: number;
  prepaidTiyns: number;
  paymentsTiyns: number;
  changeTiyns: number;
  reconciliationDeltaTiyns: number;
}

/** One row of a tabular report, already flattened for display. */
export interface ReportRow {
  /** Unique within the report; two dishes may share a name. */
  key: string;
  label: string;
  count?: number;
  amountTiyns: number;
  refundsTiyns?: number;
  netTiyns?: number;
  extra?: Record<string, number | undefined>;
}

export interface ReportTableResult {
  rows: ReportRow[];
  total: {
    count: number;
    amountTiyns: number;
    refundsTiyns: number;
    netTiyns: number;
    averageCheckTiyns?: number;
  };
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

export type FiscalStatus = 'NONE' | 'MOCK' | 'PENDING' | 'SENT' | 'ERROR';

/** A document the OFD has not accepted yet. */
export interface UnsentReceipt {
  type: 'payment' | 'refund' | 'cash' | 'shift';
  id: string;
  orderId: string | null;
  amountTiyns: number;
  /** PENDING goes out by itself; ERROR was rejected and needs a person. */
  status: FiscalStatus;
  error?: string | null;
  attempts: number;
  createdAt: string;
}

export interface OpenBill {
  orderId: string;
  tableId: string;
  tableName: string;
  totalTiyns: number;
  precheckPrintedAt?: string | null;
}

/** The drawer as the books see it right now. */
export interface DrawerState {
  openingTiyns: number;
  salesCashTiyns: number;
  refundsCashTiyns: number;
  cashInTiyns: number;
  cashOutTiyns: number;
  expectedTiyns: number;
}

export interface ShiftCloseBlockers {
  shiftId: string | null;
  canClose: boolean;
  /** The bill is printed, the payment is not recorded: these do block. */
  pendingOrders: OpenBill[];
  /** Guests still eating: closing asks first. */
  openOrders: OpenBill[];
  unsentReceipts: UnsentReceipt[];
  drawer?: DrawerState;
}

export interface Refund {
  _id: string;
  amountTiyns: number;
  method: PaymentMethod;
  reason?: string;
  createdAt?: string;
}

/** One receipt of a bill; it can be printed again. */
export interface Receipt {
  id: string;
  type: 'payment' | 'refund';
  amountTiyns: number;
  status: FiscalStatus;
  number: string | null;
  createdAt: string;
}

/** What can still be given back on a paid bill. */
export interface Refundable {
  orderId: string;
  totalTiyns: number;
  refundedTiyns: number;
  methods: Array<{ method: Tender; amountTiyns: number }>;
  items: Array<{
    itemId: string;
    name: string;
    quantity: number;
    refundedQuantity: number;
    paidTiyns: number;
  }>;
  refunds: Refund[];
}

export interface PrinterStatus {
  /** The computer next to the printer is connected. */
  online: boolean;
  pending: number;
  failed: number;
}

export interface PrinterAgent {
  _id: string;
  deviceName: string;
  lastSeenAt?: string | null;
  /** Shown once, right after the key is made. */
  token?: string;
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
  _id: string;
  name: string;
  quantity: number;
  modifiers?: OrderItemModifier[];
  note?: string;
  cancelled?: boolean;
}

export interface KitchenOrder {
  _id: string;
  orderId: string;
  orderNumber?: string;
  orderNote?: string;
  tableName?: string;
  waiterName?: string;
  status: KitchenStatus;
  productionCenter: ProductionCenter;
  items: KitchenOrderItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentSplit {
  method: Tender;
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
  fiscalStatus?: FiscalStatus;
  openOrdersAtClose?: number;
}

export interface ShiftReport {
  shift: Shift;
  summary: RevenueSummary;
  drawer: DrawerState;
  byMethod: Record<string, { count: number; amountTiyns: number }>;
  refundsByMethod: Record<string, { count: number; amountTiyns: number }>;
  paymentsCount: number;
  paymentsTotalTiyns: number;
  refundsTotalTiyns: number;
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
  isSystem?: boolean;
  /** Whether the person signed in may hand this role out. */
  assignable?: boolean;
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
  prepaymentReceipt?: 'SEPARATE' | 'WITH_FINAL';
  checkPath?: string;
  zReportPath?: string;
  xReportPath?: string;
  moneyOperationPath?: string;
  cashboxRegistrationNumber?: string;
  taxPayerBin?: string;
  taxPayerName?: string;
  ofdName?: string;
}

/** The owner's rules for the floor and the till. */
export interface HousePolicy {
  /** Lowest role that may shrink a bill after the pre-check is printed. */
  billEditMinRole: AppRole;
  discountLimits: { SENIOR_WAITER: number; CASHIER: number; MANAGER: number };
  roundToTenge: boolean;
}

export interface Restaurant {
  _id: string;
  name: string;
  address?: string;
  timezone?: string;
  serviceChargePercent?: number;
  isActive?: boolean;
  fiscal?: FiscalConfig;
  policy?: HousePolicy;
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
  /** Deposits of cancelled orders that never went back to the guest. */
  unreturnedDepositsTiyns?: number;
  summary?: RevenueSummary;
  scope?: ReportScope;
  paidOrders?: DashboardOrderSummary[];
  openOrders?: DashboardOrderSummary[];
}

export interface AuditLogEntry {
  _id: string;
  action: string;
  entityType?: string;
  entityId?: string;
  entityName?: string | null;
  userId?: string | null;
  userName?: string | null;
  createdAt: string;
  meta?: Record<string, unknown>;
}

/** Given out once, when a PIN or a password is made up by the server. */
export interface GeneratedSecret {
  generatedPin?: string;
  generatedPassword?: string;
}
