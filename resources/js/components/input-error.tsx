import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export default function InputError({
    message,
    className = '',
    ...props
}: HTMLAttributes<HTMLParagraphElement> & { message?: string }) {
    return message ? (
        <p
            role="alert"
            {...props}
            className={cn(
                'rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive-foreground',
                className,
            )}
        >
            {message}
        </p>
    ) : null;
}
