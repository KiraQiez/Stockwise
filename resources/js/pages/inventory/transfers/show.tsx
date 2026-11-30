import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FilterSelect } from '@/features/identity/admin-controls';
import {
    InventoryFrame,
    InventoryTable,
    OperationForm,
    PostingFields,
    quantity,
} from '@/features/inventory/controls';
import { TransferStatus } from '@/pages/inventory/transfers/index';
import type { Transfer } from '@/pages/inventory/transfers/index';
import { index, post } from '@/routes/inventory/transfers';

type Item = {
    id: number;
    product_id: number;
    sku: string;
    name: string;
    uom: string;
    quantity: string;
    received: string;
    returned: string;
    lost: string;
    outstanding: string;
};

export default function TransferDetail({
    transfer,
    items,
    canTransfer,
    canReceive,
    canWriteOff,
}: {
    transfer: Transfer;
    items: Item[];
    canTransfer: boolean;
    canReceive: boolean;
    canWriteOff: boolean;
}) {
    const exceptions = [
        { value: 'return', label: 'Return to source', allowed: canTransfer },
        { value: 'loss', label: 'Write off loss', allowed: canWriteOff },
    ].filter(({ allowed }) => allowed);
    const [exception, setException] = useState(exceptions[0]?.value ?? '');
    const pending = items.filter((item) => quantity(item.outstanding) !== '0');

    const productChoices = pending.map((item) => ({
        value: String(item.product_id),
        label: `${item.sku} · ${quantity(item.outstanding)} ${item.uom} outstanding`,
    }));

    return (
        <InventoryFrame
            title={`Transfer #${transfer.id}`}
            action={
                <Button asChild variant="outline">
                    <Link href={index()}>Back to transfers</Link>
                </Button>
            }
        >
            <section className="overflow-hidden rounded-lg border bg-card">
                <dl className="grid gap-4 border-b p-4 sm:grid-cols-3">
                    <div>
                        <dt className="text-sm text-muted-foreground">
                            Entered by
                        </dt>
                        <dd className="font-medium">{transfer.entered_by}</dd>
                    </div>
                    <div>
                        <dt className="text-sm text-muted-foreground">Date</dt>
                        <dd className="font-medium">
                            <time dateTime={transfer.transfer_date}>
                                {transfer.transfer_date}
                            </time>
                        </dd>
                    </div>
                    <div>
                        <dt className="text-sm text-muted-foreground">
                            Reason
                        </dt>
                        <dd className="font-medium wrap-anywhere">
                            {transfer.reason ?? '—'}
                        </dd>
                    </div>
                </dl>
                <dl className="grid gap-4 border-b p-4 sm:grid-cols-3">
                    <div>
                        <dt className="text-sm text-muted-foreground">
                            Source
                        </dt>
                        <dd className="font-medium">
                            {transfer.source_warehouse} / {transfer.source_code}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-sm text-muted-foreground">
                            Destination
                        </dt>
                        <dd className="font-medium">
                            {transfer.destination_warehouse} /{' '}
                            {transfer.destination_code}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-sm text-muted-foreground">
                            Status
                        </dt>
                        <dd className="font-medium capitalize">
                            <TransferStatus status={transfer.status} />
                        </dd>
                    </div>
                </dl>
                <InventoryTable
                    headings={[
                        'Product',
                        'Requested',
                        'Received',
                        'Outstanding',
                    ]}
                >
                    {items.map((item) => (
                        <tr key={item.id}>
                            <td>
                                {item.sku} · {item.name}
                            </td>
                            <td className="whitespace-nowrap tabular-nums">
                                {quantity(item.quantity)} {item.uom}
                            </td>
                            <td className="whitespace-nowrap tabular-nums">
                                {quantity(item.received)} {item.uom}
                                {quantity(item.returned) !== '0' && (
                                    <div className="text-muted-foreground">
                                        {quantity(item.returned)} {item.uom}{' '}
                                        returned
                                    </div>
                                )}
                                {quantity(item.lost) !== '0' && (
                                    <div className="text-muted-foreground">
                                        {quantity(item.lost)} {item.uom} written
                                        off
                                    </div>
                                )}
                            </td>
                            <td className="font-medium whitespace-nowrap tabular-nums">
                                {transfer.status === 'cancelled'
                                    ? '—'
                                    : `${quantity(item.outstanding)} ${item.uom}`}
                            </td>
                        </tr>
                    ))}
                </InventoryTable>
            </section>
            {transfer.status === 'draft' && canTransfer && (
                <div className="space-y-3">
                    <OperationForm
                        action={post(transfer.id)}
                        errorBag="dispatch-transfer"
                        submit="Dispatch transfer"
                        confirmation="Dispatch all listed quantities to transit?"
                    >
                        <input type="hidden" name="kind" value="dispatch" />
                        <p className="text-sm text-muted-foreground">
                            Dispatch moves the listed quantities into the source
                            warehouse’s transit location.
                        </p>
                    </OperationForm>
                    <details className="space-y-3">
                        <summary className="w-fit cursor-pointer font-medium">
                            Cancel draft
                        </summary>
                        <OperationForm
                            action={post(transfer.id)}
                            errorBag="cancel-transfer"
                            submit="Cancel draft"
                            confirmation="Cancel this draft transfer?"
                        >
                            <input type="hidden" name="kind" value="cancel" />
                            <Field
                                name="reason"
                                label="Cancellation reason"
                                maxLength={500}
                                required
                            />
                        </OperationForm>
                    </details>
                </div>
            )}
            {transfer.status === 'in_transit' && pending.length > 0 && (
                <>
                    {canReceive && (
                        <OperationForm
                            action={post(transfer.id)}
                            errorBag="receive-transfer"
                            submit="Receive stock"
                        >
                            <input type="hidden" name="kind" value="receive" />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <FilterSelect
                                    name="product_id"
                                    label="Product to receive"
                                    placeholder="Select a product"
                                    options={productChoices}
                                />
                                <Field
                                    name="quantity"
                                    label="Quantity received"
                                    inputMode="decimal"
                                    maxLength={22}
                                    required
                                />
                            </div>
                        </OperationForm>
                    )}
                    {exceptions.length > 0 && (
                        <details className="space-y-3">
                            <summary className="w-fit cursor-pointer font-medium">
                                Return or write off stock
                            </summary>
                            <OperationForm
                                action={post(transfer.id)}
                                errorBag="resolve-transfer"
                                submit={
                                    exception === 'return'
                                        ? 'Return stock'
                                        : 'Write off stock'
                                }
                                confirmation="Apply this quantity to the selected transfer line?"
                            >
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FilterSelect
                                        name="kind"
                                        label="Action"
                                        value={exception}
                                        onValueChange={setException}
                                        options={exceptions}
                                    />
                                    <FilterSelect
                                        name="product_id"
                                        label="Transfer product"
                                        placeholder="Select a product"
                                        options={productChoices}
                                    />
                                </div>
                                <PostingFields />
                            </OperationForm>
                        </details>
                    )}
                </>
            )}
        </InventoryFrame>
    );
}
