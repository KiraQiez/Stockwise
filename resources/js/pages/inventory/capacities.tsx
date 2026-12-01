import { Link, useForm } from '@inertiajs/react';
import { Eye } from 'lucide-react';
import type { FormEvent } from 'react';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Errors,
    Field,
    Pages,
    TableFilters,
} from '@/features/identity/admin-controls';
import type { Page } from '@/features/identity/admin-controls';
import {
    InventoryFrame,
    InventoryTable,
    quantity,
} from '@/features/inventory/controls';
import { index } from '@/routes/inventory';
import { edit, update } from '@/routes/inventory/balances';

type Product = {
    id: number;
    sku: string;
    name: string;
    unit_code: string;
    maximum: string | null;
    on_hand: string;
};

export default function Capacities({
    warehouse,
    products,
    filters,
}: {
    warehouse: { id: number; name: string; code: string };
    products: Page<Product>;
    filters: { search?: string };
}) {
    const form = useForm<{ capacities: Record<string, string> }>({
        capacities: {},
    });
    const view = index({ query: { warehouse: warehouse.id } });

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (form.isDirty && !form.processing) {
            form.submit(update(warehouse.id), {
                preserveScroll: true,
                onSuccess: () => form.reset(),
            });
        }
    }

    return (
        <InventoryFrame
            title="Edit warehouse capacities"
            description={`${warehouse.code} · ${warehouse.name}`}
            action={
                <div className="flex items-center gap-2">
                    <BackButton href={index()} />
                    <Button asChild variant="outline">
                        <Link href={view}>
                            <Eye aria-hidden="true" /> View
                        </Link>
                    </Button>
                </div>
            }
        >
            <TableFilters
                action={edit.url(warehouse.id)}
                sorting={{ sort: 'sku', direction: 'asc' }}
                sortOptions={[]}
            >
                <Field
                    label="Search products"
                    name="search"
                    type="search"
                    placeholder="SKU or product name"
                    defaultValue={filters.search}
                />
            </TableFilters>
            <form
                onSubmit={save}
                className="overflow-hidden rounded-lg border bg-card"
            >
                <InventoryTable
                    headings={['Product', 'Current stock', 'Max capacity']}
                    empty={
                        !products.data.length
                            ? 'No active products match your search.'
                            : undefined
                    }
                >
                    {products.data.map((product) => {
                        const initial =
                            product.maximum === null
                                ? ''
                                : quantity(product.maximum);
                        const key = String(product.id);
                        const error = form.errors[`capacities.${key}`];

                        return (
                            <tr key={product.id}>
                                <td>
                                    <p className="font-medium">
                                        {product.name}
                                    </p>
                                    <p className="text-muted-foreground">
                                        {product.sku}
                                    </p>
                                </td>
                                <td className="whitespace-nowrap tabular-nums">
                                    {quantity(product.on_hand)}{' '}
                                    {product.unit_code}
                                </td>
                                <td>
                                    <div className="flex items-center gap-2">
                                        <Input
                                            aria-label={`Max capacity for ${product.sku}`}
                                            aria-invalid={Boolean(error)}
                                            aria-describedby={
                                                error
                                                    ? `capacity-error-${key}`
                                                    : undefined
                                            }
                                            className="w-28 tabular-nums"
                                            inputMode="decimal"
                                            maxLength={22}
                                            value={
                                                form.data.capacities[key] ??
                                                initial
                                            }
                                            placeholder="Not set"
                                            disabled={form.processing}
                                            onChange={(event) => {
                                                const value =
                                                    event.target.value;
                                                form.setData((data) => {
                                                    const capacities = {
                                                        ...data.capacities,
                                                    };
                                                    if (value === initial) {
                                                        delete capacities[key];
                                                    } else {
                                                        capacities[key] = value;
                                                    }
                                                    return { capacities };
                                                });
                                            }}
                                        />
                                        <span className="text-muted-foreground">
                                            {product.unit_code}
                                        </span>
                                    </div>
                                    {error && (
                                        <p
                                            id={`capacity-error-${key}`}
                                            className="mt-1 text-sm text-destructive"
                                        >
                                            {error}
                                        </p>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </InventoryTable>
                <div className="space-y-2 border-t p-4">
                    <Errors
                        errors={Object.fromEntries(
                            Object.entries(form.errors).filter(
                                ([key]) => !key.startsWith('capacities.'),
                            ),
                        )}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-muted-foreground">
                            Clear a maximum to remove it for this warehouse.
                        </p>
                        <Button
                            type="submit"
                            disabled={form.processing || !form.isDirty}
                        >
                            Save changes
                        </Button>
                    </div>
                </div>
                <Pages page={products} />
            </form>
        </InventoryFrame>
    );
}
