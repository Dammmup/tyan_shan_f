import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { canOpenPath, homeFor } from '../utils/access';

/** Lets in whoever the page's permission allows; the rest go to their own page. */
export function ProtectedRoute() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const { pathname } = useLocation();

  if (!user || !accessToken) return <Navigate to="/login" replace />;
  if (!canOpenPath(user, pathname)) return <Navigate to={homeFor(user)} replace />;
  return <Outlet />;
}

export function GuestOnly({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  if (user) return <Navigate to={homeFor(user)} replace />;
  return children;
}
