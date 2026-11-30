import { Form, Link } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/date-picker';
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

type LedgerFilters = {
    product?: number;
    location?: number;
    from?: string;
    through?: string;
};

function LedgerDateFilters({ filters }: { filters: LedgerFilters }) {
    const [from, setFrom] = useState(filters.from ?? '');
    const [through, setThrough] = useState(filters.through ?? '');
    const invalidRange = Boolean(from && through && through < from);
    const hasAppliedDates = Boolean(filters.from || filters.through);

    return (
        <Form
            {...history.form()}
            className="space-y-3 rounded-lg border bg-card p-4 sm:p-5"
        >
            {({ errors, processing, clearErrors }) => (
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
                    <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
                        <fieldset className="grid w-full min-w-0 gap-3 sm:max-w-sm sm:grid-cols-2">
                            <legend className="sr-only">
                                Filter by stock date
                            </legend>
                            <DatePicker
                                label="Date From"
                                name="from"
                                value={from}
                                onChange={(date) => {
                                    setFrom(date);
                                    clearErrors('from', 'through');
                                }}
                                invalid={Boolean(errors.from)}
                            />
                            <DatePicker
                                label="Date To"
                                name="through"
                                value={through}
                                onChange={(date) => {
                                    setThrough(date);
                                    clearErrors('through');
                                }}
                                invalid={
                                    invalidRange || Boolean(errors.through)
                                }
                            />
                        </fieldset>
                        <div className="flex gap-2">
                            <Button
                                type="submit"
                                disabled={processing || invalidRange}
                                className="h-10"
                            >
                                Apply
                            </Button>
                            {hasAppliedDates ? (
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
                                        Clear
                                    </Link>
                                </Button>
                            ) : (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    className="h-10"
                                    disabled={processing || (!from && !through)}
                                    onClick={() => {
                                        setFrom('');
                                        setThrough('');
                                        clearErrors();
                                    }}
                                >
                                    Clear
                                </Button>
                            )}
                        </div>
                    </div>
                    <Errors
                        errors={
                            invalidRange
                                ? {
                                      through:
                                          'Date To must be on or after Date From.',
                                  }
                                : errors
                        }
                    />
                </>
            )}
        </Form>
    );
}

export default function History({
    movements,
    canCorrect,
    filters,
}: {
    movements: Page<Movement>;
    canCorrect: boolean;
    filters: LedgerFilters;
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
            <LedgerDateFilters
                key={JSON.stringify([
                    filters.product,
                    filters.location,
                    filters.from,
                    filters.through,
                ])}
                filters={filters}
            />
            <div className="overflow-hidden rounded-lg border bg-card">
                <InventoryTable
                    headings={[
                        'Date',
                        'Movement',
                        'Product and location',
                        'On-hand change',
                        'Reserved change',
                        'Details',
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
                            <td className="min-w-32">
                                <details>
                                    <summary className="cursor-pointer font-medium">
                                        View details
                                    </summary>
                                    <div className="space-y-2 pt-2 text-sm">
                                        <p>Posted by {movement.actor_name}</p>
                                        <time
                                            dateTime={movement.posted_at}
                                            className="block text-xs text-muted-foreground"
                                        >
                                            {movement.posted_at}
                                        </time>
                                        {movement.reason && (
                                            <p className="max-w-xs text-muted-foreground">
                                                {movement.reason}
                                            </p>
                                        )}
                                        <p>Movement #{movement.id}</p>
                                        {movement.origin_type === 'transfer' &&
                                            movement.origin_id !== null && (
                                                <Link
                                                    className="underline"
                                                    href={show(
                                                        movement.origin_id,
                                                    )}
                                                >
                                                    Transfer #
                                                    {movement.origin_id}
                                                </Link>
                                            )}
                                        {movement.origin_type ===
                                            'reservation' &&
                                            movement.origin_id !== null && (
                                                <p>
                                                    Reservation #
                                                    {movement.origin_id}
                                                </p>
                                            )}
                                        {movement.corrects_movement_id !==
                                            null && (
                                            <p>
                                                Corrects #
                                                {movement.corrects_movement_id}
                                            </p>
                                        )}
                                        {movement.correction_id !== null && (
                                            <p>
                                                Corrected by #
                                                {movement.correction_id}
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
                                                        action={correct(
                                                            movement.id,
                                                        )}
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
                                    </div>
                                </details>
                            </td>
                        </tr>
                    ))}
                </InventoryTable>
                <Pages page={movements} />
            </div>
        </InventoryFrame>
    );
}
