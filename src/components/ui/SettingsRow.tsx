import { useId, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from './cn';

export interface SettingsRowProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  destructive?: boolean;
  disabled?: boolean;
  /** Navigation button row */
  onClick?: () => void;
  valueLabel?: string;
  /** Accessible switch toggle (`role="switch"`) */
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Accessible range slider */
  slider?: {
    value: number;
    min: number;
    max: number;
    step?: number;
    formatValue?: (value: number) => string;
    onChange: (value: number) => void;
  };
  /** Custom inline trailing control */
  trailing?: ReactNode;
  className?: string;
}

export function SettingsRow({
  title,
  description,
  icon,
  destructive = false,
  disabled = false,
  onClick,
  valueLabel,
  checked,
  onCheckedChange,
  slider,
  trailing,
  className,
}: SettingsRowProps) {
  const titleId = useId();
  const descId = useId();
  const sliderId = useId();

  const isToggle = typeof checked === 'boolean' && typeof onCheckedChange === 'function';
  const isNav = !isToggle && !slider && !trailing && typeof onClick === 'function';

  const labelBlock = (
    <div className="flex min-w-0 items-start gap-3">
      {icon && (
        <span
          className={cn(
            'mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface-low',
            destructive ? 'text-danger' : 'text-accent',
          )}
          aria-hidden="true"
        >
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <p
          id={titleId}
          className={cn(
            'text-sm md:text-base font-medium leading-snug',
            destructive ? 'text-danger' : 'text-text',
          )}
        >
          {title}
        </p>
        {description && (
          <p id={descId} className="mt-0.5 text-sm text-text-muted">
            {description}
          </p>
        )}
      </div>
    </div>
  );

  if (isNav) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={cn(
          'flex min-h-[56px] w-full items-center justify-between gap-4 px-4 py-3 text-left',
          'transition-colors hover:bg-surface-low cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
          className,
        )}
      >
        {labelBlock}
        <span className="flex shrink-0 items-center gap-2">
          {valueLabel && (
            <span className="font-mono text-xs font-semibold text-text-muted mp-tabular">
              {valueLabel}
            </span>
          )}
          <ChevronRight className="h-4 w-4 text-text-muted" aria-hidden="true" />
        </span>
      </button>
    );
  }

  if (slider) {
    const formatted = slider.formatValue ? slider.formatValue(slider.value) : String(slider.value);
    return (
      <div
        className={cn(
          'flex min-h-[72px] flex-col gap-3 px-4 py-3.5',
          disabled && 'opacity-50',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          {labelBlock}
          <label
            htmlFor={sliderId}
            className="shrink-0 rounded-pill border border-border bg-surface-low px-2.5 py-0.5 font-mono text-xs font-semibold text-accent mp-tabular"
          >
            {formatted}
          </label>
        </div>
        <input
          id={sliderId}
          type="range"
          min={slider.min}
          max={slider.max}
          step={slider.step ?? 0.05}
          value={slider.value}
          disabled={disabled}
          aria-labelledby={titleId}
          aria-describedby={description ? descId : undefined}
          onChange={(e) => slider.onChange(Number(e.target.value))}
          className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-container accent-accent disabled:cursor-not-allowed"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex min-h-[56px] flex-wrap items-center justify-between gap-4 px-4 py-3',
        disabled && 'opacity-50',
        className,
      )}
    >
      {labelBlock}
      {isToggle ? (
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-labelledby={titleId}
          aria-describedby={description ? descId : undefined}
          disabled={disabled}
          onClick={() => onCheckedChange(!checked)}
          className={cn(
            'relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-pill border transition-colors duration-150 cursor-pointer',
            'before:absolute before:-inset-y-2 before:-inset-x-1 md:before:hidden',
            'disabled:cursor-not-allowed',
            checked
              ? 'border-accent bg-accent'
              : 'border-border-input bg-surface-container',
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'inline-block h-6 w-6 rounded-pill transition-transform duration-150 motion-reduce:transition-none',
              checked
                ? 'translate-x-[23px] bg-on-accent'
                : 'translate-x-[3px] bg-border-input',
            )}
          />
        </button>
      ) : (
        trailing && <div className="shrink-0">{trailing}</div>
      )}
    </div>
  );
}
