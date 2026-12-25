import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'icon';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** Enforce >=44x44px hit target on mobile (default true for accessibility). */
  touchTarget?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  /** Optional subtle glow on primary hero CTA buttons. */
  glow?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active border border-transparent',
  secondary:
    'bg-surface-container text-text hover:bg-surface-low border border-border',
  outline:
    'bg-transparent text-accent border border-border-input hover:bg-surface-low',
  ghost:
    'bg-transparent text-text hover:bg-surface-container border border-transparent',
  danger:
    'bg-danger text-on-danger hover:opacity-90 active:opacity-85 border border-transparent',
  icon:
    'bg-transparent text-text-muted hover:text-text hover:bg-surface-container border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2.5',
};

const iconSizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 w-8 p-0',
  md: 'h-10 w-10 p-0',
  lg: 'h-12 w-12 p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    touchTarget = true,
    disabled = false,
    leftIcon,
    rightIcon,
    glow = false,
    type = 'button',
    className,
    children,
    onClick,
    ...rest
  },
  ref,
) {
  const isIcon = variant === 'icon';
  const isBlocked = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      aria-disabled={isBlocked || undefined}
      onClick={(e) => {
        if (isBlocked) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
      className={cn(
        'relative inline-flex items-center justify-center rounded-pill font-sans font-semibold select-none',
        'transition-colors duration-150 ease-out cursor-pointer',
        'active:scale-[0.98] motion-reduce:active:scale-100',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
        loading && 'opacity-80 cursor-progress',
        touchTarget && (isIcon ? 'min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0' : 'min-h-[44px] md:min-h-0'),
        variantClasses[variant],
        isIcon ? iconSizeClasses[size] : sizeClasses[size],
        glow && variant === 'primary' && 'shadow-glow',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0" aria-hidden="true">{leftIcon}</span>
      )}
      {children !== undefined &&
        (isIcon ? (
          !loading && <span className="inline-flex items-center justify-center" aria-hidden="true">{children}</span>
        ) : (
          <span className={cn(loading && 'opacity-80', 'inline-flex items-center gap-1.5')}>
            {children}
          </span>
        ))}
      {!loading && rightIcon && (
        <span className="inline-flex shrink-0" aria-hidden="true">{rightIcon}</span>
      )}
    </button>
  );
});
