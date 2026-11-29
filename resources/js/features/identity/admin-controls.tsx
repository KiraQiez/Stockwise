import { Link, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useId } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type PageLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type Page<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    from: number | null;
    to: number | null;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
    links: PageLink[];
};

export type RoleOption = { id: number; name: string };
export type AccountStatus = 'active' | 'inactive';
export type Account = {
    id: number;
    name: string;
    email: string;
    status: AccountStatus;
    email_verified_at: string | null;
    roles: RoleOption[];
};
export type PermissionOption = {
    id: number;
    name: string;
    assignable: boolean;
};
export type ManagedRole = RoleOption & {
    description: string | null;
    is_system: boolean;
};

export const selectClass =
    'h-9 rounded-md border border-input bg-background px-3 text-sm';

export const perPageOptions = [10, 25, 50, 100];

function changePerPage(perPage: string) {
    const url = new URL(window.location.href);
    url.searchParams.set('per_page', perPage);
    url.searchParams.delete('page');
    router.get(url.toString(), {}, { preserveScroll: true });
}

export function Pages({ page }: { page: Page<unknown> }) {
    const perPageId = useId();

    const numbered = page.links.slice(1, -1);

    return (
        <div className="flex flex-col-reverse items-center gap-3 border-t bg-muted/30 px-3 py-3 text-sm sm:flex-row sm:justify-between">
            <div className="flex flex-wrap items-center justify-center gap-3 text-muted-foreground sm:justify-start">
                <span>
                    {page.total === 0
                        ? 'Showing 0 of 0'
                        : `Showing ${page.from}–${page.to} of ${page.total}`}
                </span>
                <label htmlFor={perPageId} className="flex items-center gap-2">
                    Per page
                    <select
                        id={perPageId}
                        value={page.per_page}
                        onChange={(event) => changePerPage(event.target.value)}
                        className={selectClass + ' text-foreground'}
                    >
                        {perPageOptions.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            <nav
                aria-label="Pagination"
                className="flex flex-wrap items-center justify-center gap-1"
            >
                <PageArrow url={page.prev_page_url} label="Previous page">
                    <ChevronLeft />
                </PageArrow>
                {numbered.map((link, index) =>
                    link.url === null ? (
                        <span
                            key={'gap-' + index}
                            className="px-2 text-muted-foreground"
                            aria-hidden="true"
                        >
                            …
                        </span>
                    ) : (
                        <Button
                            key={link.label}
                            variant={link.active ? 'default' : 'outline'}
                            size="icon"
                            asChild
                        >
                            <Link
                                href={link.url}
                                preserveScroll
                                aria-current={link.active ? 'page' : undefined}
                                aria-label={'Page ' + link.label}
                            >
                                {link.label}
                            </Link>
                        </Button>
                    ),
                )}
                <PageArrow url={page.next_page_url} label="Next page">
                    <ChevronRight />
                </PageArrow>
            </nav>
        </div>
    );
}

function PageArrow({
    url,
    label,
    children,
}: {
    url: string | null;
    label: string;
    children: ReactNode;
}) {
    if (url === null) {
        return (
            <Button variant="outline" size="icon" disabled aria-label={label}>
                {children}
            </Button>
        );
    }

    return (
        <Button variant="outline" size="icon" asChild>
            <Link href={url} preserveScroll aria-label={label}>
                {children}
            </Link>
        </Button>
    );
}

export function Field({
    label,
    ...props
}: ComponentProps<typeof Input> & { label: string }) {
    const id = useId();
    return (
        <div className="grid gap-2">
            <Label htmlFor={id}>{label}</Label>
            <Input {...props} id={id} />
        </div>
    );
}

export function Errors({ errors }: { errors: Record<string, string> }) {
    return (
        Object.keys(errors).length > 0 && (
            <ul
                role="alert"
                className="list-inside list-disc text-sm text-destructive"
            >
                {Object.entries(errors).map(([field, message]) => (
                    <li key={field}>{message}</li>
                ))}
            </ul>
        )
    );
}
