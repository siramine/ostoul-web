import type { InputHTMLAttributes, ReactNode } from 'react';
import { Icon } from '../../lib/icons';
import styles from './ui.module.css';

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  icon?: ReactNode;
  wrapperClassName?: string;
}

export function SearchInput({
  icon,
  className,
  wrapperClassName,
  ...rest
}: SearchInputProps) {
  return (
    <div
      className={[styles.searchWrap, wrapperClassName].filter(Boolean).join(' ')}
    >
      <span className={styles.searchIcon}>
        {icon ?? <Icon name="search" size={14} />}
      </span>
      <input
        type="search"
        className={[styles.searchInput, className].filter(Boolean).join(' ')}
        {...rest}
      />
    </div>
  );
}
