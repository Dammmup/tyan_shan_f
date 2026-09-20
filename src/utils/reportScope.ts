import type { ReportScopeParams } from '../api/endpoints';

export type ScopeMode = 'day' | 'range' | 'shift';

export interface ReportScopeState {
  mode: ScopeMode;
  day: string;
  from: string;
  to: string;
  shiftId?: string;
}

export function todayIso(): string {
  // Local date, not UTC: `toISOString` would roll back a day for UTC+5 mornings.
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function defaultScopeState(): ReportScopeState {
  const day = todayIso();
  return { mode: 'day', day, from: day, to: day };
}

/** Translate the picker state into the query the API expects. */
export function toScopeParams(state: ReportScopeState): ReportScopeParams {
  if (state.mode === 'shift') {
    return state.shiftId ? { shiftId: state.shiftId } : {};
  }
  if (state.mode === 'range') {
    return { dateFrom: state.from, dateTo: state.to };
  }
  return { date: state.day };
}
