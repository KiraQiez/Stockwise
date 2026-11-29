import { Link } from '@inertiajs/react';
import { useId } from 'react';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type Page<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

export type RoleOption = { id: number; name: string };
export type AccountStatus = 'pending' | 'active' | 'inactive';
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

export function Pages({ page }: { page: Page<unknown> }) {
    if (page.last_page < 2) {
        return null;
    }
    return (
        <nav
            aria-label="Pagination"
            className="flex flex-wrap items-center gap-3 text-sm"
        >
            {page.prev_page_url && (
                <Button variant="outline" asChild>
                    <Link href={page.prev_page_url}>Previous</Link>
                </Button>
            )}
            <span>
                Page {page.current_page} of {page.last_page}
            </span>
            {page.next_page_url && (
                <Button variant="outline" asChild>
                    <Link href={page.next_page_url}>Next</Link>
                </Button>
            )}
        </nav>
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
