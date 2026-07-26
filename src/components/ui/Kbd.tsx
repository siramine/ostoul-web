import type { HTMLAttributes } from 'react';
import styles from './ui.module.css';

export interface KbdProps extends HTMLAttributes<HTMLElement> {
  children: string;
}

export function Kbd({ children, className, ...rest }: KbdProps) {
  return (
    <kbd className={[styles.kbd, className].filter(Boolean).join(' ')} {...rest}>
      {children}
    </kbd>
  );
}
