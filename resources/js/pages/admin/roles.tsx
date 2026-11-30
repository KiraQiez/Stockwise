import { Head, Link } from '@inertiajs/react';
import {
    Field,
    Pages,
    SortHeader,
    TableFilters,
} from '@/features/identity/admin-controls';
import type {
    ManagedRole,
    Page,
    PermissionOption,
    Sorting,
} from '@/features/identity/admin-controls';
import RoleForm from '@/features/identity/role-form';
import { index, show } from '@/routes/admin/roles';

const columns = [
    { value: 'name', label: 'Role' },
    { value: 'description', label: 'Description' },
    { value: 'users_count', label: 'Members' },
];

export default function Roles({
    roles,
    filters,
    sorting,
    canCreate,
    permissions,
}: {
    roles: Page<ManagedRole & { users_count: number }>;
    filters: { search?: string };
    sorting: Sorting;
    permissions: PermissionOption[];
    canCreate: boolean;
}) {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Roles" />
            <h1 className="text-2xl font-semibold">Roles</h1>
            {canCreate && (
                <details className="rounded-lg border p-4">
                    <summary className="cursor-pointer font-medium">
                        Create a custom role
                    </summary>
                    <div className="mt-4">
                        <RoleForm permissions={permissions} />
                    </div>
                </details>
            )}
            <TableFilters
                action={index.url()}
                perPage={roles.per_page}
                sorting={sorting}
                sortOptions={columns}
            >
                <Field
                    label="Search roles"
                    name="search"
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
