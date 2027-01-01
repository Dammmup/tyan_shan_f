import type {
  AuditLogEntry,
  CancellationsReport,
  Category,
  DashboardStats,
  Discount,
  Employee,
  GeneratedSecret,
  Hall,
  HousePolicy,
  Ingredient,
  KitchenOrder,
  LoginResponse,
  Modifier,
  ModifierGroup,
  Order,
  OrderItem,
  OrderSummary,
  PaymentMethod,
  PaymentSplit,
  Printer,
  PrinterAgent,
  PrinterStatus,
  PrintJob,
  Product,
  ProductAvailability,
  ProductRecipe,
  Receipt,
  Refundable,
  ReportRow,
  ReportTableResult,
  Role,
  Restaurant,
  Shift,
  ShiftCloseBlockers,
  ShiftReport,
  Table,
  Tender,
  UnsentReceipt,
} from '../types';
import { api } from './client';
import { useAuthStore } from '../stores/authStore';

function withRestaurant<T extends Record<string, unknown>>(params?: T): T & { restaurantId?: string } {
  const rid =
    useAuthStore.getState().restaurantId ||
    useAuthStore.getState().user?.restaurantId ||
    undefined;
  return { ...(params || ({} as T)), ...(rid ? { restaurantId: rid } : {}) };
}

export const hallsApi = {
  list: () => api.get<Hall[]>('/halls', { params: withRestaurant() }).then((r) => r.data),
  create: (body: Partial<Hall>) =>
    api.post<Hall>('/halls', withRestaurant(body as Record<string, unknown>)).then((r) => r.data),
  update: (id: string, body: Partial<Hall>) =>
    api.patch<Hall>(`/halls/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.patch(`/halls/${id}`, { isActive: false }),
};

export const tablesApi = {
  list: (hallId?: string) =>
    api
      .get<Table[]>('/tables', { params: withRestaurant({ hallId }) })
      .then((r) => r.data),
  create: (body: Partial<Table>) =>
    api.post<Table>('/tables', withRestaurant(body as Record<string, unknown>)).then((r) => r.data),
  update: (id: string, body: Partial<Table>) =>
    api.patch<Table>(`/tables/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.patch(`/tables/${id}`, { isActive: false }),
};

export const menuApi = {
  categories: () => api.get<Category[]>('/menu/categories').then((r) => r.data),
  createCategory: (body: Partial<Category> & { name: string }) =>
    api.post<Category>('/menu/categories', body).then((r) => r.data),
  updateCategory: (id: string, body: Partial<Category>) =>
    api.patch<Category>(`/menu/categories/${id}`, body).then((r) => r.data),
  removeCategory: (id: string) => api.delete(`/menu/categories/${id}`),
  /** With a hall, prices are the ones that hall charges. */
  products: (params?: { categoryId?: string; hallId?: string }) =>
    api.get<Product[]>('/menu/products', { params }).then((r) => r.data),
  stock: () => api.get<Product[]>('/menu/stock').then((r) => r.data),
  adjustStock: (id: string, body: { delta: number; reason?: string }) =>
    api.patch<Product>(`/menu/products/${id}/stock`, body).then((r) => r.data),
  ingredients: () => api.get<Ingredient[]>('/menu/ingredients').then((r) => r.data),
  createIngredient: (body: { name: string; unit?: string; stockQty?: number }) =>
    api.post<Ingredient>('/menu/ingredients', body).then((r) => r.data),
  adjustIngredientStock: (id: string, body: { delta: number; reason?: string }) =>
    api.patch<Ingredient>(`/menu/ingredients/${id}/stock`, body).then((r) => r.data),
  removeIngredient: (id: string) => api.delete(`/menu/ingredients/${id}`),
  getRecipe: (productId: string) =>
    api.get<ProductRecipe | null>(`/menu/products/${productId}/recipe`).then((r) => r.data),
  upsertRecipe: (productId: string, lines: { ingredientId: string; qty: number }[]) =>
    api.put<ProductRecipe>(`/menu/products/${productId}/recipe`, { lines }).then((r) => r.data),
  createProduct: (body: Record<string, unknown>) =>
    api.post<Product>('/menu/products', body).then((r) => r.data),
  updateProduct: (id: string, body: Record<string, unknown>) =>
    api.patch<Product>(`/menu/products/${id}`, body).then((r) => r.data),
  removeProduct: (id: string) => api.delete(`/menu/products/${id}`),
  setStopList: (id: string, availability: ProductAvailability) =>
    api.patch<Product>(`/menu/products/${id}/stop-list`, { availability }).then((r) => r.data),
  modifierGroups: () =>
    api.get<ModifierGroup[]>('/menu/modifier-groups').then((r) => r.data),
  createModifierGroup: (body: {
    name: string;
    required?: boolean;
    minSelect?: number;
    maxSelect?: number;
  }) => api.post<ModifierGroup>('/menu/modifier-groups', body).then((r) => r.data),
  updateModifierGroup: (
    id: string,
    body: Partial<{
      name: string;
      required: boolean;
      minSelect: number;
      maxSelect: number;
      isActive: boolean;
    }>,
  ) => api.patch<ModifierGroup>(`/menu/modifier-groups/${id}`, body).then((r) => r.data),
  removeModifierGroup: (id: string) => api.delete(`/menu/modifier-groups/${id}`),
  modifiers: (groupId?: string) =>
    api.get<Modifier[]>('/menu/modifiers', { params: { groupId } }).then((r) => r.data),
  createModifier: (body: { name: string; groupId: string; priceTiyns: number }) =>
    api.post<Modifier>('/menu/modifiers', body).then((r) => r.data),
  updateModifier: (
    id: string,
    body: Partial<{ name: string; priceTiyns: number; isActive: boolean }>,
  ) => api.patch<Modifier>(`/menu/modifiers/${id}`, body).then((r) => r.data),
  removeModifier: (id: string) => api.delete(`/menu/modifiers/${id}`),
};

type OrderAnswer = { order: Order; items?: OrderItem[] };

/** The server sends the bill and its dishes side by side; screens want one thing. */
function toOrder(data: OrderAnswer & Partial<Pick<Order, 'tableName' | 'waiterName' | 'number'>>): Order {
  const { order, items, tableName, waiterName, number } = data;
  return {
    ...order,
    items: items ?? [],
    tableName: tableName ?? order.tableName,
    waiterName: waiterName ?? order.waiterName,
    number: number ?? order.number,
  };
}

const OPEN_STATUSES = 'OPEN,IN_PROGRESS,READY,SERVED';

export const ordersApi = {
  listOpen: () =>
    api
      .get<OrderSummary[]>('/orders', { params: withRestaurant({ status: OPEN_STATUSES }) })
      .then((r) => r.data),
  byTable: (tableId: string) =>
    api
      .get<OrderAnswer>(`/orders/by-table/${tableId}`, { params: withRestaurant() })
      .then((r) => toOrder(r.data)),
  get: (id: string) => api.get<OrderAnswer>(`/orders/${id}`).then((r) => toOrder(r.data)),
  create: (body: { tableId: string; guests?: number }) =>
    api.post<OrderAnswer>('/orders', withRestaurant(body)).then((r) => toOrder(r.data)),
  addItem: (
    orderId: string,
    body: {
      productId: string;
      quantity: number;
      modifierIds?: string[];
      note?: string;
      clientRequestId: string;
    },
  ) => api.post(`/orders/${orderId}/items`, body).then(() => ordersApi.get(orderId)),
  removeItem: (orderId: string, itemId: string) =>
    api.delete(`/orders/${orderId}/items/${itemId}`).then(() => ordersApi.get(orderId)),
  cancel: (orderId: string) => api.post(`/orders/${orderId}/cancel`).then((r) => r.data),
  setPrepaid: (
    orderId: string,
    body: { amountTiyns: number; method?: Tender; note?: string },
  ) => api.post<OrderAnswer>(`/orders/${orderId}/prepaid`, body).then((r) => toOrder(r.data)),
  transfer: (orderId: string, body: { targetTableId: string; itemIds?: string[] }) =>
    api
      .post<{ source: OrderAnswer; target: OrderAnswer }>(`/orders/${orderId}/transfer`, body)
      .then((r) => ({ source: toOrder(r.data.source), target: toOrder(r.data.target) })),
  sendToKitchen: (orderId: string, itemIds?: string[]) =>
    api.post(`/orders/${orderId}/suborders`, { itemIds }).then(() => ordersApi.get(orderId)),
  markServed: (orderId: string, itemIds?: string[]) =>
    api.post(`/orders/${orderId}/served`, { itemIds }).then(() => ordersApi.get(orderId)),
  precheck: (orderId: string) =>
    api.post<{ ok: boolean; printJobId: string }>(`/orders/${orderId}/precheck`).then((r) => r.data),
};

export const kitchenApi = {
  list: () =>
    api.get<KitchenOrder[]>('/kitchen', { params: withRestaurant() }).then((r) => r.data),
  cooking: (id: string) => api.post<KitchenOrder>(`/kitchen/${id}/cooking`).then((r) => r.data),
  ready: (id: string) => api.post<KitchenOrder>(`/kitchen/${id}/ready`).then((r) => r.data),
  served: (id: string) => api.post<KitchenOrder>(`/kitchen/${id}/served`).then((r) => r.data),
};

export const paymentsApi = {
  create: (body: {
    orderId: string;
    method: PaymentMethod;
    /** What the screen showed; the server refuses if the bill has changed since. */
    amountTiyns: number;
    /** Cash handed over; the server derives the change from it. */
    receivedCashTiyns?: number;
    splits?: PaymentSplit[];
  }) =>
    api
      .post<{ payment?: { fiscalReceiptNo?: string; fiscalStatus?: string; fiscalError?: string } }>(
        '/payments',
        body,
      )
      .then((r) => r.data),
  refundable: (orderId: string) =>
    api.get<Refundable>(`/payments/orders/${orderId}/refundable`).then((r) => r.data),
  refund: (
    orderId: string,
    body: {
      items?: Array<{ itemId: string; quantity: number }>;
      reason: string;
      method?: Tender;
    },
  ) => api.post(`/payments/orders/${orderId}/refund`, body).then((r) => r.data),
  receipts: (orderId: string) =>
    api.get<Receipt[]>(`/payments/orders/${orderId}/receipts`).then((r) => r.data),
  printReceipt: (id: string) =>
    api.post(`/payments/fiscal/${id}/print`).then((r) => r.data),
  /** Documents the OFD has not accepted yet. */
  unsentFiscal: () =>
    api
      .get<UnsentReceipt[]>('/payments/fiscal/unsent', { params: withRestaurant() })
      .then((r) => r.data),
  retryFiscal: (id: string) =>
    api
      .post<UnsentReceipt[]>(`/payments/fiscal/${id}/retry`, {}, { params: withRestaurant() })
      .then((r) => r.data),
  retryAllFiscal: () =>
    api
      .post<UnsentReceipt[]>('/payments/fiscal/retry', {}, { params: withRestaurant() })
      .then((r) => r.data),
  xReport: () =>
    api
      .post<{ ok: boolean; skipped?: boolean; error?: string; reportNumber?: string }>(
        '/payments/fiscal/x-report',
        {},
        { params: withRestaurant() },
      )
      .then((r) => r.data),
};

export const shiftsApi = {
  current: () =>
    api.get<Shift | null>('/shifts/current', { params: withRestaurant() }).then((r) => r.data || null),
  list: (limit = 20) =>
    api.get<Shift[]>('/shifts', { params: withRestaurant({ limit }) }).then((r) => r.data),
  open: (openingCashTiyns: number) =>
    api.post<Shift>('/shifts/open', withRestaurant({ openingCashTiyns })).then((r) => r.data),
  /** What currently stands in the way of closing the shift, and the drawer. */
  closeBlockers: () =>
    api
      .get<ShiftCloseBlockers>('/shifts/close-blockers', { params: withRestaurant() })
      .then((r) => r.data),
  close: (
    shiftId: string,
    body: {
      actualCashTiyns: number;
      closeNote?: string;
      forceWithoutZReport?: boolean;
      confirmOpenOrders?: boolean;
    },
  ) => api.post<Shift>(`/shifts/${shiftId}/close`, body).then((r) => r.data),
  cash: (
    shiftId: string,
    body: {
      type: 'CASH_IN' | 'CASH_OUT';
      amountTiyns: number;
      reason?: string;
      clientRequestId: string;
    },
  ) => api.post(`/shifts/${shiftId}/cash`, body).then((r) => r.data),
};

export const authApi = {
  /** Other devices are signed out; this one gets a fresh session back. */
  changePassword: (currentPassword: string, newPassword: string) =>
    api
      .post<LoginResponse>('/auth/change-password', { currentPassword, newPassword })
      .then((r) => r.data),
};

export const usersApi = {
  list: () =>
    api.get<Employee[]>('/users', { params: withRestaurant() }).then((r) => r.data),
  create: (body: Record<string, unknown>) =>
    api.post<Employee>('/users', withRestaurant(body)).then((r) => r.data),
  update: (id: string, body: Record<string, unknown>) =>
    api.patch<Employee>(`/users/${id}`, body).then((r) => r.data),
  /** Without a PIN the server makes up a free one and shows it once. */
  setPin: (id: string, pin?: string) =>
    api.post<GeneratedSecret>(`/users/${id}/pin`, pin ? { pin } : {}).then((r) => r.data),
  setPassword: (id: string, password?: string) =>
    api
      .post<GeneratedSecret>(`/users/${id}/password`, password ? { password } : {})
      .then((r) => r.data),
  archive: (id: string) => api.delete(`/users/${id}`).then((r) => r.data),
};

export const rolesApi = {
  list: () => api.get<Role[]>('/roles').then((r) => r.data),
  create: (body: { name: string; permissions: string[] }) =>
    api.post<Role>('/roles', body).then((r) => r.data),
  update: (id: string, body: { name?: string; permissions?: string[] }) =>
    api.patch<Role>(`/roles/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.delete(`/roles/${id}`),
};

export const restaurantsApi = {
  list: () => api.get<Restaurant[]>('/restaurants').then((r) => r.data),
  get: (id: string) => api.get<Restaurant>(`/restaurants/${id}`).then((r) => r.data),
  update: (
    id: string,
    body: Partial<
      Pick<Restaurant, 'name' | 'address' | 'timezone' | 'serviceChargePercent' | 'fiscal'>
    > & { policy?: Partial<HousePolicy> },
  ) => api.patch<Restaurant>(`/restaurants/${id}`, body).then((r) => r.data),
};

export const printersApi = {
  list: () =>
    api.get<Printer[]>('/printers', { params: withRestaurant() }).then((r) => r.data),
  /** Whether slips come out right now; anyone who sends them may ask. */
  status: () =>
    api.get<PrinterStatus>('/printers/status', { params: withRestaurant() }).then((r) => r.data),
  agents: () =>
    api.get<PrinterAgent[]>('/printers/agents', { params: withRestaurant() }).then((r) => r.data),
  createAgent: (deviceName: string) =>
    api
      .post<PrinterAgent>('/printers/agents', withRestaurant({ deviceName }))
      .then((r) => r.data),
  removeAgent: (id: string) => api.delete(`/printers/agents/${id}`),
  create: (body: Partial<Printer>) =>
    api
      .post<Printer>('/printers', withRestaurant(body as Record<string, unknown>))
      .then((r) => r.data),
  update: (id: string, body: Partial<Printer>) =>
    api.patch<Printer>(`/printers/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.delete(`/printers/${id}`),
};

export const discountsApi = {
  list: () =>
    api.get<Discount[]>('/discounts', { params: withRestaurant() }).then((r) => r.data),
  create: (body: Record<string, unknown>) =>
    api.post<Discount>('/discounts', withRestaurant(body)).then((r) => r.data),
  update: (id: string, body: Record<string, unknown>) =>
    api.patch<Discount>(`/discounts/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.delete(`/discounts/${id}`),
  apply: (orderId: string, discountId: string) =>
    api
      .post(`/discounts/orders/${orderId}/apply`, { discountId })
      .then((r) => r.data),
  removeFromOrder: (orderId: string) =>
    api.delete(`/discounts/orders/${orderId}`).then((r) => r.data),
};

/**
 * Scope shared by every report: one day, a range, or a single shift. `shiftId`
 * wins over the dates, matching the server.
 */
export type ReportScopeParams = {
  date?: string;
  dateFrom?: string;
  dateTo?: string;
  shiftId?: string;
};

function scopeParams(scope?: ReportScopeParams | string) {
  if (!scope) return withRestaurant({});
  const s = typeof scope === 'string' ? { date: scope } : scope;
  return withRestaurant({
    ...(s.shiftId ? { shiftId: s.shiftId } : {}),
    ...(s.date ? { date: s.date } : {}),
    ...(s.dateFrom ? { dateFrom: s.dateFrom } : {}),
    ...(s.dateTo ? { dateTo: s.dateTo } : {}),
  });
}

type ApiTable<TRow> = {
  rows: TRow[];
  total: Record<string, number>;
  scope?: ReportTableResult['scope'];
  summary?: ReportTableResult['summary'];
};

/** Totals come from the server: an average, for one, is not a sum of averages. */
function toTable<TRow>(
  data: ApiTable<TRow>,
  count: string,
  amount: string,
  map: (row: TRow, index: number) => ReportRow,
): ReportTableResult {
  const { total } = data;
  return {
    rows: data.rows.map(map),
    total: {
      count: total[count] ?? 0,
      amountTiyns: total[amount] ?? 0,
      refundsTiyns: total.refundsTiyns ?? 0,
      netTiyns: total.netTiyns ?? total[amount] ?? 0,
      averageCheckTiyns: total.averageCheckTiyns,
    },
    scope: data.scope,
    summary: data.summary,
  };
}

export const reportsApi = {
  dashboard: (scope?: ReportScopeParams | string, limit?: number) =>
    api
      .get<DashboardStats>('/reports/dashboard/today', {
        params: { ...scopeParams(scope), ...(limit ? { limit } : {}) },
      })
      .then((r) => r.data),

  waiters: (scope?: ReportScopeParams | string) =>
    api
      .get<
        ApiTable<{
          waiterId?: string;
          _id: string;
          orders: number;
          guests: number;
          revenueTiyns: number;
          refundsTiyns: number;
          netTiyns: number;
          averageCheckTiyns: number;
          discountTiyns: number;
        }>
      >('/reports/by-waiters', { params: scopeParams(scope) })
      .then((r) =>
        toTable(r.data, 'orders', 'revenueTiyns', (row, index) => ({
          key: row.waiterId ?? `${row._id}-${index}`,
          label: row._id || '—',
          count: row.orders,
          amountTiyns: row.revenueTiyns,
          refundsTiyns: row.refundsTiyns,
          netTiyns: row.netTiyns,
          extra: {
            guests: row.guests,
            averageCheckTiyns: row.averageCheckTiyns,
            discountTiyns: row.discountTiyns,
          },
        })),
      ),

  products: (scope?: ReportScopeParams | string) =>
    api
      .get<
        ApiTable<{
          _id: { productId?: string; name?: string };
          name?: string;
          qty: number;
          refundedQty: number;
          grossTiyns: number;
          discountTiyns: number;
          serviceTiyns: number;
          refundsTiyns: number;
          netTiyns: number;
        }>
      >('/reports/by-products', { params: scopeParams(scope) })
      .then((r) =>
        toTable(r.data, 'qty', 'grossTiyns', (row, index) => ({
          key: `${row._id?.productId ?? ''}-${index}`,
          label: row._id?.name || row.name || '—',
          count: row.qty,
          amountTiyns: row.grossTiyns,
          refundsTiyns: row.refundsTiyns,
          // Net of the allocated discount, service charge and refunds, so the
          // column adds up to the same revenue the dashboard shows.
          netTiyns: row.netTiyns,
          extra: {
            discountTiyns: row.discountTiyns,
            serviceTiyns: row.serviceTiyns,
            refundedQty: row.refundedQty,
          },
        })),
      ),

  payments: (scope?: ReportScopeParams | string) =>
    api
      .get<
        ApiTable<{
          _id: string;
          count: number;
          amountTiyns: number;
          prepaidTiyns: number;
          refundsTiyns: number;
          netTiyns: number;
        }>
      >('/reports/by-payment-methods', { params: scopeParams(scope) })
      .then((r) =>
        toTable(r.data, 'count', 'amountTiyns', (row) => ({
          key: row._id,
          label: row._id || '—',
          count: row.count,
          amountTiyns: row.amountTiyns,
          refundsTiyns: row.refundsTiyns,
          netTiyns: row.netTiyns,
          extra: { prepaidTiyns: row.prepaidTiyns },
        })),
      ),

  cancellations: (scope?: ReportScopeParams | string) =>
    api
      .get<CancellationsReport>('/reports/cancellations', { params: scopeParams(scope) })
      .then((r) => r.data),

  shift: (id: string) =>
    api
      .get<ShiftReport | null>(`/reports/shifts/${id}`, { params: withRestaurant() })
      .then((r) => r.data),
};

export const printJobsApi = {
  list: (status?: PrintJob['status']) =>
    api
      .get<PrintJob[]>('/printers/print-jobs', {
        params: withRestaurant(status ? { status } : {}),
      })
      .then((r) => r.data),
  retry: (id: string) =>
    api.post<PrintJob>(`/printers/print-jobs/${id}/retry`).then((r) => r.data),
};

export const auditApi = {
  list: (params: { limit: number; skip?: number; userId?: string; actions?: string }) =>
    api
      .get<AuditLogEntry[]>('/audit', { params: withRestaurant(params) })
      .then((r) => r.data),
};
