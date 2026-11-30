import { Form, Link } from '@inertiajs/react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
import { history, index, threshold } from '@/routes/inventory';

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
    const hasDiscrepancies = discrepancies.total > 0;
    const CheckIcon = hasDiscrepancies ? CircleAlert : CircleCheck;

    return (
        <InventoryFrame
            title="Stock checks"
            action={
                <Button asChild variant="outline">
                    <Link href={index()}>Back to balances</Link>
                </Button>
            }
            description="Check whether current stock balances agree with the ledger, open reservations, and transfers still in transit. Open the ledger for a flagged item to investigate where the numbers diverged."
        >
            <section className="overflow-hidden rounded-lg border bg-card">
                <header className="flex items-start gap-3 p-4 sm:p-5">
                    <CheckIcon
                        aria-hidden="true"
                        className={
                            hasDiscrepancies
                                ? 'mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300'
                                : 'mt-0.5 size-5 shrink-0 text-emerald-700 dark:text-emerald-400'
                        }
                    />
                    <div className="space-y-1">
                        <h2 className="font-semibold">
                            {hasDiscrepancies
                                ? 'Stock balances need review'
                                : 'Stock balances match'}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            {hasDiscrepancies
                                ? `Showing ${discrepancies.rows.length} of ${discrepancies.total} discrepancies.`
                                : 'No discrepancies found between balances and stock records.'}
                        </p>
                    </div>
                </header>
                {hasDiscrepancies && (
                    <InventoryTable
                        headings={[
                            'Stock',
                            'On hand / ledger',
                            'Reserved / ledger',
                            'Open reservations',
                            'Outstanding in transit',
                            'Ledger',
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
                                <td className="tabular-nums">
                                    {quantity(row.on_hand)} /{' '}
                                    {quantity(row.ledger_on_hand)}
                                </td>
                                <td className="tabular-nums">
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
                                            View ledger
                                        </Link>
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </InventoryTable>
                )}
            </section>
            <section className="overflow-hidden rounded-lg border bg-card">
                <header className="space-y-1 border-b p-4 sm:p-5">
                    <h2 className="font-semibold">Low-stock thresholds</h2>
                    <p className="text-sm text-muted-foreground">
                        Set a minimum available quantity to flag products that
                        are running low.
                    </p>
                </header>
                {canThreshold && (
                    <Form
                        action={threshold()}
                        resetOnSuccess
                        className="space-y-4 border-b p-4 sm:p-5"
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
                                        label="Warehouse"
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
                        'Warehouse',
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
                            <td className="tabular-nums">
                                {quantity(row.minimum)}
                            </td>
                            <td className="tabular-nums">
                                {quantity(row.available)}
                            </td>
                            <td>
                                <Badge
                                    variant="outline"
                                    className={
                                        row.is_low
                                            ? 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                                            : undefined
                                    }
                                >
                                    {row.is_low
                                        ? 'Below minimum'
                                        : 'At or above minimum'}
                                </Badge>
                            </td>
                        </tr>
                    ))}
                </InventoryTable>
                <Pages page={thresholds} />
            </section>
        </InventoryFrame>
    );
}
