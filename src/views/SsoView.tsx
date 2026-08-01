import type { SsoConnection } from '../data/domains';
import { ssoMeta } from '../data/domains';
import { Icon } from '../lib/icons';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DataTable } from '../components/ui/DataTable';
import type { DataTableColumn, DataTableRow } from '../components/ui/DataTable';
import { Panel } from '../components/ui/Panel';
import styles from './views.module.css';

export interface SsoViewProps {
  connections?: SsoConnection[];
  onTestConnection?: (id: string) => void;
  onSync?: (id: string) => void;
  onRotateScimToken?: (connection: SsoConnection) => void;
  onAddConnection?: () => void;
  onPrimary?: () => void;
  onSelect?: (connection: SsoConnection) => void;
  onDelete?: (connection: SsoConnection) => void;
  onToast?: (msg?: string) => void;
}

export function SsoView({
  connections = [],
  onTestConnection,
  onSync,
  onRotateScimToken,
  onAddConnection,
  onPrimary,
  onSelect,
  onDelete,
  onToast,
}: SsoViewProps) {
  const columns: DataTableColumn[] = [
    { id: 'name', label: 'Connection' },
    { id: 'protocol', label: 'Protocol' },
    { id: 'status', label: 'Status' },
    { id: 'users', label: 'Users', align: 'right' },
    { id: 'sync', label: 'Last sync' },
  ];

  const rows: DataTableRow[] = connections.map((c) => {
    const st = ssoMeta(c.status);
    const secondary = c.scimBaseUrl
      ? `SCIM · ${c.scimBaseUrl}${c.scimTokenConfigured ? ' · token set' : ' · no token'}`
      : c.domain
        ? `${c.protocol} · ${c.domain}`
        : `${c.protocol} · SCIM not configured`;
    return {
      id: c.id,
      cells: {
        name: {
          kind: 'two-line',
          primary: c.name,
          secondary,
        },
        protocol: { kind: 'text', value: c.protocol, mono: true, weight: 600 },
        status: {
          kind: 'badge',
          label: st[0],
          color: st[1],
          background: st[2],
          dot: true,
        },
        users: {
          kind: 'text',
          value: String(c.usersProvisioned),
          mono: true,
        },
        sync: { kind: 'text', value: c.lastSync, color: 'var(--text-2)' },
      },
      onClick: () => onSelect?.(c),
    };
  });

  const handleAdd = () => {
    if (onAddConnection) {
      onAddConnection();
      return;
    }
    onPrimary?.();
    onToast?.('New SSO connection wizard');
  };

  return (
    <div className={styles.pageFull}>
      <div className={styles.listPageHeader}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h1 className={styles.pageTitleSm}>SSO & SCIM</h1>
            <p className={styles.subtitleSm}>
              Identity providers · JIT & SCIM provisioning
            </p>
          </div>
          <Button variant="primary" onClick={handleAdd}>
            <Icon name="plus" size={14} style={{ marginRight: 7 }} />
            Add connection
          </Button>
        </div>
      </div>

      <div className={styles.ssoPageBody}>
        <div className={styles.ssoCardGrid}>
          {connections.map((c) => {
            const st = ssoMeta(c.status);
            return (
              <article
                key={c.id}
                className={styles.ssoCard}
                role="button"
                tabIndex={0}
                onClick={() => onSelect?.(c)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelect?.(c);
                }}
              >
                <div className={styles.ssoCardHead}>
                  <span className={styles.ssoCardIcon}>
                    <Icon name="key-round" size={18} />
                  </span>
                  <div className={styles.ssoCardTitles}>
                    <h2 className={styles.ssoCardName}>{c.name}</h2>
                    <span className={styles.ssoCardProto}>{c.protocol}</span>
                  </div>
                  <Badge color={st[1]} background={st[2]} dot>
                    {st[0]}
                  </Badge>
                </div>
                <dl className={styles.ssoCardMeta}>
                  <div>
                    <dt>Last sync</dt>
                    <dd>{c.lastSync}</dd>
                  </div>
                  <div>
                    <dt>Users provisioned</dt>
                    <dd className={styles.serifNum}>{c.usersProvisioned}</dd>
                  </div>
                  <div>
                    <dt>SCIM base URL</dt>
                    <dd>{c.scimBaseUrl || 'Not configured'}</dd>
                  </div>
                  <div>
                    <dt>SCIM token</dt>
                    <dd>{c.scimTokenConfigured ? 'Configured' : 'Not issued'}</dd>
                  </div>
                  <div>
                    <dt>JIT default role</dt>
                    <dd>{c.defaultRole || 'Viewer'}</dd>
                  </div>
                </dl>
                <div className={styles.ssoCardActions}>
                  <Button
                    variant="secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTestConnection?.(c.id);
                      onToast?.(`Testing ${c.name}…`);
                    }}
                  >
                    Test connection
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSync?.(c.id);
                      onToast?.(`Sync started · ${c.name}`);
                    }}
                    disabled={c.status === 'draft'}
                  >
                    <Icon name="rotate-cw" size={14} style={{ marginRight: 6 }} />
                    Sync now
                  </Button>
                  {onRotateScimToken ? (
                    <Button
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRotateScimToken(c);
                      }}
                    >
                      {c.scimTokenConfigured ? 'Rotate SCIM token' : 'Generate SCIM token'}
                    </Button>
                  ) : null}
                  {onDelete ? (
                    <Button
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(c);
                      }}
                      style={{ color: 'var(--red)' }}
                    >
                      Delete
                    </Button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>

        <Panel title="All connections" className={styles.ssoTablePanel} noBodyPadding>
          <DataTable columns={columns} rows={rows} />
        </Panel>
      </div>
    </div>
  );
}
