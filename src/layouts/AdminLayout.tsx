import { useState } from 'react';
import { ActionIcon, AppShell, Group, Text } from '@mantine/core';
import { IconArrowLeft, IconMenu2, IconSettings } from '@tabler/icons-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AdminNavDrawer } from '../components/AdminNavDrawer';
import { PrinterNotice } from '../components/PrinterNotice';
import { useNow } from '../hooks/useNow';
import { useAuthStore } from '../stores/authStore';
import { canOpenPath } from '../utils/access';
import { formatLongDate } from '../utils/time';

const SETTINGS = '/admin/settings';

export function AdminLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = useAuthStore((s) => s.user);
  const now = useNow();
  const [navOpen, setNavOpen] = useState(false);
  const isHub = pathname === '/admin' || pathname === '/admin/';

  const iconButton = { variant: 'subtle', color: 'gray', c: '#f4efe6', size: 44 } as const;

  return (
    <AppShell
      header={{ height: 52 }}
      padding={0}
      styles={{
        main: { background: 'linear-gradient(180deg, #f3eee4 0%, #ebe4d8 100%)' },
        header: { background: '#143d34', borderBottom: 'none', zIndex: 200 },
      }}
    >
      <AppShell.Header>
        <Group h="100%" px="xs" justify="space-between" wrap="nowrap">
          <Group gap={4} wrap="nowrap" style={{ minWidth: 0 }}>
            <ActionIcon {...iconButton} aria-label={t('app.menu')} onClick={() => setNavOpen(true)}>
              <IconMenu2 size={22} />
            </ActionIcon>
            {!isHub && (
              <ActionIcon
                {...iconButton}
                aria-label={t('hub.toHome')}
                onClick={() => navigate('/admin')}
              >
                <IconArrowLeft size={22} />
              </ActionIcon>
            )}
            <Text c="#f4efe6" fw={700} truncate>
              {t('app.name')}
            </Text>
          </Group>
          <Text c="#e4ddd0" size="sm" visibleFrom="md">
            {formatLongDate(new Date(now))}
          </Text>
          <Group gap={4} wrap="nowrap" style={{ flexShrink: 0 }}>
            <Text c="#e4ddd0" size="sm" lineClamp={1} maw={160} visibleFrom="xs">
              {user?.name}
            </Text>
            {canOpenPath(user, SETTINGS) && (
              <ActionIcon
                {...iconButton}
                aria-label={t('admin.settings')}
                onClick={() => navigate(SETTINGS)}
              >
                <IconSettings size={20} />
              </ActionIcon>
            )}
          </Group>
        </Group>
      </AppShell.Header>

      <AdminNavDrawer opened={navOpen} onClose={() => setNavOpen(false)} />

      <AppShell.Main>
        <PrinterNotice />
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
