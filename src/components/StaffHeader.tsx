import { useState, type ReactNode } from 'react';
import { Button, Divider, Drawer, Flex, Typography } from 'antd';
import { MenuOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { canOpenPath } from '../utils/access';
import { cashierHome, kitchenHome, waiterHome } from '../utils/paths';
import { PrinterNotice } from './PrinterNotice';
import { ProfileControls } from './ProfileControls';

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
 * The bar holds the page's own actions; everything about the person — language,
 * sound, password, signing out, other workplaces — waits in the drawer, so the
 * bar stays one row on a handheld.
 */
export function StaffHeader({ title, extra, menuExtra }: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = useAuthStore((s) => s.user);
  const [menuOpen, setMenuOpen] = useState(false);

  const destinations = [
    { label: t('waiter.title'), to: waiterHome(user) },
    { label: t('cashier.title'), to: cashierHome(user) },
    { label: t('kitchen.title'), to: kitchenHome(user) },
    { label: t('admin.dashboard'), to: '/admin' },
  ].filter((d) => !pathname.startsWith(d.to) && canOpenPath(user, d.to));

  return (
    <>
      <div style={{ position: 'sticky', top: 0, zIndex: 110 }}>
        <Flex
          component="header"
          align="center"
          justify="space-between"
          gap={12}
          className="staff-header"
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <Title level={4} ellipsis className="staff-header-title">
              {title}
            </Title>
            <Text ellipsis className="staff-header-person">
              {user?.name} · {t(`roles.${user?.role}`, { defaultValue: user?.role })}
            </Text>
          </div>

          <Flex gap={8} align="center" justify="flex-end" wrap="wrap">
            {extra}
            {menuExtra && (
              <Flex gap={8} wrap="wrap" className="staff-header-wide">
                {menuExtra}
              </Flex>
            )}
            <Button
              icon={<MenuOutlined />}
              size="large"
              aria-label={t('app.menu')}
              onClick={() => setMenuOpen(true)}
            />
          </Flex>
        </Flex>
        <PrinterNotice />
      </div>

      <Drawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        placement="right"
        size="min(320px, 88vw)"
        title={user?.name}
      >
        {menuExtra && (
          <Flex
            vertical
            gap={10}
            className="staff-drawer-actions staff-header-narrow"
            onClick={() => setMenuOpen(false)}
          >
            {menuExtra}
            <Divider style={{ margin: '4px 0' }} />
          </Flex>
        )}
        {destinations.length > 0 && (
          <>
            <Flex vertical gap={10}>
              {destinations.map((d) => (
                <Button
                  key={d.to}
                  size="large"
                  block
                  onClick={() => {
                    setMenuOpen(false);
                    navigate(d.to);
                  }}
                >
                  {d.label}
                </Button>
              ))}
            </Flex>
            <Divider />
          </>
        )}
        <ProfileControls />
      </Drawer>
    </>
  );
}
