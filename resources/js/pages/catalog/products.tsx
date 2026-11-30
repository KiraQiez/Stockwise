import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import {
    Field,
    FilterSelect,
    Pages,
    SortHeader,
    TableFilters,
} from '@/features/identity/admin-controls';
import type { Page, Sorting } from '@/features/identity/admin-controls';
import { RecordStatus } from '@/features/master-data/record-controls';
import { create, image, index, show } from '@/routes/catalog/products';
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
}: {
    products: Page<Product>;
    categories: { id: number; name: string }[];
    filters: { search?: string; category?: number; status?: string };
    sorting: Sorting;
    canCreate: boolean;
}) {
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
                                            <div className="flex items-center gap-2">
                                                {product.imageVersion && (
                                                    <img
                                                        src={image.url(
                                                            product.id,
                                                        )}
                                                        alt=""
                                                        loading="lazy"
                                                        className="size-9 shrink-0 rounded-md border bg-muted/25 object-contain"
                                                    />
                                                )}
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
