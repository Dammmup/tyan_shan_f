import { Button, Result } from 'antd';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { homeFor } from '../utils/access';

/** A role with no page of its own, usually one the owner has just made up. */
export function NoAccessPage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const home = homeFor(user);

  if (home !== '/no-access') return <Navigate to={home} replace />;
  return (
    <Result
      status="403"
      title={t('auth.noAccess')}
      subTitle={t('auth.noAccessHint')}
      extra={
        <Button type="primary" size="large" onClick={() => void logout()}>
          {t('app.logout')}
        </Button>
      }
    />
  );
}
