import { useTranslation } from 'react-i18next';
import type { AppView } from '../data/types';
import type { IconName } from '../lib/icons';
import { Icon } from '../lib/icons';
import { Button } from '../components/ui/Button';
import styles from './views.module.css';

export interface PlaceholderViewProps {
  viewId?: AppView | string;
  title: string;
  description?: string;
  icon?: IconName;
  onBackToOverview?: () => void;
  onOpenMap?: () => void;
}

export function PlaceholderView({
  title,
  description,
  icon = 'layout-dashboard',
  onBackToOverview,
  onOpenMap,
}: PlaceholderViewProps) {
  const { t } = useTranslation();
  return (
    <div className={styles.placeholderPage}>
      <div className={styles.placeholderIcon}>
        <Icon name={icon} size={26} />
      </div>
      <h2 className={styles.placeholderTitle}>{title}</h2>
      <p className={styles.placeholderHint}>
        {description ?? t('placeholder.description')}
      </p>
      <div className={styles.placeholderActions}>
        {onBackToOverview ? (
          <Button variant="primary" onClick={onBackToOverview}>
            {t('placeholder.backToOverview')}
          </Button>
        ) : null}
        {onOpenMap ? (
          <Button variant="secondary" onClick={onOpenMap}>
            {t('placeholder.openLiveMap')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
