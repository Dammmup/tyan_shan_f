import { useMutation } from '@tanstack/react-query';
import { Alert, Form, Input, Modal, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { authApi } from '../api/endpoints';
import { useAuthStore } from '../stores/authStore';
import { apiMessage } from '../utils/apiError';

const MIN_LENGTH = 8;

type Fields = { current: string; next: string; repeat: string };

export function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const setSession = useAuthStore((s) => s.setSession);
  const [form] = Form.useForm<Fields>();

  const change = useMutation({
    mutationFn: ({ current, next }: Fields) => authApi.changePassword(current, next),
    onSuccess: (session) => {
      setSession(session);
      message.success(t('auth.passwordChanged'));
      onClose();
    },
  });

  return (
    <Modal
      open={open}
      title={t('auth.changePassword')}
      okText={t('app.save')}
      onCancel={onClose}
      onOk={() => form.submit()}
      confirmLoading={change.isPending}
      afterClose={() => {
        form.resetFields();
        change.reset();
      }}
    >
      <Form form={form} layout="vertical" size="large" onFinish={(v) => change.mutate(v)}>
        {change.isError && (
          <Alert
            type="error"
            showIcon
            title={apiMessage(change.error)}
            style={{ marginBottom: 12 }}
          />
        )}
        <Form.Item
          name="current"
          label={t('auth.currentPassword')}
          rules={[{ required: true, message: t('auth.required') }]}
        >
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Form.Item
          name="next"
          label={t('auth.newPassword')}
          rules={[{ required: true, min: MIN_LENGTH, message: t('auth.passwordShort') }]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          name="repeat"
          label={t('auth.repeatPassword')}
          dependencies={['next']}
          rules={[
            ({ getFieldValue }) => ({
              validator: (_, value) =>
                value === getFieldValue('next')
                  ? Promise.resolve()
                  : Promise.reject(new Error(t('auth.passwordsDiffer'))),
            }),
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
