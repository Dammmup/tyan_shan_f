import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router-dom';
import { shiftsApi } from '../../api/endpoints';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import { CancellationsReport } from '../../components/report/CancellationsReport';
import { FiguresReport } from '../../components/report/FiguresReport';
import { OrdersReport } from '../../components/report/OrdersReport';
import { ReportScopePicker } from '../../components/report/ReportScopePicker';
import { RevenueReport } from '../../components/report/RevenueReport';
import { ShiftsReport } from '../../components/report/ShiftsReport';
import { REPORTS, type ReportId } from '../../hub/hubConfig';
import { defaultScopeState, toScopeParams } from '../../utils/reportScope';

const SHIFTS_TO_PICK_FROM = 30;

export function ReportViewPage() {
  const { reportId } = useParams();
  const { t } = useTranslation();
  const report = REPORTS.find((r) => r.id === reportId);
  const [scope, setScope] = useState(defaultScopeState);
  const params = useMemo(() => toScopeParams(scope), [scope]);
  const shifts = useQuery({
    queryKey: ['shifts', 'list', SHIFTS_TO_PICK_FROM],
    queryFn: () => shiftsApi.list(SHIFTS_TO_PICK_FROM),
    enabled: scope.mode === 'shift',
  });
  if (!report) return <Navigate to="/admin/reports" replace />;

  // Open bills are open now, and shifts are picked from their own list.
  const scoped = report.id !== 'shifts' && report.id !== 'open-orders';
  const ready = scope.mode !== 'shift' || Boolean(scope.shiftId);

  const views: Record<ReportId, () => React.ReactNode> = {
    dashboard: () => <RevenueReport scope={params} />,
    waiters: () => <FiguresReport kind="waiters" scope={params} />,
    products: () => <FiguresReport kind="products" scope={params} />,
    payments: () => <FiguresReport kind="payments" scope={params} />,
    cancellations: () => <CancellationsReport scope={params} />,
    shifts: () => <ShiftsReport />,
    'paid-orders': () => <OrdersReport key={JSON.stringify(params)} open={false} scope={params} />,
    'open-orders': () => <OrdersReport open scope={{}} />,
  };

  return (
    <AdminPageFrame
      title={t(report.labelKey)}
      actions={
        scoped && (
          <div style={{ width: 'min(100%, 380px)' }}>
            <ReportScopePicker value={scope} onChange={setScope} shifts={shifts.data} />
          </div>
        )
      }
    >
      {scoped && !ready ? (
        <Text c="#55625b">{t('report.pickShift')}</Text>
      ) : (
        views[report.id]()
      )}
    </AdminPageFrame>
  );
}
// Default export so the router can code-split this screen.
export default ReportViewPage;
