import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './layout.module.css';

export function OfflineBanner() {
  const { t } = useTranslation();
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && !navigator.onLine,
  );

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    setOffline(!navigator.onLine);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (!offline) return null;

  return (
    <div className={styles.offlineBanner} role="status">
      <p className={styles.offlineBannerText}>
        {t('pwa.offlineBanner', {
          defaultValue: 'You are offline. Cached shell is available; Driver job status and DVIR can queue until you reconnect.',
        })}
      </p>
    </div>
  );
}
