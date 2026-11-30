import { Head, Link } from '@inertiajs/react';
import {
    Field,
    Pages,
    FilterSelect,
    SortHeader,
    TableFilters,
} from '@/features/identity/admin-controls';
import type {
    Account,
    AccountStatus,
    Page,
    RoleOption,
    Sorting,
} from '@/features/identity/admin-controls';
import { Button } from '@/components/ui/button';
import { index, show } from '@/routes/admin/users';

const columns = [
    { value: 'name', label: 'Name' },
    { value: 'email', label: 'Email' },
    { value: 'status', label: 'Status' },
];

type Props = {
    users: Page<Account>;
    roles: RoleOption[];
    sorting: Sorting;
    filters: { search?: string; status?: AccountStatus; role?: number };
};

export default function Users({ users, roles, filters, sorting }: Props) {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Users" />
            <div className="flex flex-wrap items-start justify-between gap-3">
                <h1 className="text-2xl font-semibold">Users</h1>
                <div className="space-y-1 sm:text-right">
                    <Button
                        type="button"
                        disabled
                        aria-describedby="create-user-disabled"
                    >
                        Create user
                    </Button>
                    <p
                        id="create-user-disabled"
                        className="text-sm text-muted-foreground"
                    >
                        User creation is disabled in this showcase.
                    </p>
                </div>
            </div>
            <TableFilters
                action={index.url()}
                perPage={users.per_page}
                sorting={sorting}
                sortOptions={columns}
            >
                <Field
                    label="Search users"
                    name="search"
                    defaultValue={filters.search}
                    placeholder="Name or email"
                />
                <FilterSelect
                    name="status"
                    label="Status"
                    allLabel="All statuses"
                    defaultValue={filters.status}
                    options={[
                        { value: 'active', label: 'Active' },
                        { value: 'inactive', label: 'Inactive' },
                    ]}
                />
                <FilterSelect
                    name="role"
                    label="Role"
                    allLabel="All roles"
                    defaultValue={
                        filters.role ? String(filters.role) : undefined
                    }
                    options={roles.map((role) => ({
                        value: String(role.id),
                        label: role.name,
                    }))}
                />
            </TableFilters>
            <div className="overflow-hidden rounded-lg border">
                {users.data.length === 0 ? (
                    <p className="p-3 text-sm text-muted-foreground">
                        No users match these filters.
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
                                        Roles
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.data.map((user) => (
                                    <tr
                                        key={user.id}
                                        className="border-b last:border-0"
                                    >
                                        <td className="p-3">
                                            <Link
                                                className="font-medium underline-offset-4 hover:underline"
                                                href={show(user.id)}
                                            >
                                                {user.name}
                                            </Link>
                                        </td>
                                        <td className="p-3">{user.email}</td>
                                        <td className="p-3 capitalize">
                                            {user.status}
                                        </td>
                                        <td className="p-3">
                                            {user.roles
                                                .map((role) => role.name)
                                                .join(', ') || 'None'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <Pages page={users} />
            </div>
        </div>
    );
}
