/**
 * The map of the back office: the hub tiles and the side menu both read it, so
 * a page has one name and one place wherever it is mentioned.
 */
export type ReportId =
  | 'dashboard'
  | 'waiters'
  | 'products'
  | 'payments'
  | 'cancellations'
  | 'shifts'
  | 'paid-orders'
  | 'open-orders';

export interface NavItem {
  labelKey: string;
  to: string;
  /** Shown on the hub as well, not only in the side menu. */
  tile?: boolean;
}

export interface NavGroup {
  key: string;
  titleKey: string;
  /** White text stays readable on it (4.5:1 or better). */
  color: string;
  items: NavItem[];
}

export const REPORTS: Array<NavItem & { id: ReportId }> = (
  [
    ['dashboard', 'hub.revTotal'],
    ['shifts', 'admin.reportShifts'],
    ['payments', 'admin.reportPayments'],
    ['waiters', 'admin.reportWaiters'],
    ['products', 'admin.reportProducts'],
    ['cancellations', 'admin.reportCancellations'],
    ['paid-orders', 'hub.closedOrders'],
    ['open-orders', 'admin.openTables'],
  ] as Array<[ReportId, string]>
).map(([id, labelKey]) => ({ id, labelKey, to: `/admin/reports/view/${id}` }));

export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'order',
    titleKey: 'hub.groupOrder',
    color: '#47743a',
    items: [
      { labelKey: 'waiter.title', to: '/admin/floor', tile: true },
      { labelKey: 'cashier.title', to: '/admin/pos', tile: true },
      { labelKey: 'kitchen.title', to: '/admin/kitchen-view', tile: true },
      { labelKey: 'admin.openTables', to: '/admin/reports/view/open-orders', tile: true },
    ],
  },
  {
    key: 'shift',
    titleKey: 'hub.groupShift',
    color: '#7a6034',
    items: [
      { labelKey: 'hub.reports', to: '/admin/reports', tile: true },
      { labelKey: 'hub.closedChecks', to: '/admin/pos?tab=paid', tile: true },
      { labelKey: 'cashier.cashIn', to: '/admin/pos?action=cash-in', tile: true },
      { labelKey: 'cashier.cashOut', to: '/admin/pos?action=cash-out', tile: true },
    ],
  },
  {
    key: 'menu',
    titleKey: 'hub.groupOps',
    color: '#8b3a4a',
    items: [
      { labelKey: 'admin.menu', to: '/admin/menu', tile: true },
      { labelKey: 'hub.stopList', to: '/admin/menu?filter=STOPPED', tile: true },
      { labelKey: 'hub.expStock', to: '/admin/stock', tile: true },
      { labelKey: 'admin.discounts', to: '/admin/discounts', tile: true },
      { labelKey: 'admin.halls', to: '/admin/halls' },
      { labelKey: 'admin.printers', to: '/admin/printers' },
      { labelKey: 'admin.printJobs', to: '/admin/print-jobs' },
    ],
  },
  {
    key: 'staff',
    titleKey: 'hub.groupStaff',
    color: '#2f6398',
    items: [
      { labelKey: 'admin.employees', to: '/admin/employees', tile: true },
      { labelKey: 'admin.audit', to: '/admin/audit', tile: true },
      { labelKey: 'admin.roles', to: '/admin/roles' },
      { labelKey: 'admin.settings', to: '/admin/settings' },
    ],
  },
];
