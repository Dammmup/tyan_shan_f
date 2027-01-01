import type { AuthUser } from '../types';
import { canOpenAdmin } from './access';

/** Floor pages live inside the back office for managers, on their own for staff. */
function inside(user: AuthUser | null | undefined, admin: string, staff: string): string {
  return canOpenAdmin(user) ? admin : staff;
}

export function waiterHome(user?: AuthUser | null): string {
  return inside(user, '/admin/floor', '/waiter');
}

export function orderPath(orderId: string, user?: AuthUser | null): string {
  return `${waiterHome(user)}/orders/${orderId}`;
}

export function cashierHome(user?: AuthUser | null): string {
  return inside(user, '/admin/pos', '/cashier');
}

export function kitchenHome(user?: AuthUser | null): string {
  return inside(user, '/admin/kitchen-view', '/kitchen');
}

export function isAdminEmbeddedFloor(pathname: string): boolean {
  return (
    pathname.startsWith('/admin/floor') ||
    pathname.startsWith('/admin/pos') ||
    pathname.startsWith('/admin/kitchen-view')
  );
}
