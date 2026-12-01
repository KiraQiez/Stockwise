import { Link } from '@inertiajs/react';
import type { InertiaLinkProps } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';

type BackButtonProps =
    | { href: NonNullable<InertiaLinkProps['href']> }
    | ({ href?: never } & ComponentProps<'button'>);

export function BackButton({ href, ...props }: BackButtonProps) {
    const content = (
        <>
            <ArrowLeft aria-hidden="true" />
            Back
        </>
    );

    if (href) {
        return (
            <Button asChild variant="outline">
                <Link href={href}>{content}</Link>
            </Button>
        );
    }

    return (
        <Button type="button" {...props} variant="outline">
            {content}
        </Button>
    );
}
