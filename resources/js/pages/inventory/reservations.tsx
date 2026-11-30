import { Link } from '@inertiajs/react';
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
import { posting, resolveReservation } from '@/routes/inventory';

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
            action={
                canManage && (
                    <Button asChild variant="outline">
                        <Link href={posting()}>Post stock</Link>
                    </Button>
                )
            }
        >
            <div className="overflow-hidden rounded-lg border bg-card">
                <InventoryTable
                    headings={[
                        'Reservation',
                        'Product',
                        'Location',
                        'Remaining',
                        'Actions',
                    ]}
                    empty={
                        !reservations.data.length
                            ? 'No reservations recorded.'
                            : undefined
                    }
                >
                    {reservations.data.map((row) => (
                        <tr key={row.id}>
                            <td>
                                #{row.id}
                                <div className="text-muted-foreground">
                                    {row.reason}
                                </div>
                            </td>
                            <td>{row.sku}</td>
                            <td className="whitespace-nowrap">
                                {row.warehouse_code} / {row.location_code}
                            </td>
                            <td className="tabular-nums">
                                {quantity(row.remaining)}
                            </td>
                            <td>
                                {canManage &&
                                    quantity(row.remaining) !== '0' && (
                                        <details className="min-w-36">
                                            <summary className="cursor-pointer">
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
                                                    label="Operation"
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
                                                <PostingFields />
                                            </OperationForm>
                                        </details>
                                    )}
                            </td>
                        </tr>
                    ))}
                </InventoryTable>
                <Pages page={reservations} />
            </div>
        </InventoryFrame>
    );
}
