import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Spin } from 'antd';
import { GuestOnly, ProtectedRoute } from '../components/ProtectedRoute';
import { LoginPage } from '../pages/LoginPage';
import { WaiterHallPage } from '../pages/waiter/WaiterHallPage';
import { WaiterOrderPage } from '../pages/waiter/WaiterOrderPage';
import { KitchenPage } from '../pages/kitchen/KitchenPage';
import { CashierPage } from '../pages/cashier/CashierPage';
import { useAuthStore } from '../stores/authStore';
import { getHomePath } from '../utils/roles';

/**
 * Staff screens load eagerly — a waiter opening a table should never wait on a
 * chunk. Everything under /admin is split out: it pulls in a second UI kit and
 * a dozen pages that only the owner ever opens.
 */
const AdminShell = lazy(() => import('../layouts/AdminShell'));
const DashboardPage = lazy(() => import('../pages/admin/DashboardPage'));
const HubMenuPage = lazy(() => import('../pages/admin/HubMenuPage'));
const ReportViewPage = lazy(() => import('../pages/admin/ReportViewPage'));
const MenuPage = lazy(() => import('../pages/admin/MenuPage'));
const HallsPage = lazy(() => import('../pages/admin/HallsPage'));
const EmployeesPage = lazy(() => import('../pages/admin/EmployeesPage'));
const RolesPage = lazy(() => import('../pages/admin/RolesPage'));
const PrintersPage = lazy(() => import('../pages/admin/PrintersPage'));
const PrintJobsPage = lazy(() => import('../pages/admin/PrintJobsPage'));
const DiscountsPage = lazy(() => import('../pages/admin/DiscountsPage'));
const AuditPage = lazy(() => import('../pages/admin/AuditPage'));
const StockPage = lazy(() => import('../pages/admin/StockPage'));
const SettingsPage = lazy(() => import('../pages/admin/SettingsPage'));

function Loading() {
  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '40vh' }}>
      <Spin size="large" />
    </div>
  );
}

function HomeRedirect() {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getHomePath(user.role)} replace />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route
            path="/login"
            element={
              <GuestOnly>
                <LoginPage />
              </GuestOnly>
            }
          />

          <Route
            path="/waiter"
            element={
              <ProtectedRoute roles={['WAITER', 'SENIOR_WAITER', 'OWNER', 'ADMIN', 'MANAGER']}>
                <WaiterHallPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/waiter/orders/:orderId"
            element={
              <ProtectedRoute roles={['WAITER', 'SENIOR_WAITER', 'OWNER', 'ADMIN', 'MANAGER']}>
                <WaiterOrderPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/kitchen"
            element={
              <ProtectedRoute roles={['KITCHEN', 'BAR', 'OWNER', 'ADMIN', 'MANAGER']}>
                <KitchenPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/cashier"
            element={
              <ProtectedRoute roles={['CASHIER', 'OWNER', 'ADMIN', 'MANAGER']}>
                <CashierPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['OWNER', 'ADMIN', 'MANAGER']}>
                <AdminShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="hub/:menuId" element={<HubMenuPage />} />
            <Route path="reports/view/:reportId" element={<ReportViewPage />} />
            <Route path="floor" element={<WaiterHallPage />} />
            <Route path="floor/orders/:orderId" element={<WaiterOrderPage />} />
            <Route path="pos" element={<CashierPage />} />
            <Route path="kitchen-view" element={<KitchenPage />} />
            <Route path="menu" element={<MenuPage />} />
            <Route path="halls" element={<HallsPage />} />
            <Route path="employees" element={<EmployeesPage />} />
            <Route path="roles" element={<RolesPage />} />
            <Route path="printers" element={<PrintersPage />} />
            <Route path="discounts" element={<DiscountsPage />} />
            <Route path="stock" element={<StockPage />} />
            {/* Single report screen; /admin/reports keeps working as an entry point. */}
            <Route path="reports" element={<Navigate to="/admin/hub/view-reports" replace />} />
            <Route path="print-jobs" element={<PrintJobsPage />} />
            <Route path="audit" element={<AuditPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
