import { useTranslation } from 'react-i18next';
import styles from './views.module.css';

export type LegalPageMode = 'terms' | 'privacy';

const TERMS_SECTIONS = [
  'intro',
  'service',
  'account',
  'acceptable',
  'data',
  'availability',
  'liability',
  'changes',
  'contact',
] as const;

const PRIVACY_SECTIONS = [
  'intro',
  'collect',
  'use',
  'sharing',
  'retention',
  'security',
  'rights',
  'cookies',
  'contact',
] as const;

export function matchLegalPath(pathname: string): LegalPageMode | null {
  const path = pathname.replace(/\/$/, '') || '/';
  if (path === '/legal/terms') return 'terms';
  if (path === '/legal/privacy') return 'privacy';
  return null;
}

function OstoulMark() {
  return (
    <div className={styles.loginMark} aria-hidden>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <circle cx="12" cy="12" r="7" />
        <circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none" />
        <path d="M12 5V2.4" />
      </svg>
    </div>
  );
}

export function LegalFooter() {
  const { t } = useTranslation();

  return (
    <footer className={styles.legalFooter}>
      <p className={styles.legalConsent}>
        {t('legal.cookieConsentBefore')}{' '}
        <a className={styles.legalInlineLink} href="/legal/terms">
          {t('legal.termsLink')}
        </a>{' '}
        {t('legal.cookieConsentMiddle')}{' '}
        <a className={styles.legalInlineLink} href="/legal/privacy">
          {t('legal.privacyLink')}
        </a>
        .
      </p>
    </footer>
  );
}

export interface LegalPageProps {
  mode: LegalPageMode;
}

export function LegalPage({ mode }: LegalPageProps) {
  const { t } = useTranslation();
  const sections = mode === 'terms' ? TERMS_SECTIONS : PRIVACY_SECTIONS;
  const titleKey = mode === 'terms' ? 'legal.terms.title' : 'legal.privacy.title';
  const updatedKey = mode === 'terms' ? 'legal.terms.updated' : 'legal.privacy.updated';
  const sectionPrefix = mode === 'terms' ? 'legal.terms.sections' : 'legal.privacy.sections';

  return (
    <div className={styles.loginPage}>
      <div className={styles.legalPanel}>
        <div className={styles.loginBrand}>
          <OstoulMark />
          <div>
            <h1 className={styles.loginTitle}>Ostoul</h1>
            <p className={styles.loginSubtitle}>{t('auth.subtitle')}</p>
          </div>
        </div>
        <h2 className={styles.legalDocTitle}>{t(titleKey)}</h2>
        <p className={styles.legalUpdated}>{t(updatedKey)}</p>
        <div className={styles.legalBody}>
          {sections.map((section) => {
            const headingKey = `${sectionPrefix}.${section}.title`;
            const bodyKey = `${sectionPrefix}.${section}.body`;
            const heading = t(headingKey, { defaultValue: '' });
            const showHeading = heading && heading !== headingKey;
            return (
              <section key={section} className={styles.legalSection}>
                {showHeading ? (
                  <h3 className={styles.legalSectionTitle}>{heading}</h3>
                ) : null}
                <p>{t(bodyKey)}</p>
              </section>
            );
          })}
        </div>
        <p className={styles.legalBack}>
          <a className={styles.legalInlineLink} href="/">
            {t('legal.backToSignIn')}
          </a>
        </p>
        <LegalFooter />
      </div>
    </div>
  );
}
