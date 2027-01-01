import { Text } from '@mantine/core';
import { modals } from '@mantine/modals';
import { notifications } from '@mantine/notifications';
import i18n from '../i18n';
import { apiMessage } from './apiError';

/** Toasts and questions of the back office, worded the same on every page. */
export function showDone(message = i18n.t('app.success')): void {
  notifications.show({ color: 'teal', message });
}

export function showError(error: unknown): void {
  notifications.show({ color: 'red', autoClose: 8000, message: apiMessage(error) });
}

export function confirmDelete(question: string, name: string, onConfirm: () => void): void {
  modals.openConfirmModal({
    title: question,
    children: <Text size="sm">{name}</Text>,
    labels: { confirm: i18n.t('app.delete'), cancel: i18n.t('app.cancel') },
    confirmProps: { color: 'red' },
    onConfirm,
  });
}
