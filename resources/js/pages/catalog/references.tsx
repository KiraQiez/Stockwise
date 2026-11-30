import { Form, Head, Link } from '@inertiajs/react';
import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Errors,
    Field,
    FilterSelect,
    TableFilters,
} from '@/features/identity/admin-controls';
import {
    RecordArchiveButton,
    RecordStatus,
} from '@/features/master-data/record-controls';
import {
    archive as archiveCategory,
    store as storeCategory,
    update as updateCategory,
} from '@/routes/catalog/categories';
import { index } from '@/routes/catalog/references';
import {
    archive as archiveUnit,
    store as storeUnit,
    update as updateUnit,
} from '@/routes/catalog/units';

type Category = { id: number; name: string; archived_at: string | null };
type Unit = Category & { code: string; precision: number };
type ReferenceType = 'category' | 'unit';

function ReferenceEditor({
    type,
    reference,
}: {
    type: ReferenceType;
    reference?: Category | Unit;
}) {
    const [open, setOpen] = useState(false);
    const unit = reference && 'code' in reference ? reference : undefined;
    const title = `${reference ? 'Edit' : 'Add'} ${type}`;
    const action =
        type === 'unit'
            ? unit
                ? updateUnit(unit.id)
                : storeUnit()
            : reference
              ? updateCategory(reference.id)
              : storeCategory();

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant={reference ? 'outline' : 'default'}
                    size={reference ? 'sm' : 'default'}
                    aria-label={
                        reference ? `Edit ${reference.name}` : undefined
                    }
                >
                    {reference ? (
                        <Pencil aria-hidden="true" />
                    ) : (
                        <Plus aria-hidden="true" />
                    )}
                    {reference ? 'Edit' : title}
                </Button>
            </DialogTrigger>
            <DialogContent aria-describedby={undefined}>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                </DialogHeader>
                <Form
                    action={action}
                    errorBag={`${type}-${reference?.id ?? 'new'}`}
                    disableWhileProcessing
                    onSuccess={() => setOpen(false)}
                    options={{ preserveScroll: true }}
                    className="space-y-4"
                >
                    {({ errors, processing }) => (
                        <>
                            {type === 'unit' && (
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <Field
                                        name="code"
                                        label="Unit code"
                                        defaultValue={unit?.code}
                                        required
                                        maxLength={24}
                                        aria-invalid={Boolean(errors.code)}
                                    />
                                    <Field
                                        type="number"
                                        name="precision"
                                        label="Decimal places"
                                        defaultValue={unit?.precision ?? 0}
                                        required
                                        min={0}
                                        max={6}
                                        aria-invalid={Boolean(errors.precision)}
                                    />
                                </div>
                            )}
                            <Field
                                name="name"
                                label={
                                    type === 'category'
                                        ? 'Category name'
                                        : 'Unit name'
                                }
                                defaultValue={reference?.name}
                                required
                                maxLength={255}
                                aria-invalid={Boolean(errors.name)}
                            />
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
                                <Button type="submit" disabled={processing}>
                                    {reference ? 'Save changes' : title}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

export default function References({
    categories,
    units,
    filters,
    canCreate,
    canUpdate,
    canArchive,
}: {
    categories: Category[];
    units: Unit[];
    filters: {
        section?: 'categories' | 'units';
        search?: string;
        status?: 'active' | 'archived';
    };
    canCreate: boolean;
    canUpdate: boolean;
    canArchive: boolean;
}) {
    const isUnit = filters.section === 'units';
    const type = isUnit ? 'unit' : 'category';
    const showActions = canUpdate || canArchive;
    const visible: (Category | Unit)[] = isUnit ? units : categories;

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Categories and units" />
            <h1 className="text-2xl font-semibold">Categories and units</h1>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <nav
                    aria-label="Catalog references"
                    className="inline-flex rounded-md border bg-muted/60 p-1"
                >
                    <Button
                        size="sm"
                        variant={isUnit ? 'ghost' : 'default'}
                        asChild
                    >
                        <Link
                            href={index({ query: { status: filters.status } })}
                            aria-current={!isUnit ? 'page' : undefined}
                        >
                            Categories
                        </Link>
                    </Button>
                    <Button
                        size="sm"
                        variant={isUnit ? 'default' : 'ghost'}
                        asChild
                    >
                        <Link
                            href={index({
                                query: {
                                    section: 'units',
                                    status: filters.status,
                                },
                            })}
                            aria-current={isUnit ? 'page' : undefined}
                        >
                            Units
                        </Link>
                    </Button>
                </nav>
                {canCreate && <ReferenceEditor key={type} type={type} />}
            </div>
            <TableFilters
                key={type}
                action={index.url({
                    query: { section: isUnit ? 'units' : undefined },
                })}
                sorting={{ sort: isUnit ? 'code' : 'name', direction: 'asc' }}
                sortOptions={[]}
            >
                <Field
                    type="search"
                    name="search"
                    label={isUnit ? 'Search units' : 'Search categories'}
                    placeholder={isUnit ? 'Code or name' : 'Category name'}
                    defaultValue={filters.search}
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
                {visible.length ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b bg-muted/50">
                                <tr>
                                    {isUnit && (
                                        <th scope="col" className="p-3">
                                            Code
                                        </th>
                                    )}
                                    <th scope="col" className="p-3">
                                        Name
                                    </th>
                                    {isUnit && (
                                        <th scope="col" className="p-3">
                                            Decimal places
                                        </th>
                                    )}
                                    <th scope="col" className="p-3">
                                        Status
                                    </th>
                                    {showActions && (
                                        <th scope="col" className="p-3">
                                            Actions
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {visible.map((reference) => (
                                    <tr key={`${type}-${reference.id}`}>
                                        {'code' in reference && (
                                            <td className="p-3 font-medium">
                                                {reference.code}
                                            </td>
                                        )}
                                        <td className="p-3">
                                            {reference.name}
                                        </td>
                                        {'precision' in reference && (
                                            <td className="p-3 tabular-nums">
                                                {reference.precision}
                                            </td>
                                        )}
                                        <td className="p-3">
                                            <RecordStatus
                                                archived={Boolean(
                                                    reference.archived_at,
                                                )}
                                            />
                                        </td>
                                        {showActions && (
                                            <td className="p-3">
                                                {reference.archived_at ? (
                                                    <span className="text-muted-foreground">
                                                        —
                                                    </span>
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        {canUpdate && (
                                                            <ReferenceEditor
                                                                type={type}
                                                                reference={
                                                                    reference
                                                                }
                                                            />
                                                        )}
                                                        {canArchive && (
                                                            <RecordArchiveButton
                                                                recordType={
                                                                    type
                                                                }
                                                                name={
                                                                    reference.name
                                                                }
                                                                action={
                                                                    isUnit
                                                                        ? archiveUnit(
                                                                              reference.id,
                                                                          )
                                                                        : archiveCategory(
                                                                              reference.id,
                                                                          )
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
                ) : (
                    <p className="p-4 text-sm text-muted-foreground">
                        {isUnit
                            ? 'No units match these filters.'
                            : 'No categories match these filters.'}
                    </p>
                )}
            </div>
        </div>
    );
}
