import type { ReactNode } from 'react';
import {
  AlertTriangle,
  Inbox,
  Info,
  ShieldAlert,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { Button } from './Button';
import { cn } from './cn';

export type StatusBannerVariant =
  | 'info'
  | 'warning'
  | 'error'
  | 'offline'
  | 'empty'
  | 'permission_denied';

export interface StatusBannerProps {
  variant: StatusBannerVariant;
  title: string;
  description?: string;
  action?: ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
  className?: string;
}

const variantConfig: Record<
  StatusBannerVariant,
  {
    Icon: typeof Info;
    container: string;
    iconColor: string;
    role: 'alert' | 'status';
  }
> = {
  info: {
    Icon: Info,
    container: 'border-border bg-surface-low text-text',
    iconColor: 'text-accent',
    role: 'status',
  },
  warning: {
    Icon: AlertTriangle,
    container: 'border-warning bg-warning/10 text-text',
    iconColor: 'text-warning',
    role: 'status',
  },
  error: {
    Icon: XCircle,
    container: 'border-danger bg-danger/10 text-text',
    iconColor: 'text-danger',
    role: 'alert',
  },
  offline: {
    Icon: WifiOff,
    container: 'border-warning bg-warning/10 text-text',
    iconColor: 'text-warning',
    role: 'status',
  },
  permission_denied: {
    Icon: ShieldAlert,
    container: 'border-warning bg-warning/10 text-text',
    iconColor: 'text-warning',
    role: 'status',
  },
  empty: {
    Icon: Inbox,
    container: 'border-dashed border-border bg-surface-low text-text',
    iconColor: 'text-text-muted',
    role: 'status',
  },
};

export function StatusBanner({
  variant,
  title,
  description,
  action,
  onDismiss,
  dismissLabel = 'Dismiss notice',
  className,
}: StatusBannerProps) {
  const { Icon, container, iconColor, role } = variantConfig[variant];
  const isEmpty = variant === 'empty';

  if (isEmpty) {
    return (
      <div
        role={role}
        aria-live="polite"
        className={cn(
          'flex flex-col items-center justify-center rounded-lg border px-6 py-8 text-center',
          container,
          className,
        )}
      >
        <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-pill bg-surface-container">
          <Icon className={cn('h-6 w-6', iconColor)} aria-hidden="true" />
        </div>
        <h3 className="text-base font-bold text-text">{title}</h3>
        {description && (
          <p className="mt-1.5 max-w-md text-sm text-text-muted">{description}</p>
        )}
        {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
      </div>
    );
  }

  return (
    <div
      role={role}
      aria-live={role === 'alert' ? 'assertive' : 'polite'}
      className={cn(
        'flex flex-col gap-3 rounded-lg border px-4 py-3 sm:flex-row sm:items-center sm:justify-between',
        container,
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', iconColor)} aria-hidden="true" />
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-semibold text-text">{title}</p>
          {description && <p className="text-sm text-text-muted">{description}</p>}
        </div>
      </div>
      {(action || onDismiss) && (
        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          {action}
          {onDismiss && (
            <Button
              variant="icon"
              size="sm"
              onClick={onDismiss}
              aria-label={dismissLabel}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
