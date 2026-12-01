import { useState } from 'react';
import { BackButton } from '@/components/back-button';
import { DatePicker } from '@/components/date-picker';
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
import { index, reservations, store } from '@/routes/inventory';

const operations = {
    receive: 'Receive stock',
    dispatch: 'Dispatch stock',
    adjust: 'Adjust stock',
    reserve: 'Reserve stock',
};

type StockAction = keyof typeof operations;

export default function Posting({
    products,
    locations,
    actions,
    kind,
    count,
    today,
}: {
    products: ProductOption[];
    locations: LocationOption[];
    actions: StockAction[];
    kind: StockAction | null;
    count: {
        product_id: number;
        location_id: number;
        revision: number;
        on_hand: string;
        reserved: string;
        sku: string;
        warehouse_code: string;
        warehouse_id: number;
        unit_code: string;
        maximum: string | null;
        location_code: string;
    } | null;
    today: string;
}) {
    const [selected, setSelected] = useState<StockAction | undefined>(
        actions[0],
    );
    const [date, setDate] = useState(today);
    const action = kind ?? selected;
    const hasChoices = products.length > 0 && locations.length > 0;
    const submit = count
        ? 'Post count'
        : action
          ? operations[action]
          : 'Post stock';

    return (
        <InventoryFrame
            title={
                count ? 'Count stock' : kind ? operations[kind] : 'Post stock'
            }
            action={
                <BackButton
                    href={
                        count
                            ? index({
                                  query: { warehouse: count.warehouse_id },
                              })
                            : kind === 'reserve'
                              ? reservations()
                              : index()
                    }
                />
            }
        >
            <OperationForm
                action={store()}
                submit={submit}
                disabled={!count && (!action || !hasChoices)}
                confirmation="Review the stock date, location, and quantity before posting."
            >
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="w-full max-w-64">
                        <DatePicker
                            label="Stock date"
                            name="effective_date"
                            value={date}
                            onChange={setDate}
                            max={today}
                        />
                    </div>
                    {!count &&
                        (kind ? (
                            <input type="hidden" name="kind" value={kind} />
                        ) : (
                            <FilterSelect
                                name="kind"
                                label="Action"
                                value={selected}
                                onValueChange={(value) =>
                                    setSelected(value as StockAction)
                                }
                                options={actions.map((value) => ({
                                    value,
                                    label: operations[value],
                                }))}
                            />
                        ))}
                </div>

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
                    <PostingFields
                        quantityLabel={
                            count
                                ? 'Counted quantity'
                                : action === 'adjust'
                                  ? 'Quantity change (+ or −)'
                                  : 'Quantity'
                        }
                    />
                    {count && (
                        <div className="max-w-sm space-y-2">
                            <Field
                                name="maximum"
                                label="Warehouse maximum (optional)"
                                inputMode="decimal"
                                maxLength={22}
                                placeholder={
                                    count.maximum
                                        ? quantity(count.maximum)
                                        : 'No maximum set'
                                }
                            />
                            <p className="text-sm text-muted-foreground">
                                Enter a new maximum for {count.sku} across this
                                warehouse in {count.unit_code}. Leave blank to
                                keep the current setting.
                            </p>
                        </div>
                    )}
                </section>
            </OperationForm>
        </InventoryFrame>
    );
}
