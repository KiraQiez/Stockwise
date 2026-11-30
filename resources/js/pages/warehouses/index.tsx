import { Head, Link } from '@inertiajs/react';
import { Pencil, Warehouse as WarehouseIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Field,
    FilterSelect,
    Pages,
    SortHeader,
    TableFilters,
} from '@/features/identity/admin-controls';
import type { Page, Sorting } from '@/features/identity/admin-controls';
import {
    DeleteRecordButton,
    RecordStatus,
} from '@/features/master-data/record-controls';
import { archive, create, index, show } from '@/routes/warehouses';

type Warehouse = {
    id: number;
    code: string;
    name: string;
    archived_at: string | null;
    locations_count: number;
    manager: { id: number; name: string } | null;
};

const columns = [
    { value: 'code', label: 'Code' },
    { value: 'name', label: 'Warehouse' },
    { value: 'archived_at', label: 'Status' },
];

export default function Warehouses({
    warehouses,
    canManage,
    sorting,
    filters,
}: {
    warehouses: Page<Warehouse>;
    canManage: boolean;
    sorting: Sorting;
    filters: { search?: string; status?: string };
}) {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Warehouses" />
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold">Warehouses</h1>
                {canManage && (
                    <Button asChild>
                        <Link href={create()}>Create warehouse</Link>
                    </Button>
                )}
            </header>
            <TableFilters
                action={index.url()}
                sorting={sorting}
                sortOptions={columns}
            >
                <Field
                    type="search"
                    label="Search warehouses"
                    name="search"
                    placeholder="Code or warehouse name"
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
                {warehouses.data.length ? (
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
                                        Manager
                                    </th>
                                    <th scope="col" className="p-3">
                                        Physical locations
                                    </th>
                                    {canManage && (
                                        <th scope="col" className="p-3">
                                            Actions
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {warehouses.data.map((warehouse) => (
                                    <tr key={warehouse.id}>
                                        <td className="p-3">
                                            <Link
                                                className="font-medium underline-offset-4 hover:underline"
                                                href={show(warehouse.id)}
                                            >
                                                {warehouse.code}
                                            </Link>
                                        </td>
                                        <td className="p-3">
                                            <div className="flex items-center gap-3">
                                                <span className="grid size-10 shrink-0 place-items-center rounded-md border bg-muted/50 text-muted-foreground">
                                                    <WarehouseIcon
                                                        aria-hidden="true"
                                                        className="size-4"
                                                    />
                                                </span>
                                                {warehouse.name}
                                            </div>
                                        </td>
                                        <td className="p-3">
                                            <RecordStatus
                                                archived={Boolean(
                                                    warehouse.archived_at,
                                                )}
                                            />
                                        </td>
                                        <td className="p-3">
                                            {warehouse.manager?.name ??
                                                'Unassigned'}
                                        </td>
                                        <td className="p-3">
                                            {warehouse.locations_count}
                                        </td>
                                        {canManage && (
                                            <td className="p-3">
                                                {warehouse.archived_at ? (
                                                    <span className="text-muted-foreground">
                                                        —
                                                    </span>
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            asChild
                                                        >
                                                            <Link
                                                                href={show(
                                                                    warehouse.id,
                                                                )}
                                                                aria-label={`Edit ${warehouse.name}`}
                                                            >
                                                                <Pencil aria-hidden="true" />
                                                                Edit
                                                            </Link>
                                                        </Button>
                                                        <DeleteRecordButton
                                                            action={archive(
                                                                warehouse.id,
                                                            )}
                                                            recordType="warehouse"
                                                            name={
                                                                warehouse.name
                                                            }
                                                        />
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
                        No warehouses match these filters.
                    </p>
                )}
                <Pages page={warehouses} />
            </div>
        </div>
    );
}
