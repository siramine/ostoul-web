import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './overlays.module.css';

export interface SignaturePadFieldProps {
  value: File | null;
  disabled?: boolean;
  onChange: (file: File | null) => void;
}

/** Canvas signature capture that emits a PNG File for multipart upload. */
export function SignaturePadField({
  value,
  disabled,
  onChange,
}: SignaturePadFieldProps) {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const hasInkRef = useRef(false);
  const [hasInk, setHasInk] = useState(false);

  useEffect(() => {
    if (!value) {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, c.width, c.height);
      hasInkRef.current = false;
      setHasInk(false);
    }
  }, [value]);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * c.width,
      y: ((e.clientY - r.top) / r.height) * c.height,
    };
  };

  const commit = () => {
    const c = canvasRef.current;
    if (!c || !hasInkRef.current) return;
    c.toBlob((blob) => {
      if (!blob) return;
      onChange(new File([blob], 'signature.png', { type: 'image/png' }));
    }, 'image/png');
  };

  return (
    <div className={styles.signaturePad}>
      <canvas
        ref={canvasRef}
        width={480}
        height={160}
        className={styles.signatureCanvas}
        aria-label={t('signature.ariaLabel', { defaultValue: 'Signature pad' })}
        onPointerDown={(e) => {
          if (disabled) return;
          const c = canvasRef.current;
          const ctx = c?.getContext('2d');
          if (!c || !ctx) return;
          drawing.current = true;
          c.setPointerCapture(e.pointerId);
          const p = pos(e);
          ctx.strokeStyle = '#1a1a1a';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
        }}
        onPointerMove={(e) => {
          if (!drawing.current || disabled) return;
          const ctx = canvasRef.current?.getContext('2d');
          if (!ctx) return;
          const p = pos(e);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          if (!hasInkRef.current) {
            hasInkRef.current = true;
            setHasInk(true);
          }
        }}
        onPointerUp={() => {
          drawing.current = false;
          commit();
        }}
        onPointerLeave={() => {
          if (drawing.current) {
            drawing.current = false;
            commit();
          }
        }}
      />
      <div className={styles.signatureActions}>
        <button
          type="button"
          className={styles.formClearFile}
          disabled={disabled || (!hasInk && !value)}
          onClick={() => {
            onChange(null);
            const c = canvasRef.current;
            const ctx = c?.getContext('2d');
            if (c && ctx) ctx.clearRect(0, 0, c.width, c.height);
            hasInkRef.current = false;
            setHasInk(false);
          }}
        >
          {t('signature.clear', { defaultValue: 'Clear signature' })}
        </button>
        {value ? (
          <span className={styles.formHint}>
            {t('signature.ready', { defaultValue: '{{name}} ready', name: value.name })}
          </span>
        ) : (
          <span className={styles.formHint}>
            {t('signature.draw', { defaultValue: 'Draw signature above' })}
          </span>
        )}
      </div>
    </div>
  );
}
