import { useEffect, useRef } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { Button } from './Button';
import { cn } from './cn';

export type ToastVariant = 'info' | 'success' | 'error';

export interface ToastProps {
  open: boolean;
  message: string;
  variant?: ToastVariant;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  durationMs?: number;
  dismissLabel?: string;
  className?: string;
}

const iconByVariant: Record<ToastVariant, { Icon: typeof Info; color: string }> = {
  info: { Icon: Info, color: 'text-accent' },
  success: { Icon: CheckCircle2, color: 'text-success' },
  error: { Icon: XCircle, color: 'text-danger' },
};

export function Toast({
  open,
  message,
  variant = 'info',
  actionLabel,
  onAction,
  onDismiss,
  durationMs = 5000,
  dismissLabel = 'Dismiss notification',
  className,
}: ToastProps) {
  const pausedRef = useRef(false);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    if (!open || durationMs <= 0) return;

    const timer = window.setInterval(() => {
      if (!pausedRef.current) {
        onDismissRef.current();
      }
    }, durationMs);

    return () => window.clearInterval(timer);
  }, [open, durationMs]);

  if (!open) return null;

  const { Icon, color } = iconByVariant[variant];
  const isError = variant === 'error';

  return (
    <div
      className="fixed bottom-4 left-4 right-4 z-50 flex justify-center pointer-events-none sm:left-auto sm:right-6 sm:bottom-6"
    >
      <div
        role={isError ? 'alert' : 'status'}
        aria-live={isError ? 'assertive' : 'polite'}
        onMouseEnter={() => {
          pausedRef.current = true;
        }}
        onMouseLeave={() => {
          pausedRef.current = false;
        }}
        onFocus={() => {
          pausedRef.current = true;
        }}
        onBlur={() => {
          pausedRef.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onDismiss();
        }}
        className={cn(
          'pointer-events-auto flex min-h-[48px] w-full max-w-[420px] items-center justify-between gap-3',
          'rounded-lg border border-border px-4 py-3 mp-night shadow-pop',
          className,
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Icon className={cn('h-5 w-5 shrink-0', color)} aria-hidden="true" />
          <p className="text-sm font-medium text-text">{message}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={() => {
                onAction();
                onDismiss();
              }}
              className="min-h-[44px] md:min-h-[32px] rounded-pill px-2.5 text-sm font-bold text-gold hover:bg-surface/60 cursor-pointer"
            >
              {actionLabel}
            </button>
          )}
          <Button
            variant="icon"
            size="sm"
            onClick={onDismiss}
            aria-label={dismissLabel}
            className="text-text-muted hover:bg-surface/60 hover:text-text"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
