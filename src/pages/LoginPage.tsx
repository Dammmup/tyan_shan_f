import { useState } from 'react';
import { Alert, Button, Card, Form, Input, Tabs, Typography } from 'antd';
import { LockOutlined, MailOutlined, NumberOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { LanguageSwitch } from '../components/ProfileControls';
import { useAuthStore } from '../stores/authStore';
import { apiMessage } from '../utils/apiError';

const { Title, Paragraph } = Typography;

/** The guard of this page moves the person on as soon as the session exists. */
export function LoginPage() {
  const { t } = useTranslation();
  const login = useAuthStore((s) => s.login);
  const loginPin = useAuthStore((s) => s.loginPin);
  const [pinForm] = Form.useForm<{ pin: string }>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const signIn = async (attempt: () => Promise<unknown>) => {
    setLoading(true);
    setError(null);
    try {
      await attempt();
    } catch (failure) {
      // Wrong code, locked for a while, or no connection: three different fixes.
      setError(apiMessage(failure, t('auth.loginFailed')));
      pinForm.resetFields();
    } finally {
      setLoading(false);
    }
  };
  const required = [{ required: true, message: t('auth.required') }];

  return (
    <main className="login-page">
      <Card className="login-card" styles={{ body: { padding: 28 } }}>
        <Title level={1} className="login-title">
          {t('app.name')}
        </Title>
        <Paragraph type="secondary" style={{ textAlign: 'center', marginBottom: 20 }}>
          {t('auth.loginTitle')}
        </Paragraph>

        {error && <Alert type="error" title={error} showIcon style={{ marginBottom: 16 }} />}

        <Tabs
          centered
          defaultActiveKey="pin"
          onChange={() => setError(null)}
          items={[
            {
              key: 'pin',
              label: t('auth.pinTab'),
              children: (
                <Form
                  form={pinForm}
                  layout="vertical"
                  size="large"
                  onFinish={({ pin }) => void signIn(() => loginPin(pin))}
                >
                  <Form.Item
                    name="pin"
                    label={t('auth.pin')}
                    rules={[{ pattern: /^\d{4,8}$/, required: true, message: t('auth.pinRule') }]}
                    validateTrigger="onSubmit"
                  >
                    <Input.Password
                      prefix={<NumberOutlined />}
                      inputMode="numeric"
                      maxLength={8}
                      autoComplete="off"
                      autoFocus
                    />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" block loading={loading}>
                    {t('auth.submit')}
                  </Button>
                </Form>
              ),
            },
            {
              key: 'password',
              label: t('auth.passwordTab'),
              children: (
                <Form<{ email: string; password: string }>
                  layout="vertical"
                  size="large"
                  onFinish={({ email, password }) =>
                    void signIn(() => login(email.trim(), password))
                  }
                >
                  <Form.Item name="email" label={t('auth.email')} rules={required}>
                    <Input prefix={<MailOutlined />} autoComplete="username" inputMode="email" />
                  </Form.Item>
                  <Form.Item name="password" label={t('auth.password')} rules={required}>
                    <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" block loading={loading}>
                    {t('auth.submit')}
                  </Button>
                </Form>
              ),
            },
          ]}
        />
        <div style={{ marginTop: 20 }}>
          <LanguageSwitch />
        </div>
      </Card>
    </main>
  );
}
