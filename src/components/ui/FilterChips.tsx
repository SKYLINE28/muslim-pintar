import { Check } from 'lucide-react';
import { cn } from './cn';

export interface FilterChipOption {
  value: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

export interface FilterChipsProps {
  options: FilterChipOption[];
  selected: string[];
  onChange: (nextSelected: string[]) => void;
  ariaLabel: string;
  /** `segmented` behaves as single-select visually; `tags` allows multi-select. */
  variant?: 'segmented' | 'tags';
  showCheckIcon?: boolean;
  className?: string;
}

export function FilterChips({
  options,
  selected,
  onChange,
  ariaLabel,
  variant = 'tags',
  showCheckIcon = true,
  className,
}: FilterChipsProps) {
  const handleToggle = (value: string) => {
    if (variant === 'segmented') {
      onChange([value]);
      return;
    }
    if (selected.includes(value)) {
      onChange(selected.filter((item) => item !== value));
    } else {
      onChange([...selected, value]);
    }
  };

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        variant === 'segmented'
          ? 'inline-flex flex-wrap items-center gap-1 rounded-pill border border-border bg-surface-container p-1'
          : 'flex flex-wrap items-center gap-2',
        className,
      )}
    >
      {options.map((option) => {
        const active = selected.includes(option.value);

        return (
          <button
            key={option.value}
            type="button"
            disabled={option.disabled}
            aria-pressed={active}
            onClick={() => handleToggle(option.value)}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-pill px-3.5 text-sm font-semibold transition-colors duration-150 cursor-pointer',
              'min-h-[44px] md:min-h-[36px] disabled:opacity-50 disabled:cursor-not-allowed',
              variant === 'segmented'
                ? active
                  ? 'bg-surface text-accent shadow-card'
                  : 'bg-transparent text-text-muted hover:text-text'
                : active
                  ? 'border border-accent bg-accent text-on-accent'
                  : 'border border-border bg-surface-low text-text-muted hover:bg-surface-container hover:text-text',
            )}
          >
            {variant === 'tags' && showCheckIcon && active && (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{option.label}</span>
            {typeof option.count === 'number' && (
              <span
                className={cn(
                  'rounded-pill px-1.5 py-0.5 font-mono text-xs font-semibold mp-tabular',
                  active && variant === 'tags'
                    ? 'bg-accent-active text-on-accent'
                    : 'bg-surface-container text-text-muted',
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
