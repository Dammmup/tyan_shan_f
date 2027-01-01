import type { NavigateFunction } from 'react-router-dom';

let navigateTo: NavigateFunction | null = null;

/** Lets code that lives above the router, like live notices, change the page. */
export function registerNavigate(navigate: NavigateFunction): void {
  navigateTo = navigate;
}

export function goTo(path: string): void {
  void navigateTo?.(path);
}
