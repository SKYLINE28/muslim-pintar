import { type ButtonHTMLAttributes } from 'react';
import { ChevronDown, Loader2, MapPin, MapPinOff, WifiOff } from 'lucide-react';
import { cn } from './cn';

export type LocationChipState = 'resolved' | 'locating' | 'permission_denied' | 'offline';

export interface LocationChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  locationName: string;
  state?: LocationChipState;
  subtitle?: string;
  /** Compact pill (default) or full-width selector row for forms/onboarding. */
  variant?: 'compact' | 'selector';
  /** Render tonal styling tuned for `.mp-night` dark hero cards. */
  inverted?: boolean;
  /** Label override for screen readers & state messaging. */
  stateLabel?: string;
}

const defaultStateLabels: Record<LocationChipState, string> = {
  resolved: 'GPS',
  locating: 'Locating…',
  permission_denied: 'Permission denied',
  offline: 'Offline city',
};

export function LocationChip({
  locationName,
  state = 'resolved',
  subtitle,
  variant = 'compact',
  inverted = false,
  stateLabel,
  className,
  type = 'button',
  ...rest
}: LocationChipProps) {
  const resolvedLabel = stateLabel ?? defaultStateLabels[state];
  const isWarning = state === 'permission_denied' || state === 'offline';

  const Icon =
    state === 'locating'
      ? Loader2
      : state === 'permission_denied'
        ? MapPinOff
        : state === 'offline'
          ? WifiOff
          : MapPin;

  const ariaLabel = `${locationName}, ${resolvedLabel}${subtitle ? `, ${subtitle}` : ''}`;

  return (
    <button
      type={type}
      aria-haspopup="dialog"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-2 font-sans text-sm font-semibold transition-colors duration-150 cursor-pointer',
        'min-h-[44px] md:min-h-0 disabled:opacity-50 disabled:cursor-not-allowed',
        variant === 'compact'
          ? 'h-9 max-w-[240px] rounded-pill px-3'
          : 'h-12 w-full justify-between rounded-md px-4',
        inverted
          ? isWarning
            ? 'border border-warning bg-warning/15 text-text hover:bg-warning/25'
            : 'border border-border bg-surface/60 text-text hover:bg-surface/80'
          : isWarning
            ? 'border border-warning bg-warning/10 text-text hover:bg-warning/15'
            : 'border border-border bg-surface-container text-text hover:bg-surface-low hover:border-border-input',
        className,
      )}
      {...rest}
    >
      <span className="inline-flex min-w-0 items-center gap-2">
        <Icon
          aria-hidden="true"
          className={cn(
            'h-4 w-4 shrink-0',
            state === 'locating' && 'animate-spin text-accent motion-reduce:animate-none',
            state === 'resolved' && (inverted ? 'text-gold' : 'text-text-muted'),
            isWarning && 'text-warning',
          )}
        />
        <span className="truncate">{state === 'locating' ? resolvedLabel : locationName}</span>
        {subtitle && variant === 'selector' && (
          <span className="font-mono text-xs font-medium text-text-muted mp-tabular truncate">
            {subtitle}
          </span>
        )}
      </span>
      <span className="inline-flex shrink-0 items-center gap-1.5">
        {variant === 'selector' && state !== 'locating' && (
          <span
            className={cn(
              'rounded-pill px-2 py-0.5 font-mono text-xs font-semibold',
              isWarning
                ? 'bg-warning/15 text-warning'
                : 'bg-surface-low text-text-muted',
            )}
          >
            {resolvedLabel}
          </span>
        )}
        <ChevronDown className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
      </span>
      <span className="sr-only" aria-live="polite">
        {state === 'locating' ? resolvedLabel : ''}
      </span>
    </button>
  );
}
