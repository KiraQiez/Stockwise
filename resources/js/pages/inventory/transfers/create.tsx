import { Link, usePage } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { DatePicker } from '@/components/date-picker';
import { Button } from '@/components/ui/button';
import { Field, FilterSelect } from '@/features/identity/admin-controls';
import {
    InventoryFrame,
    locationOptions,
    OperationForm,
    productOptions,
} from '@/features/inventory/controls';
import type {
    LocationOption,
    ProductOption,
} from '@/features/inventory/controls';
import { index, store } from '@/routes/inventory/transfers';

type TransferProduct = ProductOption & { unit: { code: string } };
type TransferLine = { id: number; productId: string };

export default function CreateTransfer({
    products,
    locations,
    today,
}: {
    products: TransferProduct[];
    locations: LocationOption[];
    today: string;
}) {
    const { user } = usePage().props.auth;
    const [date, setDate] = useState(today);
    const [lines, setLines] = useState<TransferLine[]>([
        { id: 0, productId: '' },
    ]);
    const nextLine = useRef(1);
    const productChoices = productOptions(products);
    const locationChoices = locationOptions(locations);
    const unitByProduct = new Map(
        products.map((product) => [String(product.id), product.unit.code]),
    );
    const selected = new Set(
        lines.map((line) => line.productId).filter(Boolean),
    );
    const hasRequiredRecords = products.length > 0 && locations.length >= 2;

    return (
        <InventoryFrame
            title="Create transfer"
            action={
                <Button asChild variant="outline">
                    <Link href={index()}>Back to transfers</Link>
                </Button>
            }
        >
            <OperationForm
                action={store()}
                submit="Create draft"
                disabled={!hasRequiredRecords}
            >
                <section className="space-y-3">
                    <h2 className="font-semibold">Details</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Full name" value={user.name} readOnly />
                        <DatePicker
                            label="Date"
                            name="effective_date"
                            value={date}
                            onChange={setDate}
                            max={today}
                        />
                    </div>
                </section>

                <section className="space-y-3 border-t pt-4">
                    <h2 className="font-semibold">Locations</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FilterSelect
                            name="source"
                            label="Source location"
                            placeholder="Select where stock leaves"
                            options={locationChoices}
                        />
                        <FilterSelect
                            name="destination"
                            label="Destination location"
                            placeholder="Select where stock arrives"
                            options={locationChoices}
                        />
                    </div>
                    {!hasRequiredRecords && (
                        <p className="text-sm text-muted-foreground">
                            A transfer needs an active product and two physical
                            locations.
                        </p>
                    )}
                </section>

                <section className="space-y-3 border-t pt-4">
                    <h2 className="font-semibold">Reason</h2>
                    <Field
                        name="reason"
                        label="Transfer reason"
                        placeholder="Why is stock being moved?"
                        maxLength={500}
                        required
                    />
                </section>

                <section className="space-y-3 border-t pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-semibold">Products</h2>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={lines.length >= products.length}
                            onClick={() => {
                                const id = nextLine.current++;
                                setLines((current) => [
                                    ...current,
                                    { id, productId: '' },
                                ]);
                            }}
                        >
                            <Plus aria-hidden="true" />
                            Add product
                        </Button>
                    </div>
                    {lines.map((line, index) => (
                        <fieldset
                            key={line.id}
                            className="grid items-end gap-3 rounded-lg border bg-muted/25 p-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
                        >
                            <legend className="px-1 text-xs font-medium text-muted-foreground">
                                Product {index + 1}
                            </legend>
                            <FilterSelect
                                name={`items[${index}][product_id]`}
                                label="Product"
                                placeholder="Select a product"
                                value={line.productId}
                                onValueChange={(productId) =>
                                    setLines((current) =>
                                        current.map((item) =>
                                            item.id === line.id
                                                ? { ...item, productId }
                                                : item,
                                        ),
                                    )
                                }
                                options={productChoices.filter(
                                    (choice) =>
                                        choice.value === line.productId ||
                                        !selected.has(choice.value),
                                )}
                            />
                            <Field
                                name={`items[${index}][quantity]`}
                                label="Quantity"
                                inputMode="decimal"
                                maxLength={22}
                                required
                            />
                            <Field
                                label="UOM"
                                value={unitByProduct.get(line.productId) ?? ''}
                                placeholder="Base unit"
                                readOnly
                            />
                            <Button
                                type="button"
                                variant="outline"
                                aria-label={`Remove product ${index + 1}`}
                                disabled={lines.length === 1}
                                onClick={() =>
                                    setLines((current) =>
                                        current.filter(
                                            ({ id }) => id !== line.id,
                                        ),
                                    )
                                }
                            >
                                <Trash2 aria-hidden="true" />
                                <span className="sm:sr-only">Remove</span>
                            </Button>
                        </fieldset>
                    ))}
                </section>
            </OperationForm>
        </InventoryFrame>
    );
}
