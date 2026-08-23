import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './locales/ar.json';
import en from './locales/en.json';
import fr from './locales/fr.json';

export type AppLocale = 'en' | 'fr' | 'ar';

export function isAppLocale(value: string): value is AppLocale {
  return value === 'en' || value === 'fr' || value === 'ar';
}

export function getStoredLocale(): AppLocale {
  try {
    const stored = localStorage.getItem('ostoul_locale') || 'en';
    return isAppLocale(stored) ? stored : 'en';
  } catch {
    return 'en';
  }
}

/** True when the user (or a prior visit) explicitly set ostoul_locale. */
export function hasStoredLocale(): boolean {
  try {
    const stored = localStorage.getItem('ostoul_locale');
    return stored != null && isAppLocale(stored);
  } catch {
    return false;
  }
}

function applyDocumentLocale(locale: AppLocale) {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
}

const initial = getStoredLocale();

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    fr: { translation: fr },
    ar: { translation: ar },
  },
  lng: initial,
  fallbackLng: 'en',
  // React already escapes interpolated values in JSX; enabling i18n escaping
  // would double-encode (&amp;) and break legitimate copy.
  interpolation: { escapeValue: false },
});

export async function setAppLocale(locale: AppLocale) {
  try {
    localStorage.setItem('ostoul_locale', locale);
  } catch {
    /* ignore */
  }
  applyDocumentLocale(locale);
  await i18n.changeLanguage(locale);
}

applyDocumentLocale(initial);

export default i18n;
