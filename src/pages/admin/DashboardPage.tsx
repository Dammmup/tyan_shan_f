import { Card, SimpleGrid, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { reportsApi, shiftsApi } from '../../api/endpoints';
import { AdminNavTile, AdminNavTileGrid } from '../../components/AdminNavTile';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import { NAV_GROUPS } from '../../hub/hubConfig';
import { useAuthStore } from '../../stores/authStore';
import { canOpenPath } from '../../utils/access';
import { formatMoney } from '../../utils/money';
import { hasPermission } from '../../utils/roles';

/** How today is going, in four numbers. */
function Today() {
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: ['dashboard', 'today'],
    queryFn: () => reportsApi.dashboard(undefined, 1),
    refetchInterval: 60_000,
  });
  const summary = data?.summary;
  const figures: Array<[string, string]> = [
    [t('admin.revenueToday'), formatMoney(summary?.netRevenueTiyns)],
    [t('report.orders'), String(summary?.ordersCount ?? 0)],
    [t('report.avgCheck'), formatMoney(summary?.averageCheckTiyns)],
    [t('report.openTotal'), `${data?.ordersOpen ?? 0} · ${formatMoney(data?.openTotalTiyns)}`],
  ];
  return (
    <SimpleGrid cols={{ base: 2, md: 4 }} spacing="sm">
      {figures.map(([label, value]) => (
        <Card key={label} padding="sm" radius="md" withBorder bg="#faf7f1">
          <Text size="sm" c="#55625b">
            {label}
          </Text>
          <Text fw={700} size="lg" c="#143d34">
            {value}
          </Text>
        </Card>
      ))}
    </SimpleGrid>
  );
}

export function DashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const shift = useQuery({ queryKey: ['shift', 'current'], queryFn: shiftsApi.current });
  const shiftOpen = shift.data?.status === 'OPEN';

  return (
    <AdminPageFrame title={t('admin.dashboard')}>
      {hasPermission(user, 'REPORT_VIEW') && <Today />}
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
        {NAV_GROUPS.map((group) => {
          const tiles = group.items.filter((i) => i.tile && canOpenPath(user, i.to));
          const shiftTile = group.key === 'shift' && canOpenPath(user, '/admin/pos');
          if (!tiles.length && !shiftTile) return null;
          return (
            <Stack key={group.key} gap={8}>
              <Text c="#3f3a34" fw={700}>
                {t(group.titleKey)}
              </Text>
              {shiftTile && shift.isSuccess && (
                <AdminNavTile
                  label={t(shiftOpen ? 'cashier.closeShift' : 'cashier.openShift')}
                  color={group.color}
                  onClick={() => navigate(`/admin/pos?action=${shiftOpen ? 'close' : 'open'}`)}
                />
              )}
              <AdminNavTileGrid>
                {tiles.map((tile) => (
                  <AdminNavTile
                    key={tile.to}
                    label={t(tile.labelKey)}
                    color={group.color}
                    onClick={() => navigate(tile.to)}
                  />
                ))}
              </AdminNavTileGrid>
            </Stack>
          );
        })}
      </SimpleGrid>
    </AdminPageFrame>
  );
}
// Default export so the router can code-split this screen.
export default DashboardPage;
