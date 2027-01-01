import type { AppRole, AuthUser, HousePolicy, OrderItem } from '../types';

export function getHomePath(role: AppRole | undefined | null): string {
  switch (role) {
    case 'WAITER':
    case 'SENIOR_WAITER':
      return '/waiter';
    case 'KITCHEN':
    case 'BAR':
      return '/kitchen';
    case 'CASHIER':
      return '/cashier';
    case 'OWNER':
    case 'ADMIN':
    case 'MANAGER':
      return '/admin';
    default:
      return '/no-access';
  }
}

/** Works from the back office: owner, administrator or manager. */
export function isAdminRole(role: AppRole | undefined | null): boolean {
  return role === 'OWNER' || role === 'ADMIN' || role === 'MANAGER';
}

/** Seniority, as the server counts it. */
const ROLE_RANK: Record<string, number> = {
  OWNER: 100,
  ADMIN: 90,
  MANAGER: 60,
  SENIOR_WAITER: 40,
  CASHIER: 30,
  WAITER: 20,
  KITCHEN: 10,
  BAR: 10,
};

function rankOf(role: AppRole | undefined | null): number {
  return role ? (ROLE_RANK[role] ?? 20) : 0;
}

/** Senior waiter and above: may cancel what the kitchen has already taken. */
export function isElevatedFloor(role: AppRole | undefined | null): boolean {
  return rankOf(role) >= ROLE_RANK.SENIOR_WAITER;
}

/** Owner and administrator hold every permission; everyone else, the listed ones. */
export function hasPermission(
  user: AuthUser | null | undefined,
  permission: string,
): boolean {
  if (!user) return false;
  if (user.role === 'OWNER' || user.role === 'ADMIN') return true;
  return (user.permissions || []).includes(permission);
}

/** The server's defaults, for the moment before the cafe's rules arrive. */
export const DEFAULT_POLICY: HousePolicy = {
  billEditMinRole: 'MANAGER',
  discountLimits: { SENIOR_WAITER: 10, CASHIER: 10, MANAGER: 30 },
  roundToTenge: true,
};

/** Largest discount, in percent of the bill, this person may give. */
export function discountLimit(
  user: AuthUser | null | undefined,
  policy: HousePolicy = DEFAULT_POLICY,
): number {
  if (!hasPermission(user, 'ORDER_DISCOUNT')) return 0;
  const role = user?.role ?? '';
  if (role === 'OWNER' || role === 'ADMIN') return 100;
  const limits = policy.discountLimits as Record<string, number>;
  return limits[role] ?? Math.min(limits.SENIOR_WAITER, limits.CASHIER);
}

/** May this person make a bill smaller after the guest has seen it printed? */
export function canReduceBill(
  user: AuthUser | null | undefined,
  order: { precheckPrintedAt?: string | null } | null | undefined,
  policy: HousePolicy = DEFAULT_POLICY,
): boolean {
  if (!user || !order) return false;
  if (!order.precheckPrintedAt) return true;
  return rankOf(user.role) >= rankOf(policy.billEditMinRole);
}

/** A waiter may take back only what has not gone to the kitchen yet. */
export function canCancelOrderItem(
  user: AuthUser | null | undefined,
  item: Pick<OrderItem, 'status'>,
): boolean {
  if (!hasPermission(user, 'ORDER_CANCEL')) return false;
  if (item.status === 'SERVED' || item.status === 'CANCELLED') return false;
  return item.status === 'NEW' || isElevatedFloor(user?.role);
}

export function canCancelWholeOrder(
  user: AuthUser | null | undefined,
  items: Array<Pick<OrderItem, 'status'>>,
): boolean {
  if (!hasPermission(user, 'ORDER_CANCEL')) return false;
  if (items.some((i) => i.status === 'SERVED')) return false;
  if (isElevatedFloor(user?.role)) return true;
  return items.every((i) => i.status === 'NEW' || i.status === 'CANCELLED');
}

/** White text stays readable on each of these (4.5:1 or better). */
export const TABLE_STATUS_COLORS: Record<string, string> = {
  FREE: '#2f6f5e',
  OCCUPIED: '#b04a17',
  RESERVED: '#85611f',
  DISABLED: '#6e675e',
  /** Not a status of its own: the guests have been given their bill. */
  BILL: '#2b5f9e',
};
