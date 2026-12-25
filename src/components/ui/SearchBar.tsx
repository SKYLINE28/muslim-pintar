import { useId, useRef, type FormEvent } from 'react';
import { Loader2, Search, WifiOff, X } from 'lucide-react';
import { cn } from './cn';

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  label?: string;
  loading?: boolean;
  offlineHint?: string;
  disabled?: boolean;
  clearLabel?: string;
  variant?: 'pill' | 'field';
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search…',
  label = 'Search',
  loading = false,
  offlineHint,
  disabled = false,
  clearLabel = 'Clear search',
  variant = 'pill',
  className,
}: SearchBarProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit?.(value);
  };

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  return (
    <div className={cn('space-y-2', className)}>
      <form role="search" onSubmit={handleSubmit} className="relative flex items-center">
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <span
          className="pointer-events-none absolute left-3.5 inline-flex items-center text-text-muted"
          aria-hidden="true"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-accent motion-reduce:animate-none" />
          ) : (
            <Search className="h-4 w-4" />
          )}
        </span>
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          dir="auto"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && value.length > 0) {
              e.stopPropagation();
              handleClear();
            }
          }}
          placeholder={placeholder}
          className={cn(
            'h-11 w-full bg-surface-low pl-10 pr-11 text-base text-text placeholder:text-text-muted',
            'border border-border-input transition-colors duration-150',
            'focus:border-accent disabled:opacity-50 disabled:cursor-not-allowed',
            variant === 'pill' ? 'rounded-pill' : 'rounded-md',
          )}
        />
        {value.length > 0 && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            aria-label={clearLabel}
            className="absolute right-1 inline-flex h-9 w-9 min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 items-center justify-center rounded-pill text-text-muted hover:bg-surface-container hover:text-text cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </form>

      {offlineHint && (
        <p
          role="status"
          className="inline-flex items-center gap-1.5 rounded-pill bg-warning/10 px-2.5 py-1 font-mono text-xs font-semibold text-warning"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{offlineHint}</span>
        </p>
      )}
    </div>
  );
}
