import { useState } from 'react';
import { Button, Flex, Segmented, Switch, Typography } from 'antd';
import { KeyOutlined, LogoutOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, setAppLanguage } from '../i18n';
import { useSound } from '../live/sound';
import { useAuthStore } from '../stores/authStore';
import { ChangePasswordModal } from './ChangePasswordModal';

const { Text } = Typography;

export function LanguageSwitch() {
  const { i18n, t } = useTranslation();
  return (
    <Segmented
      block
      size="large"
      aria-label={t('app.language')}
      value={i18n.language}
      options={LANGUAGES.map((l) => ({ ...l }))}
      onChange={setAppLanguage}
    />
  );
}

/** What belongs to the person rather than to the page; the same for everyone. */
export function ProfileControls() {
  const { t } = useTranslation();
  const logout = useAuthStore((s) => s.logout);
  const { on, toggle } = useSound();
  const [passwordOpen, setPasswordOpen] = useState(false);

  return (
    <Flex vertical gap={12}>
      <LanguageSwitch />
      <Flex justify="space-between" align="center" style={{ minHeight: 40 }}>
        <Text>{t('app.sound')}</Text>
        <Switch checked={on} onChange={toggle} aria-label={t('app.sound')} />
      </Flex>
      <Button size="large" block icon={<KeyOutlined />} onClick={() => setPasswordOpen(true)}>
        {t('auth.changePassword')}
      </Button>
      <Button size="large" block danger icon={<LogoutOutlined />} onClick={() => void logout()}>
        {t('app.logout')}
      </Button>
      <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </Flex>
  );
}
