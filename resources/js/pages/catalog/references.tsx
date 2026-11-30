import { Form, Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Errors, Field } from '@/features/identity/admin-controls';
import {
    store as storeCategory,
    update as updateCategory,
} from '@/routes/catalog/categories';
import { index } from '@/routes/catalog/products';
import {
    store as storeUnit,
    update as updateUnit,
} from '@/routes/catalog/units';

type Category = { id: number; name: string };
type Unit = { id: number; code: string; name: string; precision: number };

function CategoryForm({
    category,
    editable,
}: {
    category?: Category;
    editable: boolean;
}) {
    return (
        <Form
            action={category ? updateCategory(category.id) : storeCategory()}
            errorBag={`category-${category?.id ?? 'new'}`}
            resetOnSuccess={!category}
            className="space-y-2 border-b py-3 last:border-0"
        >
            {({ errors, processing }) => (
                <>
                    <Field
                        name="name"
                        label="Category name"
                        defaultValue={category?.name}
                        required
                        maxLength={255}
                        readOnly={!editable}
                    />
                    <Errors errors={errors} />
                    {editable && (
                        <Button
                            type="submit"
                            variant={category ? 'outline' : 'default'}
                            size="sm"
                            disabled={processing}
                        >
                            {category ? 'Save category' : 'Add category'}
                        </Button>
                    )}
                </>
            )}
        </Form>
    );
}

function UnitForm({ unit, editable }: { unit?: Unit; editable: boolean }) {
    return (
        <Form
            action={unit ? updateUnit(unit.id) : storeUnit()}
            errorBag={`unit-${unit?.id ?? 'new'}`}
            resetOnSuccess={!unit}
            className="space-y-2 border-b py-3 last:border-0"
        >
            {({ errors, processing }) => (
                <>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field
                            name="code"
                            label="Unit code"
                            defaultValue={unit?.code}
                            required
                            maxLength={24}
                            readOnly={!editable}
                        />
                        <Field
                            name="name"
                            label="Unit name"
                            defaultValue={unit?.name}
                            required
                            maxLength={255}
                            readOnly={!editable}
                        />
                        <Field
                            type="number"
                            name="precision"
                            label="Decimal places"
                            defaultValue={unit?.precision ?? 0}
                            required
                            min={0}
                            max={6}
                            readOnly={!editable}
                        />
                    </div>
                    <Errors errors={errors} />
                    {editable && (
                        <Button
                            type="submit"
                            variant={unit ? 'outline' : 'default'}
                            size="sm"
                            disabled={processing}
                        >
                            {unit ? 'Save unit' : 'Add unit'}
                        </Button>
                    )}
                </>
            )}
        </Form>
    );
}

export default function References({
    categories,
    units,
    canCreate,
    canUpdate,
}: {
    categories: Category[];
    units: Unit[];
    canCreate: boolean;
    canUpdate: boolean;
}) {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Categories and units" />
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold">Categories and units</h1>
                <Button variant="outline" asChild>
                    <Link href={index()}>Back to catalog</Link>
                </Button>
            </header>
            <div className="grid gap-4 lg:grid-cols-2">
                <section className="rounded-lg border bg-card p-4">
                    <h2 className="font-semibold">Categories</h2>
                    {canCreate && (
                        <div className="mt-3 rounded-lg border bg-muted/25 px-4">
                            <CategoryForm editable />
                        </div>
                    )}
                    {categories.map((category) => (
                        <CategoryForm
                            key={category.id}
                            category={category}
                            editable={canUpdate}
                        />
                    ))}
                    {!canCreate && categories.length === 0 && (
                        <p className="py-3 text-sm text-muted-foreground">
                            No categories yet.
                        </p>
                    )}
                </section>
                <section className="rounded-lg border bg-card p-4">
                    <h2 className="font-semibold">Units of measure</h2>
                    {canCreate && (
                        <div className="mt-3 rounded-lg border bg-muted/25 px-4">
                            <UnitForm editable />
                        </div>
                    )}
                    {units.map((unit) => (
                        <UnitForm
                            key={unit.id}
                            unit={unit}
                            editable={canUpdate}
                        />
                    ))}
                    {!canCreate && units.length === 0 && (
                        <p className="py-3 text-sm text-muted-foreground">
                            No units yet.
                        </p>
                    )}
                </section>
            </div>
        </div>
    );
}
