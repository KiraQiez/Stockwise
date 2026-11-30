import { Form, Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Errors, Field } from '@/features/identity/admin-controls';
import { useCurrentUrl } from '@/hooks/use-current-url';
import {
    history,
    index,
    reconciliation,
    reservations,
} from '@/routes/inventory';
import { index as transfers } from '@/routes/inventory/transfers';

export type ProductOption = { id: number; sku: string; name: string };
export type LocationOption = {
    id: number;
    code: string;
    name: string;
    warehouse: { code: string };
};

export const productOptions = (products: ProductOption[]) =>
    products.map(({ id, sku, name }) => ({
        value: String(id),
        label: `${sku} · ${name}`,
    }));

export const locationOptions = (locations: LocationOption[]) =>
    locations.map(({ id, code, warehouse }) => ({
        value: String(id),
        label: `${warehouse.code} / ${code}`,
    }));

export function quantity(value: string) {
    return value.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
}

const sections = [
    { label: 'Balances', href: index() },
    { label: 'Movement history', href: history() },
    { label: 'Transfers', href: transfers() },
    { label: 'Reservations', href: reservations() },
    { label: 'Reconciliation', href: reconciliation() },
];

export function InventoryFrame({
    title,
    action,
    children,
}: {
    title: string;
    action?: ReactNode;
    children: ReactNode;
}) {
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title={title} />
            <header className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-semibold">{title}</h1>
                    {action}
                </div>
                <nav
                    aria-label="Inventory sections"
                    className="flex flex-wrap gap-2"
                >
                    {sections.map(({ label, href }) => {
                        const selected =
                            label === 'Transfers'
                                ? isCurrentOrParentUrl(href)
                                : isCurrentUrl(href);
                        return (
                            <Button
                                key={label}
                                asChild
                                size="sm"
                                variant={selected ? 'default' : 'outline'}
                            >
                                <Link
                                    href={href}
                                    aria-current={selected ? 'page' : undefined}
                                >
                                    {label}
                                </Link>
                            </Button>
                        );
                    })}
                </nav>
            </header>
            {children}
        </div>
    );
}

export function OperationForm({
    action,
    errorBag,
    submit,
    disabled = false,
    confirmation,
    children,
}: {
    action: { url: string; method: 'post' };
    errorBag?: string;
    submit: string;
    disabled?: boolean;
    confirmation?: string;
    children?: ReactNode;
}) {
    const [key, setKey] = useState(() => crypto.randomUUID());

    return (
        <Form
            action={action}
            errorBag={errorBag}
            resetOnSuccess
            disableWhileProcessing
            onSuccess={() => setKey(crypto.randomUUID())}
            onBefore={() => !confirmation || window.confirm(confirmation)}
            options={{ preserveScroll: true }}
            className="space-y-4 rounded-lg border bg-card p-4 sm:p-6"
        >
            {({ errors, processing }) => (
                <>
                    <input type="hidden" name="operation_key" value={key} />
                    {children}
                    <Errors errors={errors} />
                    <Button type="submit" disabled={processing || disabled}>
                        {submit}
                    </Button>
                </>
            )}
        </Form>
    );
}

export function PostingFields({
    quantityLabel = 'Quantity',
    reason = true,
}: {
    quantityLabel?: string;
    reason?: boolean;
}) {
    return (
        <div className="grid gap-4 sm:grid-cols-2">
            <Field
                label={quantityLabel}
                name="quantity"
                inputMode="decimal"
                maxLength={22}
                required
            />
            {reason && (
                <Field label="Reason" name="reason" maxLength={500} required />
            )}
        </div>
    );
}

export function InventoryTable({
    headings,
    children,
    empty,
}: {
    headings: string[];
    children: ReactNode;
    empty?: string;
}) {
    if (empty) {
        return <p className="p-4 text-sm text-muted-foreground">{empty}</p>;
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/50">
                    <tr>
                        {headings.map((label) => (
                            <th
                                key={label}
                                scope="col"
                                className="p-3 font-medium"
                            >
                                {label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y [&_td]:p-3">{children}</tbody>
            </table>
        </div>
    );
}
