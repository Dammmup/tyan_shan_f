import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ru from './locales/ru.json';
import kk from './locales/kk.json';
import en from './locales/en.json';

const STORAGE_KEY = 'tyan-shan-lang';

export const LANGUAGES = [
  { value: 'ru', label: 'Русский' },
  { value: 'kk', label: 'Қазақша' },
  { value: 'en', label: 'English' },
] as const;

void i18n.use(initReactI18next).init({
  resources: {
    ru: { translation: ru },
    kk: { translation: kk },
    en: { translation: en },
  },
  lng: localStorage.getItem(STORAGE_KEY) || 'ru',
  fallbackLng: 'ru',
  interpolation: { escapeValue: false },
});

/** The tab's name, screen readers and the browser's own controls follow suit. */
function nameThePage(): void {
  document.documentElement.lang = i18n.language;
  document.title = i18n.t('app.name');
}
nameThePage();
i18n.on('languageChanged', nameThePage);

export function setAppLanguage(language: string): void {
  localStorage.setItem(STORAGE_KEY, language);
  void i18n.changeLanguage(language);
}

export default i18n;
