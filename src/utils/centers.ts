import i18n from '../i18n';
import type { ProductionCenter } from '../types';

/** Where a dish can be cooked. OTHER is for the pre-check printer. */
export const ALL_CENTERS = [
  'COLD',
  'KITCHEN',
  'GRILL',
  'DESSERT',
  'BAR',
  'OTHER',
] as const satisfies readonly ProductionCenter[];

export const KITCHEN_CENTERS = [
  'COLD',
  'KITCHEN',
  'GRILL',
  'DESSERT',
] as const satisfies readonly ProductionCenter[];

/** The workshop's name in the language of the screen. */
export function centerLabel(center?: string | null): string {
  if (!center) return '—';
  return i18n.t(`center.${center}`, { defaultValue: center });
}

export function centerOptions(): Array<{ value: ProductionCenter; label: string }> {
  return ALL_CENTERS.map((value) => ({ value, label: centerLabel(value) }));
}
