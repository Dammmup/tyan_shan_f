import type {
  AuditLogEntry,
  CancellationsReport,
  Category,
  DashboardStats,
  Discount,
  Employee,
  Hall,
  Ingredient,
  KitchenOrder,
  KitchenStatus,
  Modifier,
  ModifierGroup,
  Order,
  PaymentMethod,
  PaymentSplit,
  Printer,
  PrintJob,
  Product,
  ProductAvailability,
  ProductRecipe,
  ReportRow,
  ReportTableResult,
  Role,
  Restaurant,
  Shift,
  ShiftCloseBlockers,
  ShiftReport,
  Table,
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
  products: (categoryId?: string) =>
    api.get<Product[]>('/menu/products', { params: { categoryId } }).then((r) => r.data),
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

export const ordersApi = {
  list: (params?: { status?: string; open?: boolean }) => {
    const query: Record<string, string | boolean | undefined> = {
      status: params?.status,
    };
    if (params?.open) {
      query.status = 'OPEN,IN_PROGRESS,READY,SERVED';
    }
    return api.get<Order[]>('/orders', { params: withRestaurant(query) }).then((r) => {
      if (!params?.open) return r.data;
      const openStatuses = new Set(['OPEN', 'IN_PROGRESS', 'READY', 'SERVED']);
      return r.data.filter((o) => openStatuses.has(o.status));
    });
  },
  byTable: async (tableId: string) => {
    const raw = await api.get<Order | { order: Order; items: Order['items'] }>(
      `/orders/by-table/${tableId}`,
      { params: withRestaurant() },
    );
    const data = raw.data;
    if (data && typeof data === 'object' && 'order' in data) {
      return { ...data.order, items: data.items || [] };
    }
    return data as Order;
  },
  get: async (id: string) => {
    const raw = await api.get<Order | { order: Order; items: Order['items'] }>(`/orders/${id}`);
    const data = raw.data;
    if (data && typeof data === 'object' && 'order' in data) {
      return { ...data.order, items: data.items || [] };
    }
    return data as Order;
  },
  create: (body: { tableId: string; guests?: number }) =>
    api
      .post<Order | { order: Order; items?: Order['items'] }>(
        '/orders',
        withRestaurant(body as Record<string, unknown>),
      )
      .then((r) => {
        const data = r.data;
        if (data && typeof data === 'object' && 'order' in data) {
          return { ...data.order, items: data.items || [] };
        }
        return data as Order;
      }),
  addItem: (
    orderId: string,
    body: {
      productId: string;
      quantity: number;
      modifierIds?: string[];
      note?: string;
    },
  ) =>
    api.post<Order | { order: Order; items: Order['items'] }>(`/orders/${orderId}/items`, body).then(async () =>
      ordersApi.get(orderId),
    ),
  removeItem: (orderId: string, itemId: string) =>
    api.delete(`/orders/${orderId}/items/${itemId}`).then(async () => ordersApi.get(orderId)),
  cancel: (orderId: string) =>
    api.post(`/orders/${orderId}/cancel`).then(async () => ordersApi.get(orderId)),
  setPrepaid: (
    orderId: string,
    body: { amountTiyns: number; method?: 'CASH' | 'CARD'; note?: string },
  ) => api.post(`/orders/${orderId}/prepaid`, body).then(async () => ordersApi.get(orderId)),
  transfer: (orderId: string, body: { targetTableId: string; itemIds?: string[] }) =>
    api
      .post<{ source: Order; target: Order }>(`/orders/${orderId}/transfer`, body)
      .then((r) => r.data),
  sendSuborder: (orderId: string, itemIds?: string[]) =>
    api.post(`/orders/${orderId}/suborders`, { itemIds }).then(async () => ordersApi.get(orderId)),
  precheck: (orderId: string) =>
    api.post<{ ok: boolean; printJobId: string }>(`/orders/${orderId}/precheck`).then((r) => r.data),
};

export const kitchenApi = {
  list: (status?: KitchenStatus) =>
    api.get<KitchenOrder[]>('/kitchen', { params: { status } }).then((r) => r.data),
  accept: (id: string) => api.post<KitchenOrder>(`/kitchen/${id}/accept`).then((r) => r.data),
  cooking: (id: string) => api.post<KitchenOrder>(`/kitchen/${id}/cooking`).then((r) => r.data),
  ready: (id: string) => api.post<KitchenOrder>(`/kitchen/${id}/ready`).then((r) => r.data),
  served: (id: string) => api.post<KitchenOrder>(`/kitchen/${id}/served`).then((r) => r.data),
};

export const paymentsApi = {
  create: (body: {
    orderId: string;
    method: PaymentMethod;
    amountTiyns?: number;
    /** Cash handed over; the server derives the change from it. */
    receivedCashTiyns?: number;
    splits?: PaymentSplit[];
  }) => {
    const amountTiyns =
      body.amountTiyns ?? body.splits?.reduce((s, p) => s + p.amountTiyns, 0) ?? 0;
    return api
      .post('/payments', {
        orderId: body.orderId,
        method: body.method,
        amountTiyns,
        splits: body.splits,
        ...(body.receivedCashTiyns != null
          ? { receivedCashTiyns: body.receivedCashTiyns }
          : {}),
      })
      .then((r) => r.data);
  },
  /** Checks the OFD has not accepted yet. */
  unsentFiscal: () =>
    api
      .get<UnsentReceipt[]>('/payments/fiscal/unsent', { params: withRestaurant() })
      .then((r) => r.data),
  retryFiscal: (paymentId: string) =>
    api.post(`/payments/fiscal/${paymentId}/retry`).then((r) => r.data),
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
  current: () => api.get<Shift | null>('/shifts/current').then((r) => r.data),
  list: (limit = 20) =>
    api.get<Shift[]>('/shifts', { params: { limit } }).then((r) => r.data),
  open: (openingCashTiyns: number) =>
    api.post<Shift>('/shifts/open', { openingCashTiyns }).then((r) => r.data),
  /** What currently stands in the way of closing the shift. */
  closeBlockers: () =>
    api
      .get<ShiftCloseBlockers>('/shifts/close-blockers', { params: withRestaurant() })
      .then((r) => r.data),
  close: async (closingCashTiyns: number, opts?: { closeNote?: string; forceWithoutZReport?: boolean }) => {
    const current = await api.get<Shift | null>('/shifts/current').then((r) => r.data);
    if (!current?._id) throw new Error('No open shift');
    return api
      .post<Shift>(`/shifts/${current._id}/close`, {
        actualCashTiyns: closingCashTiyns,
        ...(opts?.closeNote ? { closeNote: opts.closeNote } : {}),
        ...(opts?.forceWithoutZReport ? { forceWithoutZReport: true } : {}),
      })
      .then((r) => r.data);
  },
  cashIn: async (amountTiyns: number, comment?: string) => {
    const current = await api.get<Shift | null>('/shifts/current').then((r) => r.data);
    if (!current?._id) throw new Error('No open shift');
    return api
      .post(`/shifts/${current._id}/cash`, {
        type: 'CASH_IN',
        amountTiyns,
        reason: comment,
      })
      .then((r) => r.data);
  },
  cashOut: async (amountTiyns: number, comment?: string) => {
    const current = await api.get<Shift | null>('/shifts/current').then((r) => r.data);
    if (!current?._id) throw new Error('No open shift');
    return api
      .post(`/shifts/${current._id}/cash`, {
        type: 'CASH_OUT',
        amountTiyns,
        reason: comment,
      })
      .then((r) => r.data);
  },
};

export const usersApi = {
  list: () => api.get<Employee[]>('/users').then((r) => r.data),
  create: (body: Record<string, unknown>) =>
    api.post<Employee>('/users', body).then((r) => r.data),
  update: (id: string, body: Record<string, unknown>) =>
    api.patch<Employee>(`/users/${id}`, body).then((r) => r.data),
  setPin: (id: string, pin: string) =>
    api.post(`/users/${id}/pin`, { pin }).then((r) => r.data),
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
    body: Partial<Pick<Restaurant, 'name' | 'address' | 'timezone' | 'serviceChargePercent' | 'fiscal'>>,
  ) => api.patch<Restaurant>(`/restaurants/${id}`, body).then((r) => r.data),
};

export const printersApi = {
  list: () => api.get<Printer[]>('/printers').then((r) => r.data),
  create: (body: Partial<Printer>) =>
    api.post<Printer>('/printers', body).then((r) => r.data),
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

type ApiTableResponse<TRow> = {
  rows: TRow[];
  total: Record<string, number>;
  scope?: ReportTableResult['scope'];
  summary?: ReportTableResult['summary'];
};

function toTable<TRow>(
  data: ApiTableResponse<TRow>,
  map: (row: TRow) => ReportRow,
): ReportTableResult {
  const rows = (data.rows || []).map(map);
  return {
    rows,
    total: {
      count: rows.reduce((s, r) => s + (r.count || 0), 0),
      amountTiyns: rows.reduce((s, r) => s + (r.amountTiyns || 0), 0),
    },
    scope: data.scope,
    summary: data.summary,
  };
}

export const reportsApi = {
  dashboard: (scope?: ReportScopeParams | string) =>
    api
      .get<DashboardStats>('/reports/dashboard/today', { params: scopeParams(scope) })
      .then((r) => r.data),

  waiters: (scope?: ReportScopeParams | string) =>
    api
      .get<
        ApiTableResponse<{
          _id: string;
          orders: number;
          guests: number;
          revenueTiyns: number;
          discountTiyns: number;
          averageCheckTiyns: number;
        }>
      >('/reports/by-waiters', { params: scopeParams(scope) })
      .then((r) =>
        toTable(r.data, (row) => ({
          label: String(row._id || '—'),
          count: row.orders,
          amountTiyns: row.revenueTiyns,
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
        ApiTableResponse<{
          _id: { name?: string };
          qty: number;
          grossTiyns: number;
          discountTiyns: number;
          serviceTiyns: number;
          netTiyns: number;
        }>
      >('/reports/by-products', { params: scopeParams(scope) })
      .then((r) =>
        toTable(r.data, (row) => ({
          label: row._id?.name || '—',
          count: row.qty,
          // Net of the allocated discount and service charge, so the column
          // adds up to the same revenue the dashboard shows.
          amountTiyns: row.netTiyns,
          extra: {
            grossTiyns: row.grossTiyns,
            discountTiyns: row.discountTiyns,
            serviceTiyns: row.serviceTiyns,
          },
        })),
      ),

  payments: (scope?: ReportScopeParams | string) =>
    api
      .get<
        ApiTableResponse<{
          _id: string;
          count: number;
          amountTiyns: number;
          prepaidTiyns: number;
        }>
      >('/reports/by-payment-methods', { params: scopeParams(scope) })
      .then((r) =>
        toTable(r.data, (row) => ({
          label: String(row._id || '—'),
          count: row.count,
          amountTiyns: row.amountTiyns,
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
  list: (params?: { limit?: number }) =>
    api.get<AuditLogEntry[]>('/audit', { params }).then((r) => r.data),
};
