import { Form, Link } from '@inertiajs/react';
import { CalendarRange } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Errors, Field, Pages } from '@/features/identity/admin-controls';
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
    effective_date: string;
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
    filters,
}: {
    movements: Page<Movement>;
    canCorrect: boolean;
    filters: {
        product?: number;
        location?: number;
        from?: string;
        through?: string;
    };
}) {
    return (
        <InventoryFrame
            title="Ledger"
            description="Trace each stock change to its operation, location, and the person who posted it."
            action={
                (filters.product || filters.location) && (
                    <Button asChild variant="outline">
                        <Link href={history()}>View full ledger</Link>
                    </Button>
                )
            }
        >
            <Form
                {...history.form()}
                key={`${filters.product ?? ''}/${filters.location ?? ''}/${filters.from ?? ''}/${filters.through ?? ''}`}
                className="space-y-4 rounded-lg border bg-card p-4 sm:p-5"
            >
                {({ errors, processing }) => (
                    <>
                        {filters.product && (
                            <input
                                type="hidden"
                                name="product"
                                value={filters.product}
                            />
                        )}
                        {filters.location && (
                            <input
                                type="hidden"
                                name="location"
                                value={filters.location}
                            />
                        )}
                        <div className="flex items-center gap-3">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground">
                                <CalendarRange
                                    aria-hidden="true"
                                    className="size-4"
                                />
                            </span>
                            <div>
                                <h2 className="text-sm font-semibold">
                                    Stock date range
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    Leave either date blank for an open-ended
                                    range.
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
                            <fieldset className="grid w-full min-w-0 gap-3 sm:max-w-sm sm:grid-cols-2">
                                <legend className="sr-only">
                                    Stock date range
                                </legend>
                                <Field
                                    label="Date From"
                                    name="from"
                                    type="date"
                                    defaultValue={filters.from}
                                    aria-invalid={Boolean(errors.from)}
                                    className="h-10 bg-background tabular-nums scheme-light dark:scheme-dark"
                                />
                                <Field
                                    label="Date To"
                                    name="through"
                                    type="date"
                                    defaultValue={filters.through}
                                    aria-invalid={Boolean(errors.through)}
                                    className="h-10 bg-background tabular-nums scheme-light dark:scheme-dark"
                                />
                            </fieldset>
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="h-10"
                                >
                                    Apply dates
                                </Button>
                                {(filters.from || filters.through) && (
                                    <Button
                                        asChild
                                        variant="ghost"
                                        className="h-10"
                                    >
                                        <Link
                                            href={history({
                                                query: {
                                                    product: filters.product,
                                                    location: filters.location,
                                                },
                                            })}
                                        >
                                            Clear dates
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        </div>
                        <Errors errors={errors} />
                    </>
                )}
            </Form>
            <div className="overflow-hidden rounded-lg border bg-card">
                <InventoryTable
                    headings={[
                        'Stock date',
                        'Operation',
                        'Stock',
                        'On-hand change',
                        'Reserved change',
                        'Posted by',
                        'Traceability',
                    ]}
                    empty={
                        !movements.data.length
                            ? 'No stock changes match this view.'
                            : undefined
                    }
                >
                    {movements.data.map((movement) => (
                        <tr key={movement.id}>
                            <td className="whitespace-nowrap">
                                <time dateTime={movement.effective_date}>
                                    {movement.effective_date}
                                </time>
                            </td>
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
