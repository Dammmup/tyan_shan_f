import { useEffect, useState } from 'react';
import { Alert } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../stores/authStore';

type Warning = {
  code: string;
  lastOkAt?: string | null;
  freeGb?: number;
  was?: string;
  now?: string;
};

const POLL_MS = 20_000;
/** Waiters and cooks can do nothing about a backup; the people in charge can. */
const IN_CHARGE = ['OWNER', 'ADMIN', 'MANAGER', 'CASHIER'];

type Words = Record<'offline' | 'BACKUP_LOCAL' | 'BACKUP_CLOUD' | 'BACKUP_EXTRA' | 'DISK_LOW' | 'ADDRESS_CHANGED' | 'never', string>;

const WORDS: Record<string, Words> = {
  ru: {
    offline: 'Нет связи с компьютером кассы. Проверьте Wi-Fi и включён ли компьютер.',
    BACKUP_LOCAL: 'Копия базы не делается. Последняя: {lastOkAt}. Откройте «Тянь-Шань: управление» на компьютере кассы.',
    BACKUP_CLOUD: 'Копия базы не уходит в облако. Последняя: {lastOkAt}. Проверьте интернет на компьютере кассы.',
    BACKUP_EXTRA: 'Копия базы не записывается во вторую папку. Последняя: {lastOkAt}. Проверьте флешку или диск.',
    DISK_LOW: 'На компьютере кассы осталось {freeGb} ГБ. Освободите место, иначе касса остановится.',
    ADDRESS_CHANGED: 'Адрес кассы изменился: был {was}, стал {now}. Закрепите старый адрес в роутере или откройте новый на планшетах.',
    never: 'никогда',
  },
  kk: {
    offline: 'Касса компьютерімен байланыс жоқ. Wi-Fi мен компьютердің қосулы тұрғанын тексеріңіз.',
    BACKUP_LOCAL: 'Дерекқордың көшірмесі жасалмай жатыр. Соңғысы: {lastOkAt}. Касса компьютерінде «Тянь-Шань: управление» бағдарламасын ашыңыз.',
    BACKUP_CLOUD: 'Дерекқордың көшірмесі бұлтқа жіберілмей жатыр. Соңғысы: {lastOkAt}. Касса компьютеріндегі интернетті тексеріңіз.',
    BACKUP_EXTRA: 'Көшірме екінші қалтаға жазылмай жатыр. Соңғысы: {lastOkAt}. Флешканы немесе дискіні тексеріңіз.',
    DISK_LOW: 'Касса компьютерінде {freeGb} ГБ орын қалды. Орын босатыңыз, әйтпесе касса тоқтайды.',
    ADDRESS_CHANGED: 'Кассаның мекенжайы өзгерді: бұрын {was}, қазір {now}. Роутерде ескі мекенжайды бекітіңіз немесе планшеттерде жаңасын ашыңыз.',
    never: 'ешқашан',
  },
  en: {
    offline: 'No connection to the till computer. Check the Wi-Fi and that the computer is on.',
    BACKUP_LOCAL: 'The database is not being backed up. Last copy: {lastOkAt}. Open «Тянь-Шань: управление» on the till computer.',
    BACKUP_CLOUD: 'Backups are not reaching the cloud. Last copy: {lastOkAt}. Check the internet on the till computer.',
    BACKUP_EXTRA: 'Backups are not reaching the second folder. Last copy: {lastOkAt}. Check the USB drive or disk.',
    DISK_LOW: 'The till computer has {freeGb} GB left. Free up space, or the till will stop.',
    ADDRESS_CHANGED: 'The till address changed from {was} to {now}. Reserve the old one in the router or open the new one on the tablets.',
    never: 'never',
  },
};

async function readHealth(): Promise<{ warnings: Warning[] } | null> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 8_000);
  try {
    const res = await fetch('/healthz', { cache: 'no-store', signal: abort.signal });
    const body = (await res.json()) as { ok: boolean; warnings?: Warning[] };
    return body.ok ? { warnings: body.warnings ?? [] } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Says when the cafe's own computer needs attention: the connection is gone,
 * copies of the database stopped, its address changed. Only in the build for
 * that computer; in the cloud build it renders nothing.
 */
export function LocalServerNotice() {
  const { i18n } = useTranslation();
  const role = useAuthStore((s) => s.user?.role);
  const [misses, setMisses] = useState(0);
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const enabled = import.meta.env.VITE_LOCAL_SERVER === '1';

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const health = await readHealth();
      if (stopped) return;
      setMisses((n) => (health ? 0 : n + 1));
      if (health) setWarnings(health.warnings);
      // Ask sooner while the connection is gone, so the bar leaves in time.
      timer = setTimeout(() => void poll(), health ? POLL_MS : 5_000);
    };
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [enabled]);

  if (!enabled) return null;

  const words = WORDS[i18n.language] ?? WORDS.ru;
  const date = (iso?: string | null) =>
    iso ? new Date(iso).toLocaleString(i18n.language === 'en' ? 'en-GB' : 'ru-RU') : words.never;
  const text = (w: Warning) => {
    const values: Record<string, string> = {
      lastOkAt: date(w.lastOkAt),
      freeGb: String(w.freeGb ?? ''),
      was: w.was ?? '',
      now: w.now ?? '',
    };
    return words[w.code as keyof Words]?.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
  };

  const offline = misses >= 2;
  const shown = offline || !role || !IN_CHARGE.includes(role) ? [] : warnings.filter(text);

  return (
    <div role="status" aria-live="polite">
      {offline && <Alert banner type="error" title={words.offline} />}
      {shown.map((w) => (
        <Alert key={w.code} banner type="warning" title={text(w)} />
      ))}
    </div>
  );
}
