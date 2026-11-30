import { Form, Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import {
    Errors,
    Field,
    FilterSelect,
} from '@/features/identity/admin-controls';
import {
    ArchiveRecord,
    RecordStatus,
} from '@/features/master-data/record-controls';
import { archive, index, store, update } from '@/routes/catalog/products';
import { index as references } from '@/routes/catalog/references';

type Product = {
    id: number;
    sku: string;
    name: string;
    description: string | null;
    category_id: number;
    unit_of_measure_id: number;
    reference_cost: string | null;
    price: string | null;
    archived_at: string | null;
};

export default function ProductEditor({
    product,
    categories,
    units,
    canSave,
    canArchive,
}: {
    product: Product | null;
    categories: { id: number; name: string }[];
    units: { id: number; code: string; name: string; precision: number }[];
    canSave: boolean;
    canArchive: boolean;
}) {
    const title = product
        ? canSave
            ? 'Edit product'
            : 'Product details'
        : 'Create product';
    const hasReferences = categories.length > 0 && units.length > 0;

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title={title} />
            <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold">{title}</h1>
                    {product && (
                        <RecordStatus archived={Boolean(product.archived_at)} />
                    )}
                </div>
                {product && (
                    <Button variant="outline" asChild>
                        <Link href={index()}>Back to catalog</Link>
                    </Button>
                )}
            </header>
            {!hasReferences && (
                <p className="rounded-lg border bg-muted p-4 text-sm">
                    Add a category and a base unit before creating a product.{' '}
                    <Link href={references()} className="underline">
                        Categories and units
                    </Link>
                </p>
            )}
            <Form
                key={product?.id ?? 'new'}
                action={product ? update(product.id) : store()}
                disableWhileProcessing
                className="overflow-hidden rounded-lg border bg-card"
            >
                {({ errors, processing }) => (
                    <>
                        <div className="grid divide-y lg:grid-cols-[3fr_2fr] lg:divide-x lg:divide-y-0">
                            <section className="min-w-0 space-y-5 p-4 sm:p-6">
                                <h2 className="font-semibold">
                                    Product details
                                </h2>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field
                                        name="sku"
                                        label="SKU"
                                        defaultValue={product?.sku}
                                        maxLength={64}
                                        required
                                        readOnly={!canSave}
                                    />
                                    <Field
                                        name="name"
                                        label="Name"
                                        defaultValue={product?.name}
                                        maxLength={255}
                                        required
                                        readOnly={!canSave}
                                    />
                                    <div className="sm:col-span-2">
                                        <Field
                                            name="description"
                                            label="Description"
                                            maxLength={2000}
                                            defaultValue={
                                                product?.description ?? ''
                                            }
                                            readOnly={!canSave}
                                        />
                                    </div>
                                </div>
                            </section>
                            <section className="min-w-0 space-y-5 bg-muted/25 p-4 sm:p-6">
                                <h2 className="font-semibold">
                                    Classification and pricing
                                </h2>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {canSave ? (
                                        <>
                                            <FilterSelect
                                                name="category_id"
                                                label="Category"
                                                placeholder="Select a category"
                                                defaultValue={
                                                    product
                                                        ? String(
                                                              product.category_id,
                                                          )
                                                        : undefined
                                                }
                                                options={categories.map(
                                                    (category) => ({
                                                        value: String(
                                                            category.id,
                                                        ),
                                                        label: category.name,
                                                    }),
                                                )}
                                            />
                                            <FilterSelect
                                                name="unit_of_measure_id"
                                                label="Base unit"
                                                placeholder="Select a unit"
                                                defaultValue={
                                                    product
                                                        ? String(
                                                              product.unit_of_measure_id,
                                                          )
                                                        : undefined
                                                }
                                                options={units.map((unit) => ({
                                                    value: String(unit.id),
                                                    label: `${unit.code} · ${unit.name} (${unit.precision} decimal places)`,
                                                }))}
                                            />
                                        </>
                                    ) : (
                                        <>
                                            <Field
                                                label="Category"
                                                value={
                                                    categories.find(
                                                        (category) =>
                                                            category.id ===
                                                            product?.category_id,
                                                    )?.name ?? ''
                                                }
                                                readOnly
                                            />
                                            <Field
                                                label="Base unit"
                                                value={
                                                    units.find(
                                                        (unit) =>
                                                            unit.id ===
                                                            product?.unit_of_measure_id,
                                                    )?.code ?? ''
                                                }
                                                readOnly
                                            />
                                        </>
                                    )}
                                    <Field
                                        name="reference_cost"
                                        label="Reference cost"
                                        inputMode="decimal"
                                        defaultValue={
                                            product?.reference_cost ?? ''
                                        }
                                        readOnly={!canSave}
                                    />
                                    <Field
                                        name="price"
                                        label="Price"
                                        inputMode="decimal"
                                        defaultValue={product?.price ?? ''}
                                        readOnly={!canSave}
                                    />
                                </div>
                            </section>
                        </div>
                        {Object.keys(errors).length > 0 && (
                            <div className="px-4 pb-4 sm:px-6">
                                <Errors errors={errors} />
                            </div>
                        )}
                        {canSave && (
                            <div className="flex flex-wrap justify-end gap-2 border-t px-4 py-3 sm:px-6">
                                <Button variant="outline" asChild>
                                    <Link href={index()}>Cancel</Link>
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={processing || !hasReferences}
                                >
                                    {product
                                        ? 'Save product'
                                        : 'Create product'}
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </Form>
            {product && canArchive && (
                <ArchiveRecord action={archive(product.id)} label="product" />
            )}
        </div>
    );
}
