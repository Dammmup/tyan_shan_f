import { Divider, Drawer, NavLink, ScrollArea, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { NAV_GROUPS } from '../hub/hubConfig';
import { useAuthStore } from '../stores/authStore';
import { canOpenPath } from '../utils/access';
import { ProfileControls } from './ProfileControls';

/** Every page of the back office this person may open, one tap away. */
export function AdminNavDrawer({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const user = useAuthStore((s) => s.user);

  const go = (to: string) => {
    navigate(to);
    onClose();
  };

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      title={user?.name}
      size="min(340px, 88vw)"
      padding="sm"
      scrollAreaComponent={ScrollArea.Autosize}
      zIndex={500}
    >
      <NavLink
        label={t('admin.dashboard')}
        active={pathname === '/admin'}
        color="teal"
        variant="light"
        onClick={() => go('/admin')}
        className="nav-link"
      />
      {NAV_GROUPS.map((group) => {
        const items = group.items.filter((item) => canOpenPath(user, item.to));
        if (!items.length) return null;
        return (
          <section key={group.key} style={{ marginTop: 12 }}>
            <Text size="sm" c="#55625b" fw={700} mb={4}>
              {t(group.titleKey)}
            </Text>
            {items.map((item) => (
              <NavLink
                key={item.to}
                label={t(item.labelKey)}
                active={pathname + search === item.to}
                color="teal"
                variant="light"
                onClick={() => go(item.to)}
                className="nav-link"
              />
            ))}
          </section>
        );
      })}
      <Divider my="md" />
      <ProfileControls />
    </Drawer>
  );
}
