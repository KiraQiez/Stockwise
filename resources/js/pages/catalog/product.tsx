import { Form, Head, Link } from '@inertiajs/react';
import { ImagePlus, Package } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BackButton } from '@/components/back-button';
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
import {
    archive,
    image,
    index,
    store,
    update,
} from '@/routes/catalog/products';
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
    imageVersion: string | null;
};

type WarehouseLimit = {
    id: number;
    code: string;
    name: string;
    maximum: string | null;
};

function WarehouseLimitField({
    warehouse,
    invalid,
}: {
    warehouse: WarehouseLimit;
    invalid: boolean;
}) {
    const initial =
        warehouse.maximum?.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1') ?? '';
    const [value, setValue] = useState(initial);

    return (
        <Field
            label={`${warehouse.code} · ${warehouse.name}`}
            name={value === initial ? undefined : `capacities[${warehouse.id}]`}
            inputMode="decimal"
            maxLength={22}
            placeholder="No maximum"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-invalid={invalid}
        />
    );
}

export default function ProductEditor({
    product,
    categories,
    units,
    warehouseLimits,
    canSave,
    canArchive,
}: {
    product: Product | null;
    categories: { id: number; name: string; archived_at: string | null }[];
    units: {
        id: number;
        code: string;
        name: string;
        precision: number;
        archived_at: string | null;
    }[];
    warehouseLimits: WarehouseLimit[];
    canSave: boolean;
    canArchive: boolean;
}) {
    const title = product
        ? canSave
            ? 'Edit product'
            : 'Product details'
        : 'Create product';
    const [name, setName] = useState(product?.name ?? '');
    const [sku, setSku] = useState(product?.sku ?? '');
    const [categoryId, setCategoryId] = useState(
        product ? String(product.category_id) : '',
    );
    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const category = categories.find(
        (option) => String(option.id) === categoryId,
    );
    const previewUrl =
        imagePreview ??
        (product?.imageVersion
            ? image.url(product.id, { query: { v: product.imageVersion } })
            : null);

    useEffect(() => {
        if (
            !selectedImage ||
            !['image/jpeg', 'image/png', 'image/webp'].includes(
                selectedImage.type,
            )
        ) {
            setImagePreview(null);
            return;
        }

        const url = URL.createObjectURL(selectedImage);
        setImagePreview(url);
        return () => URL.revokeObjectURL(url);
    }, [selectedImage]);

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
                <BackButton href={index()} />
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
                {...(product ? update.form(product.id) : store.form())}
                resetOnSuccess={['image']}
                onSuccess={() => setSelectedImage(null)}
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
                                        onChange={(event) =>
                                            setSku(event.target.value)
                                        }
                                        maxLength={64}
                                        required
                                        readOnly={!canSave}
                                    />
                                    <Field
                                        name="name"
                                        label="Name"
                                        defaultValue={product?.name}
                                        onChange={(event) =>
                                            setName(event.target.value)
                                        }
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
                                <div className="space-y-4 border-t pt-5">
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
                                                    onValueChange={
                                                        setCategoryId
                                                    }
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
                                                            label: category.archived_at
                                                                ? `${category.name} (archived)`
                                                                : category.name,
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
                                                    options={units.map(
                                                        (unit) => ({
                                                            value: String(
                                                                unit.id,
                                                            ),
                                                            label: `${unit.code} · ${unit.name} (${unit.precision} decimal places)${unit.archived_at ? ' · Archived' : ''}`,
                                                        }),
                                                    )}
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
                                </div>
                                {canSave && (
                                    <div className="space-y-3 border-t pt-5">
                                        <h2 className="font-semibold">
                                            Product image
                                        </h2>
                                        <Field
                                            type="file"
                                            name="image"
                                            label={
                                                product?.imageVersion
                                                    ? 'Replace image'
                                                    : 'Upload image'
                                            }
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={(event) =>
                                                setSelectedImage(
                                                    event.target.files?.[0] ??
                                                        null,
                                                )
                                            }
                                        />
                                        <p className="text-sm text-muted-foreground">
                                            JPG, PNG or WebP up to 2 MB.
                                        </p>
                                    </div>
                                )}
                                {warehouseLimits.length > 0 && (
                                    <section className="space-y-4 border-t pt-5">
                                        <div className="space-y-1">
                                            <h2 className="font-semibold">
                                                Warehouse maximums
                                            </h2>
                                            <p className="text-sm text-muted-foreground">
                                                Set an optional maximum in the
                                                product’s base unit for each
                                                warehouse.
                                            </p>
                                        </div>
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            {warehouseLimits.map(
                                                (warehouse) => (
                                                    <WarehouseLimitField
                                                        key={`${warehouse.id}:${warehouse.maximum}`}
                                                        warehouse={warehouse}
                                                        invalid={Boolean(
                                                            errors[
                                                                `capacities.${warehouse.id}`
                                                            ],
                                                        )}
                                                    />
                                                ),
                                            )}
                                        </div>
                                    </section>
                                )}
                            </section>
                            <section
                                className="min-w-0 space-y-4 bg-muted/25 p-4 sm:p-6"
                                aria-labelledby="product-preview-heading"
                            >
                                <h2
                                    id="product-preview-heading"
                                    className="font-semibold"
                                >
                                    Product preview
                                </h2>
                                <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
                                    <div className="flex aspect-video items-center justify-center bg-linear-to-br from-violet-100 to-amber-50 dark:from-violet-950/40 dark:to-amber-950/25">
                                        {previewUrl ? (
                                            <img
                                                src={previewUrl}
                                                alt={
                                                    name.trim()
                                                        ? `${name.trim()} product image`
                                                        : 'Product image preview'
                                                }
                                                className="size-full object-contain"
                                            />
                                        ) : (
                                            <div className="flex flex-col items-center gap-2 px-4 text-center text-sm text-muted-foreground">
                                                <div className="flex size-12 items-center justify-center rounded-xl bg-card text-violet-700 dark:text-violet-300">
                                                    {canSave ? (
                                                        <ImagePlus
                                                            aria-hidden="true"
                                                            className="size-6"
                                                        />
                                                    ) : (
                                                        <Package
                                                            aria-hidden="true"
                                                            className="size-6"
                                                        />
                                                    )}
                                                </div>
                                                No product image
                                            </div>
                                        )}
                                    </div>
                                    <div className="space-y-1 border-t p-4 wrap-anywhere">
                                        <p className="text-xs font-medium text-muted-foreground">
                                            {sku.trim().toUpperCase() || 'SKU'}
                                        </p>
                                        <p className="text-lg leading-tight font-semibold">
                                            {name.trim() || 'Product name'}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            {category?.name ?? 'Category'}
                                        </p>
                                    </div>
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
