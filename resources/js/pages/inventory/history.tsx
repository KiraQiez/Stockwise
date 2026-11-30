import { Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Field, Pages } from '@/features/identity/admin-controls';
import type { Page } from '@/features/identity/admin-controls';
import {
    InventoryFrame,
    InventoryTable,
    OperationForm,
    quantity,
} from '@/features/inventory/controls';
import { correct, history } from '@/routes/inventory';
import { show } from '@/routes/inventory/transfers';

type Movement = {
    id: number;
    stock_operation_id: number;
    sku: string;
    warehouse_code: string;
    location_code: string;
    posted_at: string;
    on_hand_delta: string;
    reserved_delta: string;
    kind: string;
    reason: string | null;
    actor_name: string;
    origin_type: string;
    origin_id: number | null;
    corrects_movement_id: number | null;
    correction_id: number | null;
    correctable: boolean;
};

export default function History({
    movements,
    canCorrect,
    filtered,
}: {
    movements: Page<Movement>;
    canCorrect: boolean;
    filtered: boolean;
}) {
    return (
        <InventoryFrame
            title="Movement history"
            action={
                filtered && (
                    <Button asChild variant="outline">
                        <Link href={history()}>Show all movements</Link>
                    </Button>
                )
            }
        >
            <div className="overflow-hidden rounded-lg border bg-card">
                <InventoryTable
                    headings={[
                        'Operation',
                        'Stock',
                        'On-hand change',
                        'Reserved change',
                        'Posted by',
                        'Traceability',
                    ]}
                    empty={
                        !movements.data.length
                            ? 'No movements recorded.'
                            : undefined
                    }
                >
                    {movements.data.map((movement) => (
                        <tr key={movement.id}>
                            <td>
                                <p className="font-medium capitalize">
                                    {movement.kind.replaceAll('_', ' ')} #
                                    {movement.stock_operation_id}
                                </p>
                                {movement.reason && (
                                    <p className="max-w-xs text-muted-foreground">
                                        {movement.reason}
                                    </p>
                                )}
                            </td>
                            <td>
                                <p>{movement.sku}</p>
                                <p className="whitespace-nowrap text-muted-foreground">
                                    {movement.warehouse_code} /{' '}
                                    {movement.location_code}
                                </p>
                            </td>
                            <td className="tabular-nums">
                                {quantity(movement.on_hand_delta)}
                            </td>
                            <td className="tabular-nums">
                                {quantity(movement.reserved_delta)}
                            </td>
                            <td>
                                {movement.actor_name}
                                <br />
                                <time
                                    dateTime={movement.posted_at}
                                    className="text-xs whitespace-nowrap text-muted-foreground"
                                >
                                    {movement.posted_at}
                                </time>
                            </td>
                            <td className="min-w-36">
                                <p>Movement #{movement.id}</p>
                                {movement.origin_type === 'transfer' &&
                                    movement.origin_id !== null && (
                                        <Link
                                            className="underline"
                                            href={show(movement.origin_id)}
                                        >
                                            Transfer #{movement.origin_id}
                                        </Link>
                                    )}
                                {movement.origin_type === 'reservation' &&
                                    movement.origin_id !== null && (
                                        <p>Reservation #{movement.origin_id}</p>
                                    )}
                                {movement.corrects_movement_id !== null && (
                                    <p>
                                        Corrects #
                                        {movement.corrects_movement_id}
                                    </p>
                                )}
                                {movement.correction_id !== null && (
                                    <p>
                                        Corrected by #{movement.correction_id}
                                    </p>
                                )}
                                {canCorrect &&
                                    movement.correctable &&
                                    movement.correction_id === null &&
                                    [
                                        'receive',
                                        'dispatch',
                                        'adjust',
                                        'count',
                                    ].includes(movement.kind) && (
                                        <details>
                                            <summary className="cursor-pointer text-muted-foreground">
                                                Reverse movement
                                            </summary>
                                            <OperationForm
                                                action={correct(movement.id)}
                                                errorBag={`correct-${movement.id}`}
                                                submit="Post reversal"
                                                confirmation="Post a compensating movement for this entry?"
                                            >
                                                <Field
                                                    label="Reason"
                                                    name="reason"
                                                    maxLength={500}
                                                    required
                                                />
                                            </OperationForm>
                                        </details>
                                    )}
                            </td>
                        </tr>
                    ))}
                </InventoryTable>
                <Pages page={movements} />
            </div>
        </InventoryFrame>
    );
}
