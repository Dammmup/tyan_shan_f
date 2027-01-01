import type { ReportScopeParams } from '../api/endpoints';
import { getDisplayTimezone } from './time';

export type ScopeMode = 'day' | 'range' | 'shift';

export interface ReportScopeState {
  mode: ScopeMode;
  day: string;
  from: string;
  to: string;
  shiftId?: string;
}

/** Today in the cafe's timezone, whatever the clock of this device says. */
export function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: getDisplayTimezone(),
  }).format(new Date());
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
