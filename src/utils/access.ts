import type { AuthUser } from '../types';
import { getHomePath, hasPermission, isAdminRole } from './roles';

/**
 * What each page needs, the longest prefix first. The router, the menus and
 * the hub all ask here, so nobody is shown a button that leads to a refusal.
 */
const PAGE_PERMISSIONS: Array<[string, string]> = [
  ['/admin/reports', 'REPORT_VIEW'],
  ['/admin/floor', 'ORDER_CREATE'],
  ['/admin/pos', 'SHIFT_OPEN'],
  ['/admin/kitchen-view', 'KITCHEN_VIEW'],
  ['/admin/menu', 'MENU_MANAGE'],
  ['/admin/stock', 'MENU_MANAGE'],
  ['/admin/halls', 'HALL_MANAGE'],
  ['/admin/employees', 'USER_MANAGE'],
  ['/admin/roles', 'ROLE_MANAGE'],
  ['/admin/printers', 'PRINTER_MANAGE'],
  ['/admin/print-jobs', 'PRINT_JOB_MANAGE'],
  ['/admin/discounts', 'DISCOUNT_MANAGE'],
  ['/admin/audit', 'AUDIT_VIEW'],
  ['/admin/settings', 'RESTAURANT_MANAGE'],
  ['/waiter', 'ORDER_CREATE'],
  ['/kitchen', 'KITCHEN_VIEW'],
  ['/cashier', 'SHIFT_OPEN'],
];

/** Roles with a workplace of their own; the back office is not it. */
const FLOOR_ROLES = ['CASHIER', 'WAITER', 'SENIOR_WAITER', 'KITCHEN', 'BAR'];

/**
 * The back office is for the people in charge, and for roles the owner made up
 * with at least one of its permissions, such as an accountant.
 */
export function canOpenAdmin(user: AuthUser | null | undefined): boolean {
  if (!user) return false;
  if (isAdminRole(user.role)) return true;
  if (FLOOR_ROLES.includes(user.role)) return false;
  return PAGE_PERMISSIONS.some(
    ([path, permission]) =>
      path.startsWith('/admin') &&
      !/floor|pos|kitchen-view/.test(path) &&
      hasPermission(user, permission),
  );
}

export function canOpenPath(user: AuthUser | null | undefined, path: string): boolean {
  if (!user) return false;
  if (path.startsWith('/admin') && !canOpenAdmin(user)) return false;
  const needed = PAGE_PERMISSIONS.find(([prefix]) => path.startsWith(prefix));
  return !needed || hasPermission(user, needed[1]);
}

/** The first page a person sees after signing in. */
export function homeFor(user: AuthUser | null | undefined): string {
  if (!user) return '/login';
  const own = getHomePath(user.role);
  if (canOpenPath(user, own) && own !== '/no-access') return own;
  const first = ['/waiter', '/cashier', '/kitchen', '/admin'].find((p) => canOpenPath(user, p));
  return first ?? '/no-access';
}
