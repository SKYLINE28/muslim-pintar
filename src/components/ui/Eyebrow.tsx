import type { HTMLAttributes } from 'react';
import { cn } from './cn';

export interface EyebrowProps extends HTMLAttributes<HTMLSpanElement> {
  as?: 'span' | 'p' | 'div';
}

/** Monospace section eyebrow label prefixed with "//" via `.mp-eyebrow`. */
export function Eyebrow({ as = 'span', className, children, ...rest }: EyebrowProps) {
  const Tag = as;
  return (
    <Tag className={cn('mp-eyebrow', className)} {...rest}>
      {children}
    </Tag>
  );
}
