import { Alert, Button, Code, Modal, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { copyText } from '../utils/clipboard';

export interface Secret {
  /** What it is: a PIN, a password, a printer key. */
  title: string;
  value: string;
  hint?: string;
}

/** Shows something once: the server keeps only its fingerprint. */
export function SecretModal({ secret, onClose }: { secret: Secret | null; onClose: () => void }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const close = () => {
    setCopied(false);
    onClose();
  };
  return (
    <Modal opened={Boolean(secret)} onClose={close} title={secret?.title} zIndex={600}>
      <Stack>
        <Code block fz={secret && secret.value.length > 20 ? 'md' : 28} ta="center">
          {secret?.value}
        </Code>
        <Alert color="orange">{t('secret.onlyOnce')}</Alert>
        {secret?.hint && <Text size="sm">{secret.hint}</Text>}
        <Button
          variant="light"
          onClick={() => secret && void copyText(secret.value).then(setCopied)}
        >
          {t(copied ? 'secret.copied' : 'secret.copy')}
        </Button>
        <Button onClick={close}>{t('app.close')}</Button>
      </Stack>
    </Modal>
  );
}
