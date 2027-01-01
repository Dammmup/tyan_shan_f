import { useMutation, useQueryClient } from '@tanstack/react-query';
import { showDone, showError } from '../../utils/adminNotice';

const MENU_KEYS = ['categories', 'products', 'menu', 'modifier-groups', 'modifiers'];

/** Any change of the menu ends the same way: say so and read it all again. */
export function useMenuChange<T>(change: (value: T) => Promise<unknown>, onDone?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: () => {
      showDone();
      onDone?.();
    },
    onError: showError,
    onSettled: () =>
      Promise.all(MENU_KEYS.map((key) => queryClient.invalidateQueries({ queryKey: [key] }))),
  });
}
