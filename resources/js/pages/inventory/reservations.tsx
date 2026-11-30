import { Link } from '@inertiajs/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FilterSelect, Pages } from '@/features/identity/admin-controls';
import type { Page } from '@/features/identity/admin-controls';
import {
    InventoryFrame,
    InventoryTable,
    OperationForm,
    PostingFields,
    quantity,
} from '@/features/inventory/controls';
import { index, posting, resolveReservation } from '@/routes/inventory';

type Reservation = {
    id: number;
    remaining: string;
    sku: string;
    location_code: string;
    warehouse_code: string;
    reason: string;
};

export default function Reservations({
    reservations,
    canManage,
}: {
    reservations: Page<Reservation>;
    canManage: boolean;
}) {
    return (
        <InventoryFrame
            title="Reservations"
            description="Set stock aside for a future shipment. Reserved units stay on hand at their location and are excluded from available stock."
            action={
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline">
                        <Link href={index()}>Back to balances</Link>
                    </Button>
                    {canManage && (
                        <Button asChild>
                            <Link
                                href={posting({ query: { kind: 'reserve' } })}
                            >
                                Reserve stock
                            </Link>
                        </Button>
                    )}
                </div>
            }
        >
            <section className="overflow-hidden rounded-lg border bg-card">
                <header className="space-y-1 border-b px-4 py-4 sm:px-5">
                    <h2 className="font-semibold">Reservation activity</h2>
                    <p className="text-sm text-muted-foreground">
                        Release units to make them available again, or dispatch
                        them when they leave the warehouse.
                    </p>
                </header>
                <InventoryTable
                    headings={[
                        'Reservation',
                        'Product',
                        'Location',
                        'Still reserved',
                        ...(canManage ? ['Actions'] : []),
                    ]}
                    empty={
                        !reservations.data.length
                            ? canManage
                                ? 'No reservations yet. Use Reserve stock to set units aside.'
                                : 'No stock reservations have been recorded.'
                            : undefined
                    }
                >
                    {reservations.data.map((row) => {
                        const remaining = quantity(row.remaining);
                        const resolved = remaining === '0';

                        return (
                            <tr key={row.id}>
                                <td>
                                    <p className="font-medium">#{row.id}</p>
                                    <div className="text-muted-foreground">
                                        {row.reason}
                                    </div>
                                </td>
                                <td>{row.sku}</td>
                                <td className="whitespace-nowrap">
                                    {row.warehouse_code} / {row.location_code}
                                </td>
                                <td>
                                    <div className="flex items-center gap-2">
                                        <span className="font-medium tabular-nums">
                                            {remaining}
                                        </span>
                                        <Badge
                                            variant={
                                                resolved
                                                    ? 'outline'
                                                    : 'secondary'
                                            }
                                        >
                                            {resolved ? 'Closed' : 'On hold'}
                                        </Badge>
                                    </div>
                                </td>
                                {canManage && (
                                    <td>
                                        {resolved ? (
                                            '—'
                                        ) : (
                                            <details className="min-w-44">
                                                <summary className="w-fit cursor-pointer text-sm font-medium hover:underline">
                                                    Manage reservation
                                                </summary>
                                                <OperationForm
                                                    action={resolveReservation(
                                                        row.id,
                                                    )}
                                                    errorBag={`reservation-${row.id}`}
                                                    submit="Post reservation change"
                                                    confirmation="Apply this change to reserved stock?"
                                                >
                                                    <FilterSelect
                                                        name="kind"
                                                        label="Action"
                                                        defaultValue="release"
                                                        options={[
                                                            {
                                                                value: 'release',
                                                                label: 'Release reserved stock',
                                                            },
                                                            {
                                                                value: 'dispatch',
                                                                label: 'Dispatch reserved stock',
                                                            },
                                                        ]}
                                                    />
                                                    <PostingFields quantityLabel="Quantity to release or dispatch" />
                                                </OperationForm>
                                            </details>
                                        )}
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </InventoryTable>
                <Pages page={reservations} />
            </section>
        </InventoryFrame>
    );
}
