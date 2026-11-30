import { Form, Head } from '@inertiajs/react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Errors, Field } from '@/features/identity/admin-controls';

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

export function InventoryFrame({
    title,
    description,
    action,
    children,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title={title} />
            <header className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl space-y-1.5">
                    <h1 className="text-2xl font-semibold tracking-tight">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-sm leading-relaxed text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
                {action}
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
        return (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                {empty}
            </p>
        );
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
                <tbody className="divide-y [&_td]:p-3 [&_td]:align-top">
                    {children}
                </tbody>
            </table>
        </div>
    );
}
