import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from './cn';

export type CardVariant = 'surface' | 'tonal' | 'container' | 'night';
export type CardRadius = 'lg' | 'xl';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  radius?: CardRadius;
  elevated?: boolean;
}

const variantClasses: Record<CardVariant, string> = {
  surface: 'bg-surface text-text border border-border',
  tonal: 'bg-surface-low text-text border border-border',
  container: 'bg-surface-container text-text border border-border',
  night: 'mp-night border border-border shadow-pop',
};

const radiusClasses: Record<CardRadius, string> = {
  lg: 'rounded-lg',
  xl: 'rounded-xl',
};

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { variant = 'surface', radius = 'lg', elevated = false, className, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        variantClasses[variant],
        radiusClasses[radius],
        elevated && variant !== 'night' && 'shadow-card',
        className,
      )}
      {...rest}
    />
  );
});
