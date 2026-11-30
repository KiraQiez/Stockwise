import { Form, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import {
    Errors,
    Field,
    FilterSelect,
    Pages,
} from '@/features/identity/admin-controls';
import type { Page } from '@/features/identity/admin-controls';
import {
    InventoryFrame,
    InventoryTable,
    productOptions,
    quantity,
} from '@/features/inventory/controls';
import type { ProductOption } from '@/features/inventory/controls';
import { history, threshold } from '@/routes/inventory';

type Discrepancy = {
    product_id: number;
    location_id: number;
    sku: string;
    warehouse_code: string;
    code: string;
    is_transit: boolean;
    on_hand: string;
    reserved: string;
    ledger_on_hand: string;
    ledger_reserved: string;
    reservation_total: string;
    transit_outstanding: string;
};
type Threshold = {
    id: number;
    sku: string;
    warehouse_code: string | null;
    minimum: string;
    available: string;
    is_low: boolean;
};

export default function Reconciliation({
    discrepancies,
    thresholds,
    canThreshold,
    products,
    warehouses,
}: {
    discrepancies: { total: number; rows: Discrepancy[] };
    thresholds: Page<Threshold>;
    canThreshold: boolean;
    products: ProductOption[];
    warehouses: { id: number; code: string; name: string }[];
}) {
    return (
        <InventoryFrame title="Reconciliation">
            <section className="overflow-hidden rounded-lg border bg-card">
                <header className="space-y-1 border-b p-4">
                    <h2 className="font-semibold">Balance discrepancies</h2>
                    <p className="text-sm text-muted-foreground">
                        {discrepancies.total
                            ? `Showing ${discrepancies.rows.length} of ${discrepancies.total} discrepancies.`
                            : 'Balances match the ledger, reservations and outstanding transfers.'}
                    </p>
                </header>
                {!!discrepancies.total && (
                    <InventoryTable
                        headings={[
                            'Stock',
                            'On hand / ledger',
                            'Reserved / ledger',
                            'Open reservations',
                            'Outstanding in transit',
                            'History',
                        ]}
                    >
                        {discrepancies.rows.map((row) => (
                            <tr key={`${row.product_id}:${row.location_id}`}>
                                <td>
                                    <p>{row.sku}</p>
                                    <p className="whitespace-nowrap text-muted-foreground">
                                        {row.warehouse_code} / {row.code}
                                    </p>
                                </td>
                                <td>
                                    {quantity(row.on_hand)} /{' '}
                                    {quantity(row.ledger_on_hand)}
                                </td>
                                <td>
                                    {quantity(row.reserved)} /{' '}
                                    {quantity(row.ledger_reserved)}
                                </td>
                                <td>{quantity(row.reservation_total)}</td>
                                <td>
                                    {row.is_transit
                                        ? quantity(row.transit_outstanding)
                                        : '—'}
                                </td>
                                <td>
                                    <Button asChild variant="outline" size="sm">
                                        <Link
                                            href={history({
                                                query: {
                                                    product: row.product_id,
                                                    location: row.location_id,
                                                },
                                            })}
                                        >
                                            View movements
                                        </Link>
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </InventoryTable>
                )}
            </section>
            <section className="overflow-hidden rounded-lg border bg-card">
                <header className="border-b p-4">
                    <h2 className="font-semibold">Low-stock thresholds</h2>
                </header>
                {canThreshold && (
                    <Form
                        action={threshold()}
                        resetOnSuccess
                        className="space-y-4 border-b p-4"
                        disableWhileProcessing
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="grid gap-4 lg:grid-cols-3">
                                    <FilterSelect
                                        name="product_id"
                                        label="Product"
                                        placeholder="Select a product"
                                        options={productOptions(products)}
                                    />
                                    <FilterSelect
                                        name="warehouse_id"
                                        label="Scope"
                                        defaultValue="all"
                                        options={[
                                            {
                                                value: 'all',
                                                label: 'All warehouses',
                                            },
                                            ...warehouses.map((w) => ({
                                                value: String(w.id),
                                                label: `${w.code} · ${w.name}`,
                                            })),
                                        ]}
                                    />
                                    <Field
                                        name="minimum"
                                        label="Minimum available"
                                        inputMode="decimal"
                                        maxLength={22}
                                        required
                                    />
                                </div>
                                <Errors errors={errors} />
                                <Button type="submit" disabled={processing}>
                                    Save threshold
                                </Button>
                            </>
                        )}
                    </Form>
                )}
                <InventoryTable
                    headings={[
                        'Product',
                        'Scope',
                        'Minimum',
                        'Available',
                        'Status',
                    ]}
                    empty={
                        !thresholds.data.length
                            ? 'No thresholds configured.'
                            : undefined
                    }
                >
                    {thresholds.data.map((row) => (
                        <tr key={row.id}>
                            <td>{row.sku}</td>
                            <td>{row.warehouse_code ?? 'All warehouses'}</td>
                            <td>{quantity(row.minimum)}</td>
                            <td>{quantity(row.available)}</td>
                            <td
                                className={
                                    row.is_low
                                        ? 'font-medium text-amber-800 dark:text-amber-300'
                                        : ''
                                }
                            >
                                {row.is_low
                                    ? 'Below minimum'
                                    : 'At or above minimum'}
                            </td>
                        </tr>
                    ))}
                </InventoryTable>
                <Pages page={thresholds} />
            </section>
        </InventoryFrame>
    );
}
