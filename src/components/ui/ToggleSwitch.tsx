import type { ButtonHTMLAttributes } from 'react';
import styles from './ui.module.css';

export interface ToggleSwitchProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function ToggleSwitch({
  checked,
  onChange,
  className,
  type = 'button',
  role = 'switch',
  'aria-checked': ariaChecked,
  ...rest
}: ToggleSwitchProps) {
  return (
    <button
      type={type}
      role={role}
      aria-checked={ariaChecked ?? checked}
      className={[
        styles.toggle,
        checked ? styles.toggleOn : styles.toggleOff,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={() => onChange(!checked)}
      {...rest}
    >
      <span
        className={[
          styles.toggleKnob,
          checked ? styles.knobOn : styles.knobOff,
        ].join(' ')}
      />
    </button>
  );
}
