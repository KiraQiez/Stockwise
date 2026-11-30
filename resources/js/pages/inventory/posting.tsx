import { Link } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    Bookmark,
    SlidersHorizontal,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FilterSelect } from '@/features/identity/admin-controls';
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

const operations = {
    receive: {
        label: 'Receive',
        submit: 'Post receipt',
        icon: ArrowDownToLine,
    },
    dispatch: {
        label: 'Dispatch',
        submit: 'Post dispatch',
        icon: ArrowUpFromLine,
    },
    adjust: {
        label: 'Adjust',
        submit: 'Post adjustment',
        icon: SlidersHorizontal,
    },
    reserve: { label: 'Reserve', submit: 'Reserve stock', icon: Bookmark },
};

export default function Posting({
    products,
    locations,
    actions,
    count,
    today,
}: {
    products: ProductOption[];
    locations: LocationOption[];
    actions: (keyof typeof operations)[];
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
    today: string;
}) {
    const [action, setAction] = useState<keyof typeof operations | undefined>(
        actions[0],
    );
    const hasChoices = products.length > 0 && locations.length > 0;
    const submit = count
        ? 'Post count'
        : action
          ? operations[action].submit
          : 'Post stock';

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
                submit={submit}
                disabled={!count && (!action || !hasChoices)}
                confirmation="Review the stock date, location, and quantity before posting."
            >
                <section className="grid gap-5 lg:grid-cols-[2fr_1fr]">
                    {!count && (
                        <fieldset className="min-w-0">
                            <legend className="mb-3 font-semibold">
                                Operation
                            </legend>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {actions.map((kind) => {
                                    const { icon: Icon, label } =
                                        operations[kind];

                                    return (
                                        <label
                                            key={kind}
                                            className="relative min-w-0"
                                        >
                                            <input
                                                className="peer sr-only"
                                                type="radio"
                                                name="kind"
                                                value={kind}
                                                checked={action === kind}
                                                onChange={() => setAction(kind)}
                                                required
                                            />
                                            <span className="flex min-h-11 items-center justify-center gap-2 rounded-md border px-2 text-sm font-medium peer-checked:border-primary peer-checked:bg-muted peer-checked:text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring hover:bg-muted">
                                                <Icon
                                                    aria-hidden="true"
                                                    className="size-4 shrink-0"
                                                />
                                                {label}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        </fieldset>
                    )}
                    <div className={count ? 'max-w-60' : 'lg:pt-0'}>
                        <Field
                            label="Stock date"
                            name="effective_date"
                            type="date"
                            defaultValue={today}
                            max={today}
                            required
                        />
                    </div>
                </section>

                <section className="space-y-3 border-t pt-4">
                    <h2 className="font-semibold">Product and location</h2>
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
                                <p className="font-medium">
                                    {count.sku} · {count.warehouse_code} /{' '}
                                    {count.location_code}
                                </p>
                                <p className="mt-1 text-muted-foreground">
                                    On hand {quantity(count.on_hand)} · Reserved{' '}
                                    {quantity(count.reserved)}
                                </p>
                            </div>
                        </>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2">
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
                    {!count && !hasChoices && (
                        <p className="text-sm text-muted-foreground">
                            Create an active product and physical location
                            before posting stock.
                        </p>
                    )}
                </section>

                <section className="space-y-3 border-t pt-4">
                    <h2 className="font-semibold">Quantity and reason</h2>
                    <PostingFields
                        quantityLabel={
                            count
                                ? 'Counted quantity'
                                : action === 'adjust'
                                  ? 'Quantity change (+ or −)'
                                  : 'Quantity'
                        }
                    />
                </section>
            </OperationForm>
        </InventoryFrame>
    );
}
