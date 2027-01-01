import i18n from '../i18n';
import type { AuditLogEntry } from '../types';
import { formatMoney } from './money';

/** What the journal can be narrowed down to, with the codes behind each. */
export const AUDIT_TOPICS = {
  money: ['PAYMENT_CREATE', 'PAYMENT_REFUND', 'ORDER_PREPAID', 'ORDER_DISCOUNT', 'ORDER_DISCOUNT_REMOVE'],
  orders: [
    'ORDER_CREATE',
    'ORDER_SUBORDER',
    'ORDER_PRECHECK',
    'ORDER_TRANSFER',
    'ORDER_CANCEL',
    'ORDER_ITEM_CANCEL',
  ],
  cancels: ['ORDER_CANCEL', 'ORDER_ITEM_CANCEL', 'PAYMENT_REFUND', 'ORDER_DISCOUNT'],
  shifts: ['SHIFT_OPEN', 'SHIFT_CLOSE', 'SHIFT_CASH_OP'],
  access: [
    'AUTH_LOGIN',
    'AUTH_LOGIN_PIN',
    'AUTH_LOGIN_FAILED',
    'AUTH_LOGIN_LOCKED',
    'AUTH_PIN_LOCKED',
    'AUTH_LOGOUT',
    'AUTH_CHANGE_PASSWORD',
    'USER_CREATE',
    'USER_UPDATE',
    'USER_ARCHIVE',
    'USER_SET_PIN',
    'USER_RESET_PASSWORD',
    'ROLE_CREATE',
    'ROLE_UPDATE',
    'ROLE_DELETE',
  ],
  menu: [
    'PRODUCT_CREATE',
    'PRODUCT_UPDATE',
    'PRODUCT_STOPLIST',
    'PRICE_SET',
    'MODIFIER_CREATE',
    'MODIFIER_UPDATE',
    'DISCOUNT_CREATE',
    'DISCOUNT_UPDATE',
    'STOCK_ADJUST',
    'INGREDIENT_STOCK_ADJUST',
  ],
} as const;

export type AuditTopic = keyof typeof AUDIT_TOPICS;

const SHOWN_DETAILS = [
  'amountTiyns',
  'totalTiyns',
  'discountTiyns',
  'discrepancyTiyns',
  'quantity',
  'method',
  'role',
  'fromStatus',
  'reason',
  'note',
] as const;

/** The details worth reading in one line: how much, by what means and why. */
export function auditDetails({ meta }: AuditLogEntry): string {
  if (!meta) return '';
  const t = i18n.t.bind(i18n);
  return SHOWN_DETAILS.flatMap((key) => {
    const value = meta[key];
    if (value === undefined || value === null || value === '') return [];
    if (typeof value === 'number') {
      if (!key.endsWith('Tiyns')) return [`× ${value}`];
      if (key === 'discrepancyTiyns') {
        if (!value) return [];
        const label = t(value > 0 ? 'cashier.shortage' : 'cashier.surplus');
        return [`${label} ${formatMoney(Math.abs(value))}`];
      }
      return [formatMoney(value)];
    }
    if (typeof value !== 'string') return [];
    if (key === 'method') return [t(`payment.${value}`, { defaultValue: value })];
    if (key === 'role') return [t(`roles.${value}`, { defaultValue: value })];
    if (key === 'fromStatus') return [t(`itemStatus.${value}`, { defaultValue: value })];
    return [value];
  }).join(' · ');
}
