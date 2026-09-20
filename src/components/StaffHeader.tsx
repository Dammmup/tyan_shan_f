import { useState, type ReactNode } from 'react';
import { Button, Drawer, Flex, Typography } from 'antd';
import { LogoutOutlined, MenuOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { disconnectSocket } from '../websocket/socket';
import { isAdminRole } from '../utils/roles';
import { cashierHome, kitchenHome, waiterHome } from '../utils/paths';

const { Text, Title } = Typography;

interface Props {
  title: string;
  /** Primary actions — always on the bar, whatever the screen size. */
  extra?: ReactNode;
  /** Secondary actions — inline from tablet up, in the drawer on a handheld. */
  menuExtra?: ReactNode;
}

/**
 * Sticky header for the staff screens.
 *
 * An owner sees workspace switches plus whatever the page adds, which on a
 * phone wrapped into three rows and ate a third of the screen. Everything but
 * the page's own actions now collapses into a drawer below 768px, so the bar
 * stays one row on a handheld and unchanged on a till or tablet.
 */
export function StaffHeader({ title, extra, menuExtra }: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const showFloorSwitch = isAdminRole(user?.role);
  const [menuOpen, setMenuOpen] = useState(false);

  const onLogout = async () => {
    disconnectSocket();
    await logout();
    navigate('/login', { replace: true });
  };

  const destinations = showFloorSwitch
    ? [
        { label: t('waiter.title'), to: waiterHome(user?.role) },
        { label: t('cashier.title'), to: cashierHome(user?.role) },
        { label: t('kitchen.title'), to: kitchenHome(user?.role) },
        { label: t('admin.dashboard'), to: '/admin' },
      ]
    : [];

  const go = (to: string) => {
    setMenuOpen(false);
    navigate(to);
  };

  return (
    <>
      <Flex
        align="center"
        justify="space-between"
        wrap="wrap"
        gap={12}
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 110,
          padding: '12px 16px',
          paddingTop: 'calc(12px + env(safe-area-inset-top, 0px))',
          background: 'linear-gradient(120deg, #143d34 0%, #1f6f5b 55%, #2a5548 100%)',
          color: '#f7f3ea',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          maxWidth: '100vw',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <Title
            level={4}
            style={{
              color: '#f7f3ea',
              margin: 0,
              fontFamily: 'Fraunces, serif',
              fontSize: 'clamp(1.05rem, 4.5vw, 1.35rem)',
            }}
          >
            {title}
          </Title>
          <Text style={{ color: 'rgba(247,243,234,0.75)' }}>
            {user?.name} · {t(`roles.${user?.role}`, { defaultValue: user?.role })}
          </Text>
        </div>

        <Flex gap={8} align="center" wrap="wrap">
          {/* Primary page actions stay on the bar whatever the width. */}
          {extra}

          {menuExtra && (
            <div className="staff-header-wide">
              <Flex gap={8} wrap="wrap">
                {menuExtra}
              </Flex>
            </div>
          )}

          {destinations.length > 0 && (
            <div className="staff-header-wide">
              <Flex gap={8} wrap="wrap">
                {destinations.map((d) => (
                  <Button key={d.to} size="large" onClick={() => go(d.to)}>
                    {d.label}
                  </Button>
                ))}
              </Flex>
            </div>
          )}

          <div className="staff-header-wide">
            <Button icon={<LogoutOutlined />} onClick={() => void onLogout()} size="large">
              {t('app.logout')}
            </Button>
          </div>

          <div className="staff-header-narrow">
            <Button
              icon={<MenuOutlined />}
              size="large"
              aria-label={t('app.menu')}
              onClick={() => setMenuOpen(true)}
            />
          </div>
        </Flex>
      </Flex>

      <Drawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        placement="right"
        size="min(280px, 85vw)"
        title={user?.name}
      >
        <Flex vertical gap={10}>
          {menuExtra ? (
            <Flex vertical gap={10} className="staff-drawer-actions">
              {menuExtra}
            </Flex>
          ) : null}
          {destinations.map((d) => (
            <Button key={d.to} size="large" block onClick={() => go(d.to)}>
              {d.label}
            </Button>
          ))}
          <Button
            icon={<LogoutOutlined />}
            size="large"
            block
            danger
            onClick={() => void onLogout()}
          >
            {t('app.logout')}
          </Button>
        </Flex>
      </Drawer>
    </>
  );
}
