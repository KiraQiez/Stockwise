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
    const outcomes = [
        {
            value: 'receive',
            label: 'Receive at destination',
            allowed: canReceive,
        },
        { value: 'return', label: 'Return to source', allowed: canTransfer },
        { value: 'loss', label: 'Write off loss', allowed: canWriteOff },
    ].filter(({ allowed }) => allowed);
    const [kind, setKind] = useState(outcomes[0]?.value ?? '');
    const pending = items.filter((item) => quantity(item.outstanding) !== '0');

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
                            {transfer.status.replaceAll('_', ' ')}
                        </dd>
                    </div>
                </dl>
                <InventoryTable
                    headings={[
                        'Product',
                        'Quantity',
                        'UOM',
                        'Received',
                        'Returned',
                        'Lost',
                        'Outstanding',
                    ]}
                >
                    {items.map((item) => (
                        <tr key={item.id}>
                            <td>
                                {item.sku} · {item.name}
                            </td>
                            <td>{quantity(item.quantity)}</td>
                            <td>{item.uom}</td>
                            <td>{quantity(item.received)}</td>
                            <td>{quantity(item.returned)}</td>
                            <td>{quantity(item.lost)}</td>
                            <td>
                                {transfer.status === 'cancelled'
                                    ? '—'
                                    : quantity(item.outstanding)}
                            </td>
                        </tr>
                    ))}
                </InventoryTable>
            </section>
            {transfer.status === 'draft' && canTransfer && (
                <div className="grid gap-4 md:grid-cols-2">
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
                </div>
            )}
            {transfer.status === 'in_transit' &&
                outcomes.length > 0 &&
                pending.length > 0 && (
                    <OperationForm
                        action={post(transfer.id)}
                        submit="Post transfer update"
                        confirmation="Apply this quantity to the selected transfer line?"
                    >
                        <div className="grid gap-4 sm:grid-cols-2">
                            <FilterSelect
                                name="kind"
                                label="Operation"
                                defaultValue={kind}
                                onValueChange={setKind}
                                options={outcomes}
                            />
                            <FilterSelect
                                name="product_id"
                                label="Transfer product"
                                placeholder="Select a product"
                                options={pending.map((item) => ({
                                    value: String(item.product_id),
                                    label: `${item.sku} · ${quantity(item.outstanding)} ${item.uom} outstanding`,
                                }))}
                            />
                        </div>
                        <PostingFields reason={kind !== 'receive'} />
                    </OperationForm>
                )}
        </InventoryFrame>
    );
}
