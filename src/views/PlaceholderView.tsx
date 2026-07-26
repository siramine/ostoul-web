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
  description = 'This route exists in the Ostoul sitemap. It isn’t built out in this interactive prototype — the reference screens below are.',
  icon = 'layout-dashboard',
  onBackToOverview,
  onOpenMap,
}: PlaceholderViewProps) {
  return (
    <div className={styles.placeholderPage}>
      <div className={styles.placeholderIcon}>
        <Icon name={icon} size={26} />
      </div>
      <h2 className={styles.placeholderTitle}>{title}</h2>
      <p className={styles.placeholderHint}>{description}</p>
      <div
        style={{
          display: 'flex',
          gap: 8,
          marginTop: 18,
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
      >
        {onBackToOverview ? (
          <Button variant="primary" onClick={onBackToOverview}>
            Back to Overview
          </Button>
        ) : null}
        {onOpenMap ? (
          <Button variant="secondary" onClick={onOpenMap}>
            Open Live Map
          </Button>
        ) : null}
      </div>
    </div>
  );
}
