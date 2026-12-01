import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronsLeft,
    ChevronsRight,
    X,
} from 'lucide-react';
import { useId, useState } from 'react';
import type { ComponentProps, FormEvent, ReactNode } from 'react';
import AlertError from '@/components/alert-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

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

type SelectOption = { value: string; label: string };

export type Sorting = { sort: string; direction: 'asc' | 'desc' };

const allOption = '__all__';
const perPageOptions = [10, 25, 50, 100];

export function FilterSelect({
    label,
    options,
    allLabel,
    placeholder,
    compact = false,
    ...props
}: Pick<
    ComponentProps<typeof Select>,
    'name' | 'value' | 'defaultValue' | 'onValueChange'
> & {
    label: string;
    options: SelectOption[];
    allLabel?: string;
    placeholder?: string;
    compact?: boolean;
}) {
    const id = useId();
    const [selected, setSelected] = useState(
        props.defaultValue ?? (allLabel ? allOption : undefined),
    );
    const current = props.value ?? selected;

    return (
        <div
            className={cn(
                compact ? 'flex items-center gap-2' : 'grid min-w-0 gap-2',
            )}
        >
            <Label
                htmlFor={id}
                className={cn(
                    compact && 'whitespace-nowrap text-muted-foreground',
                )}
            >
                {label}
            </Label>
            <Select
                {...props}
                value={current}
                onValueChange={(value) => {
                    setSelected(value);
                    props.onValueChange?.(value);
                }}
            >
                <SelectTrigger
                    id={id}
                    size={compact ? 'sm' : 'default'}
                    className={cn(
                        'min-w-0 bg-field',
                        current === allOption && 'text-muted-foreground',
                        !compact && 'w-full',
                    )}
                >
                    <SelectValue placeholder={placeholder} />
                </SelectTrigger>
                <SelectContent
                    align="start"
                    avoidCollisions
                    collisionPadding={12}
                >
                    {allLabel && (
                        <SelectItem value={allOption}>{allLabel}</SelectItem>
                    )}
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

function tableUrl(url: string, query: Record<string, string | null>) {
    const [path, search] = url.split('?');
    const params = new URLSearchParams(search);
    params.delete('page');

    for (const [key, value] of Object.entries(query)) {
        if (value === null) {
            params.delete(key);
        } else {
            params.set(key, value);
        }
    }

    const suffix = params.toString();

    return suffix ? `${path}?${suffix}` : path;
}

export function TableFilters({
    action,
    sorting,
    sortOptions,
    children,
}: {
    action: string;
    sorting: Sorting;
    sortOptions: SelectOption[];
    children: ReactNode;
}) {
    const { url } = usePage();
    const [revision, setRevision] = useState(0);
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const currentQuery = new URLSearchParams(url.split('?')[1]);
    const sortLabel =
        (currentQuery.get('sort') || currentQuery.get('direction')) &&
        sortOptions.find((option) => option.value === sorting.sort)?.label;
    const retainedQuery: Record<string, string> = {};

    for (const key of ['sort', 'direction', 'per_page']) {
        const value = currentQuery.get(key);

        if (value !== null) {
            retainedQuery[key] = value;
            currentQuery.delete(key);
        }
    }

    const hasPage = currentQuery.has('page');
    currentQuery.delete('page');
    const filterKey = currentQuery.toString();

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const query = { ...retainedQuery };

        for (const [key, value] of new FormData(event.currentTarget)) {
            if (
                typeof value === 'string' &&
                value !== '' &&
                value !== allOption
            ) {
                query[key] = value;
            }
        }

        setErrors({});
        router.get(action, query, {
            preserveScroll: true,
            errorBag: 'tableFilters',
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onError: (fieldErrors) => setErrors(fieldErrors),
        });
    }

    function clearFilters() {
        setErrors({});
        if (!filterKey && !hasPage) {
            setRevision((value) => value + 1);
            return;
        }

        router.get(action, retainedQuery, { preserveScroll: true });
    }

    return (
        <form
            key={`${filterKey}:${revision}`}
            action={action}
            method="get"
            aria-label="Filters"
            onSubmit={applyFilters}
            className="space-y-3 workspace-panel p-4"
        >
            <div className="flex flex-wrap items-end gap-3 [&>div]:min-w-0 [&>div]:basis-full sm:[&>div]:max-w-44 sm:[&>div]:flex-[1_1_9rem] sm:[&>div:has(input[type=search])]:max-w-72 sm:[&>div:has(input[type=search])]:flex-[1_1_16rem]">
                {children}
                <span className="grid w-full shrink-0 grid-cols-2 gap-2 sm:flex sm:w-auto">
                    <Button type="submit" disabled={processing}>
                        Apply
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={clearFilters}
                        disabled={processing}
                    >
                        Clear
                    </Button>
                </span>
            </div>
            {sortLabel && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Sort by:</span>
                    <Link
                        href={tableUrl(url, { sort: null, direction: null })}
                        preserveScroll
                        preserveState
                        className="inline-flex items-center gap-2 rounded-md border bg-muted px-2.5 py-1 text-foreground hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <span>
                            {sortLabel},{' '}
                            {sorting.direction === 'asc'
                                ? 'ascending'
                                : 'descending'}
                        </span>
                        <span className="sr-only">Clear sort</span>
                        <X
                            className="size-3.5 text-muted-foreground"
                            aria-hidden="true"
                        />
                    </Link>
                </div>
            )}
            <Errors errors={errors} />
        </form>
    );
}

export function SortHeader({
    column,
    sorting,
}: {
    column: SelectOption;
    sorting: Sorting;
}) {
    const { url } = usePage();
    const query = new URLSearchParams(url.split('?')[1]);
    const active =
        Boolean(query.get('sort') || query.get('direction')) &&
        sorting.sort === column.value;
    const direction = active && sorting.direction === 'asc' ? 'desc' : 'asc';
    const Icon = active
        ? sorting.direction === 'asc'
            ? ArrowUp
            : ArrowDown
        : ArrowUpDown;

    return (
        <th
            scope="col"
            aria-sort={
                active
                    ? sorting.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                    : undefined
            }
            className="p-1.5"
        >
            <Button variant="ghost" size="sm" asChild>
                <Link
                    href={tableUrl(url, { sort: column.value, direction })}
                    preserveScroll
                    preserveState
                >
                    {column.label}
                    <Icon
                        className={cn(!active && 'text-muted-foreground')}
                        aria-hidden="true"
                    />
                </Link>
            </Button>
        </th>
    );
}

export function Pages({ page }: { page: Page<unknown> }) {
    const { url } = usePage();
    const baseUrl = page.links[1]?.url ?? url;

    return (
        <div className="flex flex-col-reverse items-center gap-3 border-t bg-muted/30 px-3 py-3 text-sm sm:flex-row sm:justify-between">
            <div className="flex flex-wrap items-center justify-center gap-3 text-muted-foreground sm:justify-start">
                <span>
                    {page.from === null
                        ? `Showing 0 of ${page.total}`
                        : `Showing ${page.from}–${page.to} of ${page.total}`}
                </span>
                <FilterSelect
                    label="Per page"
                    compact
                    value={String(page.per_page)}
                    onValueChange={(perPage) =>
                        router.get(
                            tableUrl(url, { per_page: perPage }),
                            {},
                            { preserveScroll: true },
                        )
                    }
                    options={perPageOptions.map((option) => ({
                        value: String(option),
                        label: String(option),
                    }))}
                />
            </div>
            <nav
                aria-label="Pagination"
                className="flex flex-wrap items-center justify-center gap-1"
            >
                <PageArrow
                    url={page.current_page > 1 ? pageUrl(baseUrl, 1) : null}
                    label="First page"
                >
                    <ChevronsLeft />
                </PageArrow>
                {visiblePages(page.current_page, page.last_page).map(
                    (number, index) =>
                        number === null ? (
                            <span
                                key={'gap-' + index}
                                className="px-2 text-muted-foreground"
                                aria-hidden="true"
                            >
                                …
                            </span>
                        ) : (
                            <Button
                                key={number}
                                variant={
                                    number === page.current_page
                                        ? 'default'
                                        : 'outline'
                                }
                                size="icon"
                                asChild
                            >
                                <Link
                                    href={pageUrl(baseUrl, number)}
                                    preserveScroll
                                    aria-current={
                                        number === page.current_page
                                            ? 'page'
                                            : undefined
                                    }
                                    aria-label={'Page ' + number}
                                >
                                    {number}
                                </Link>
                            </Button>
                        ),
                )}
                <PageArrow
                    url={
                        page.current_page < page.last_page
                            ? pageUrl(baseUrl, page.last_page)
                            : null
                    }
                    label="Last page"
                >
                    <ChevronsRight />
                </PageArrow>
            </nav>
        </div>
    );
}

/**
 * Page numbers to render: the first page, up to three pages around the
 * current one, and the last page, with null marking a skipped range.
 */
function visiblePages(current: number, last: number): (number | null)[] {
    if (last <= 5) {
        return Array.from({ length: last }, (_, index) => index + 1);
    }

    const start = Math.min(Math.max(current - 1, 2), last - 3);
    const middle = [start, start + 1, start + 2];

    return [
        1,
        ...(start > 2 ? [null] : []),
        ...middle,
        ...(start + 2 < last - 1 ? [null] : []),
        last,
    ];
}

function pageUrl(baseUrl: string, number: number): string {
    const [path, search] = baseUrl.split('?');
    const params = new URLSearchParams(search);
    params.set('page', String(number));

    return `${path}?${params.toString()}`;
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
    const messages = Object.values(errors);

    return messages.length > 0 ? <AlertError errors={messages} /> : null;
}
