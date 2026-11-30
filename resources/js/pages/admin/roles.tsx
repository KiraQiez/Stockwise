import { Head, Link } from '@inertiajs/react';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Field,
    Pages,
    SortHeader,
    TableFilters,
} from '@/features/identity/admin-controls';
import type {
    ManagedRole,
    Page,
    Sorting,
} from '@/features/identity/admin-controls';
import DeleteRole from '@/features/identity/delete-role';
import { create, index, show } from '@/routes/admin/roles';

const columns = [
    { value: 'name', label: 'Role' },
    { value: 'description', label: 'Description' },
    { value: 'users_count', label: 'Members' },
];

type ListedRole = ManagedRole & {
    users_count: number;
    can_update: boolean;
    can_delete: boolean;
};

export default function Roles({
    roles,
    filters,
    sorting,
    canCreate,
}: {
    roles: Page<ListedRole>;
    filters: { search?: string };
    sorting: Sorting;
    canCreate: boolean;
}) {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Roles" />
            <div className="flex flex-wrap items-start justify-between gap-3">
                <h1 className="text-2xl font-semibold">Roles</h1>
                {canCreate && (
                    <Button asChild>
                        <Link href={create()}>Create role</Link>
                    </Button>
                )}
            </div>
            <TableFilters
                action={index.url()}
                sorting={sorting}
                sortOptions={columns}
            >
                <Field
                    label="Search roles"
                    name="search"
                    type="search"
                    defaultValue={filters.search}
                    placeholder="Name or description"
                />
            </TableFilters>
            <div className="overflow-hidden rounded-lg border">
                {roles.data.length === 0 ? (
                    <p className="p-3 text-sm text-muted-foreground">
                        No roles match these filters.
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
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {roles.data.map((role) => (
                                    <tr
                                        key={role.id}
                                        className="border-b last:border-0"
                                    >
                                        <td className="p-3">
                                            <Link
                                                className="font-medium underline-offset-4 hover:underline"
                                                href={show(role.id)}
                                            >
                                                {role.name}
                                            </Link>
                                        </td>
                                        <td className="p-3">
                                            {role.description ?? '—'}
                                        </td>
                                        <td className="p-3">
                                            {role.users_count}
                                        </td>
                                        <td className="p-3">
                                            <div className="flex gap-2">
                                                {role.can_update && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="bg-transparent text-muted-foreground shadow-none hover:text-foreground"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={
                                                                show.url(
                                                                    role.id,
                                                                ) +
                                                                '#role-details'
                                                            }
                                                            aria-label={`Edit ${role.name}`}
                                                        >
                                                            <Pencil aria-hidden="true" />
                                                            Edit
                                                        </Link>
                                                    </Button>
                                                )}
                                                {role.can_delete && (
                                                    <DeleteRole role={role} />
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <Pages page={roles} />
            </div>
        </div>
    );
}
