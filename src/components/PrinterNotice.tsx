import { useQuery } from '@tanstack/react-query';
import { Alert, Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { printersApi } from '../api/endpoints';
import { useAuthStore } from '../stores/authStore';
import { canOpenPath } from '../utils/access';
import { goTo } from '../utils/navigation';

const JOBS_PAGE = '/admin/print-jobs';

/**
 * Slips that never came out used to be noticed by a guest who waited an hour.
 * Shown only while something really is stuck.
 */
export function PrinterNotice() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const { data } = useQuery({
    queryKey: ['printer', 'status'],
    queryFn: printersApi.status,
    refetchInterval: 60_000,
  });
  const stuck = (data?.pending ?? 0) + (data?.failed ?? 0);
  if (!data || !stuck || (data.online && !data.failed)) return null;

  return (
    <Alert
      type="warning"
      showIcon
      banner
      closable
      title={
        data.online
          ? t('printer.failed', { count: data.failed })
          : t('printer.offline', { count: stuck })
      }
      action={
        canOpenPath(user, JOBS_PAGE) ? (
          <Button size="middle" onClick={() => goTo(JOBS_PAGE)}>
            {t('app.details')}
          </Button>
        ) : undefined
      }
    />
  );
}
