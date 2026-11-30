import { Form, Head, Link } from '@inertiajs/react';
import { Package, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Errors,
    Field,
    FilterSelect,
    Pages,
    SortHeader,
    TableFilters,
} from '@/features/identity/admin-controls';
import type { Page, Sorting } from '@/features/identity/admin-controls';
import { RecordStatus } from '@/features/master-data/record-controls';
import { archive, create, image, index, show } from '@/routes/catalog/products';
import { index as references } from '@/routes/catalog/references';

type Product = {
    id: number;
    sku: string;
    name: string;
    archived_at: string | null;
    imageVersion: string | null;
    category: { name: string };
    unit: { code: string };
};

const columns = [
    { value: 'sku', label: 'SKU' },
    { value: 'name', label: 'Product' },
    { value: 'archived_at', label: 'Status' },
];

export default function Products({
    products,
    categories,
    filters,
    sorting,
    canCreate,
    canUpdate,
    canArchive,
}: {
    products: Page<Product>;
    categories: { id: number; name: string }[];
    filters: { search?: string; category?: number; status?: string };
    sorting: Sorting;
    canCreate: boolean;
    canUpdate: boolean;
    canArchive: boolean;
}) {
    const showActions = canUpdate || canArchive;

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Catalog" />
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold">Catalog</h1>
                <div className="flex flex-wrap gap-2">
                    <Button variant="outline" asChild>
                        <Link href={references()}>Categories and units</Link>
                    </Button>
                    {canCreate && (
                        <Button asChild>
                            <Link href={create()}>Create product</Link>
                        </Button>
                    )}
                </div>
            </header>
            <TableFilters
                action={index.url()}
                sorting={sorting}
                sortOptions={columns}
            >
                <Field
                    type="search"
                    name="search"
                    label="Search products"
                    defaultValue={filters.search}
                    placeholder="SKU or product name"
                />
                <FilterSelect
                    name="category"
                    label="Category"
                    allLabel="All categories"
                    defaultValue={
                        filters.category ? String(filters.category) : undefined
                    }
                    options={categories.map((category) => ({
                        value: String(category.id),
                        label: category.name,
                    }))}
                />
                <FilterSelect
                    name="status"
                    label="Status"
                    allLabel="All statuses"
                    defaultValue={filters.status}
                    options={[
                        { value: 'active', label: 'Active' },
                        { value: 'archived', label: 'Archived' },
                    ]}
                />
            </TableFilters>
            <div className="overflow-hidden rounded-lg border bg-card">
                {products.data.length === 0 ? (
                    <p className="p-4 text-sm text-muted-foreground">
                        No products match these filters.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b bg-muted/50">
                                <tr>
                                    {columns.map((column) => (
                                        <SortHeader
                                            key={column.value}
                                            column={column}
                                            sorting={sorting}
                                        />
                                    ))}
                                    <th scope="col" className="p-3">
                                        Category
                                    </th>
                                    <th scope="col" className="p-3">
                                        Base unit
                                    </th>
                                    {showActions && (
                                        <th scope="col" className="p-3">
                                            Actions
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {products.data.map((product) => (
                                    <tr key={product.id}>
                                        <td className="p-3">
                                            <Link
                                                className="font-medium underline-offset-4 hover:underline"
                                                href={show(product.id)}
                                            >
                                                {product.sku}
                                            </Link>
                                        </td>
                                        <td className="p-3">
                                            <div className="flex items-center gap-3">
                                                <ProductThumbnail
                                                    key={product.imageVersion}
                                                    product={product}
                                                />
                                                {product.name}
                                            </div>
                                        </td>
                                        <td className="p-3">
                                            <RecordStatus
                                                archived={Boolean(
                                                    product.archived_at,
                                                )}
                                            />
                                        </td>
                                        <td className="p-3">
                                            {product.category.name}
                                        </td>
                                        <td className="p-3">
                                            {product.unit.code}
                                        </td>
                                        {showActions && (
                                            <td className="p-3">
                                                {product.archived_at ? (
                                                    <span className="text-muted-foreground">
                                                        —
                                                    </span>
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        {canUpdate && (
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                asChild
                                                            >
                                                                <Link
                                                                    href={show(
                                                                        product.id,
                                                                    )}
                                                                    aria-label={`Edit ${product.name}`}
                                                                >
                                                                    <Pencil aria-hidden="true" />
                                                                    Edit
                                                                </Link>
                                                            </Button>
                                                        )}
                                                        {canArchive && (
                                                            <DeleteProduct
                                                                product={
                                                                    product
                                                                }
                                                            />
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <Pages page={products} />
            </div>
        </div>
    );
}

function ProductThumbnail({ product }: { product: Product }) {
    const [failed, setFailed] = useState(false);
    return (
        <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md border bg-muted/50">
            {product.imageVersion && !failed ? (
                <img
                    src={image.url(product.id, {
                        query: { v: product.imageVersion },
                    })}
                    alt=""
                    loading="lazy"
                    className="size-full object-contain"
                    onError={() => setFailed(true)}
                />
            ) : (
                <Package
                    role="img"
                    aria-label="No product image"
                    className="size-4 text-muted-foreground"
                />
            )}
        </span>
    );
}

function DeleteProduct({ product }: { product: Product }) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="hover:text-destructive"
                    aria-label={`Delete ${product.name}`}
                >
                    <Trash2 aria-hidden="true" />
                    Delete
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Delete {product.name}?</DialogTitle>
                    <DialogDescription>
                        StockWise will archive this product and keep its
                        inventory history.
                    </DialogDescription>
                </DialogHeader>
                <Form
                    action={archive(product.id)}
                    errorBag={`archive-product-${product.id}`}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="space-y-4"
                >
                    {({ errors, processing }) => (
                        <>
                            <Errors errors={errors} />
                            <DialogFooter>
                                <DialogClose asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={processing}
                                    >
                                        Cancel
                                    </Button>
                                </DialogClose>
                                <Button
                                    type="submit"
                                    variant="destructive"
                                    disabled={processing}
                                >
                                    Delete product
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
