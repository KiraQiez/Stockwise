import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FilterSelect } from '@/features/identity/admin-controls';
import {
    InventoryFrame,
    locationOptions,
    OperationForm,
    PostingFields,
    productOptions,
    quantity,
} from '@/features/inventory/controls';
import type {
    LocationOption,
    ProductOption,
} from '@/features/inventory/controls';
import { index, store } from '@/routes/inventory';

const labels = {
    receive: 'Receive stock',
    dispatch: 'Dispatch stock',
    adjust: 'Adjust stock',
    reserve: 'Reserve stock',
};

export default function Posting({
    products,
    locations,
    actions,
    count,
}: {
    products: ProductOption[];
    locations: LocationOption[];
    actions: (keyof typeof labels)[];
    count: {
        product_id: number;
        location_id: number;
        revision: number;
        on_hand: string;
        reserved: string;
        sku: string;
        warehouse_code: string;
        location_code: string;
    } | null;
}) {
    const [action, setAction] = useState(actions[0] ?? '');
    return (
        <InventoryFrame
            title={count ? 'Post physical count' : 'Post stock'}
            action={
                <Button asChild variant="outline">
                    <Link href={index()}>Back to balances</Link>
                </Button>
            }
        >
            <OperationForm
                action={store()}
                submit={count ? 'Post count' : 'Post operation'}
                confirmation="Review the product, location and quantity before posting this stock operation."
            >
                {count ? (
                    <>
                        <input type="hidden" name="kind" value="count" />
                        <input
                            type="hidden"
                            name="product_id"
                            value={count.product_id}
                        />
                        <input
                            type="hidden"
                            name="location_id"
                            value={count.location_id}
                        />
                        <input
                            type="hidden"
                            name="revision"
                            value={count.revision}
                        />
                        <div className="rounded-lg border bg-muted/50 p-4 text-sm">
                            <p className="font-semibold">
                                {count.sku} · {count.warehouse_code} /{' '}
                                {count.location_code}
                            </p>
                            <p className="mt-1 text-muted-foreground">
                                On hand {quantity(count.on_hand)} · Reserved{' '}
                                {quantity(count.reserved)} · Revision{' '}
                                {count.revision}
                            </p>
                        </div>
                    </>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-3">
                        <FilterSelect
                            name="kind"
                            label="Operation"
                            defaultValue={action}
                            onValueChange={(value) =>
                                setAction(value as keyof typeof labels)
                            }
                            options={actions.map((value) => ({
                                value,
                                label: labels[value],
                            }))}
                        />
                        <FilterSelect
                            name="product_id"
                            label="Product"
                            placeholder="Select a product"
                            options={productOptions(products)}
                        />
                        <FilterSelect
                            name="location_id"
                            label="Location"
                            placeholder="Select a location"
                            options={locationOptions(locations)}
                        />
                    </div>
                )}
                <PostingFields
                    quantityLabel={
                        count
                            ? 'Counted quantity'
                            : action === 'adjust'
                              ? 'Quantity change (+ or −)'
                              : 'Quantity'
                    }
                />
                {!count && (!products.length || !locations.length) && (
                    <p className="text-sm text-muted-foreground">
                        Create an active product and physical location before
                        posting stock.
                    </p>
                )}
            </OperationForm>
        </InventoryFrame>
    );
}
