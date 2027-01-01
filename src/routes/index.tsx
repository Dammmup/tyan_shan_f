import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { Spin } from 'antd';
import { GuestOnly, ProtectedRoute } from '../components/ProtectedRoute';
import { LoginPage } from '../pages/LoginPage';
import { NoAccessPage } from '../pages/NoAccessPage';
import { WaiterHallPage } from '../pages/waiter/WaiterHallPage';
import { WaiterOrderPage } from '../pages/waiter/WaiterOrderPage';
import { KitchenPage } from '../pages/kitchen/KitchenPage';
import { CashierPage } from '../pages/cashier/CashierPage';
import { useAuthStore } from '../stores/authStore';
import { homeFor } from '../utils/access';
import { registerNavigate } from '../utils/navigation';

/**
 * Staff screens load eagerly — a waiter opening a table should never wait on a
 * chunk. Everything under /admin is split out: it pulls in a second UI kit and
 * a dozen pages that only the owner ever opens.
 */
const AdminShell = lazy(() => import('../layouts/AdminShell'));
const DashboardPage = lazy(() => import('../pages/admin/DashboardPage'));
const ReportsMenuPage = lazy(() => import('../pages/admin/ReportsMenuPage'));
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
  return <Navigate to={homeFor(user)} replace />;
}

function NavigationBridge() {
  const navigate = useNavigate();
  useEffect(() => registerNavigate(navigate), [navigate]);
  return null;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <NavigationBridge />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/no-access" element={<NoAccessPage />} />
          <Route
            path="/login"
            element={
              <GuestOnly>
                <LoginPage />
              </GuestOnly>
            }
          />

          {/* One guard for everything: it goes by the address being opened. */}
          <Route element={<ProtectedRoute />}>
            <Route path="/waiter" element={<WaiterHallPage />} />
            <Route path="/waiter/orders/:orderId" element={<WaiterOrderPage />} />
            <Route path="/kitchen" element={<KitchenPage />} />
            <Route path="/cashier" element={<CashierPage />} />
            <Route path="/admin" element={<AdminShell />}>
              <Route index element={<DashboardPage />} />
              <Route path="reports" element={<ReportsMenuPage />} />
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
              <Route path="print-jobs" element={<PrintJobsPage />} />
              <Route path="discounts" element={<DiscountsPage />} />
              <Route path="stock" element={<StockPage />} />
              <Route path="audit" element={<AuditPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
