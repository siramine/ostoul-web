import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../lib/icons';
import { Button } from '../ui/Button';
import styles from './overlays.module.css';

export type ConfirmDialogOptions = {
  kind: 'confirm';
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

export type PromptDialogOptions = {
  kind: 'prompt';
  title: string;
  message?: string;
  fieldLabel?: string;
  defaultValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
};

export type ShareDialogOptions = {
  kind: 'share';
  title: string;
  message?: string;
  url: string;
};

export type AppDialogOptions =
  | ConfirmDialogOptions
  | PromptDialogOptions
  | ShareDialogOptions;

export interface AppDialogProps {
  options: AppDialogOptions | null;
  onClose: () => void;
  onConfirm: () => void;
  onPromptSubmit: (value: string) => void;
}

export function AppDialog({
  options,
  onClose,
  onConfirm,
  onPromptSubmit,
}: AppDialogProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [promptValue, setPromptValue] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!options) return;
    if (options.kind === 'prompt') {
      setPromptValue(options.defaultValue ?? '');
      const t = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(t);
    }
    setCopied(false);
  }, [options]);

  useEffect(() => {
    if (!options) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [options, onClose]);

  if (!options) return null;

  const handlePromptSubmit = (e: FormEvent) => {
    e.preventDefault();
    onPromptSubmit(promptValue);
  };

  const copyUrl = async () => {
    if (options.kind !== 'share') return;
    try {
      await navigator.clipboard.writeText(options.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      inputRef.current?.select();
    }
  };

  return (
    <div className={styles.dialogBackdrop} onClick={onClose} role="presentation">
      <div
        className={styles.dialogModal}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal
        aria-labelledby={titleId}
      >
        <header className={styles.formHeader}>
          <div className={styles.formHeaderText}>
            <h2 id={titleId} className={styles.formTitle}>
              {options.title}
            </h2>
            {options.message ? (
              <p className={styles.formDescription}>{options.message}</p>
            ) : null}
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label={t('common.close', { defaultValue: 'Close' })}
          >
            <Icon name="x" size={16} />
          </button>
        </header>

        {options.kind === 'confirm' ? (
          <div className={styles.dialogBody}>
            <footer className={styles.formFooter}>
              <Button type="button" variant="secondary" onClick={onClose}>
                {options.cancelLabel || t('common.cancel', { defaultValue: 'Cancel' })}
              </Button>
              <Button
                type="button"
                variant={options.danger ? 'danger' : 'primary'}
                onClick={onConfirm}
                autoFocus
              >
                {options.confirmLabel || t('common.confirm', { defaultValue: 'Confirm' })}
              </Button>
            </footer>
          </div>
        ) : null}

        {options.kind === 'prompt' ? (
          <form className={styles.dialogBody} onSubmit={handlePromptSubmit}>
            <label className={styles.formFieldWide}>
              <span className={styles.formLabel}>
                {options.fieldLabel || t('dialog.name', { defaultValue: 'Name' })}
              </span>
              <input
                ref={inputRef}
                className={styles.formControl}
                value={promptValue}
                placeholder={options.placeholder}
                onChange={(e) => setPromptValue(e.target.value)}
              />
            </label>
            <footer className={styles.formFooter}>
              <Button type="button" variant="secondary" onClick={onClose}>
                {options.cancelLabel || t('common.cancel', { defaultValue: 'Cancel' })}
              </Button>
              <Button type="submit" variant="primary">
                {options.confirmLabel || t('common.save', { defaultValue: 'Save' })}
              </Button>
            </footer>
          </form>
        ) : null}

        {options.kind === 'share' ? (
          <div className={styles.dialogBody}>
            <div className={styles.shareRow}>
              <input
                ref={inputRef}
                className={styles.formControl}
                value={options.url}
                readOnly
                onFocus={(e) => e.currentTarget.select()}
                aria-label={t('dialog.shareUrl', { defaultValue: 'Share URL' })}
              />
              <Button type="button" variant="secondary" onClick={() => void copyUrl()}>
                {copied ? (
                  <>
                    <Icon name="check" size={14} />
                    {t('dialog.copied', { defaultValue: 'Copied' })}
                  </>
                ) : (
                  <>
                    <Icon name="copy" size={14} />
                    {t('dialog.copy', { defaultValue: 'Copy' })}
                  </>
                )}
              </Button>
            </div>
            <footer className={styles.formFooter}>
              <Button type="button" variant="primary" onClick={onClose} autoFocus>
                {t('dialog.done', { defaultValue: 'Done' })}
              </Button>
            </footer>
          </div>
        ) : null}
      </div>
    </div>
  );
}
