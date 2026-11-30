import { Link } from '@inertiajs/react';
import { useRef, useState } from 'react';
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

export default function CreateTransfer({
    products,
    locations,
}: {
    products: ProductOption[];
    locations: LocationOption[];
}) {
    const [lines, setLines] = useState([0]);
    const nextLine = useRef(1);

    return (
        <InventoryFrame
            title="Create transfer"
            action={
                <Button asChild variant="outline">
                    <Link href={index()}>Back to transfers</Link>
                </Button>
            }
        >
            <OperationForm action={store()} submit="Create draft">
                <div className="grid gap-4 sm:grid-cols-2">
                    <FilterSelect
                        name="source"
                        label="Source location"
                        placeholder="Select a location"
                        options={locationOptions(locations)}
                    />
                    <FilterSelect
                        name="destination"
                        label="Destination location"
                        placeholder="Select a location"
                        options={locationOptions(locations)}
                    />
                </div>
                <section className="space-y-4 border-t pt-4">
                    <h2 className="font-semibold">Products</h2>
                    {lines.map((line, index) => (
                        <div
                            key={line}
                            className="grid items-end gap-3 rounded-lg border bg-muted/25 p-3 sm:grid-cols-[2fr_1fr_auto]"
                        >
                            <FilterSelect
                                name={`items[${index}][product_id]`}
                                label="Product"
                                placeholder="Select a product"
                                options={productOptions(products)}
                            />
                            <Field
                                name={`items[${index}][quantity]`}
                                label="Quantity"
                                inputMode="decimal"
                                maxLength={22}
                                required
                            />
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={lines.length === 1}
                                onClick={() =>
                                    setLines(lines.filter((id) => id !== line))
                                }
                            >
                                Remove
                            </Button>
                        </div>
                    ))}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={lines.length >= 50}
                        onClick={() => {
                            const id = nextLine.current++;
                            setLines([...lines, id]);
                        }}
                    >
                        Add product
                    </Button>
                </section>
            </OperationForm>
        </InventoryFrame>
    );
}
