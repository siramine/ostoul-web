import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import fr from './locales/fr.json';

const stored = (() => {
  try {
    return localStorage.getItem('ostoul_locale') || 'en';
  } catch {
    return 'en';
  }
})();

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    fr: { translation: fr },
  },
  lng: stored === 'fr' ? 'fr' : 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export async function setAppLocale(locale: 'en' | 'fr') {
  try {
    localStorage.setItem('ostoul_locale', locale);
  } catch {
    /* ignore */
  }
  document.documentElement.lang = locale;
  await i18n.changeLanguage(locale);
}

document.documentElement.lang = i18n.language;

export default i18n;
