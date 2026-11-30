import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Field,
    Pages,
    SortHeader,
    TableFilters,
} from '@/features/identity/admin-controls';
import type {
    Account,
    ManagedRole,
    Page,
    PermissionOption,
    Sorting,
} from '@/features/identity/admin-controls';
import DeleteRole from '@/features/identity/delete-role';
import RoleForm from '@/features/identity/role-form';
import { index, show } from '@/routes/admin/roles';

const columns = [
    { value: 'name', label: 'Name' },
    { value: 'email', label: 'Email' },
    { value: 'status', label: 'Status' },
];

type Member = Pick<Account, 'id' | 'name' | 'email' | 'status'>;

export default function Role({
    role,
    permissions,
    members,
    filters,
    sorting,
    canUpdate,
    canDelete,
}: {
    role: ManagedRole & { permission_ids: number[] };
    permissions: PermissionOption[];
    members: Page<Member>;
    filters: { search?: string };
    sorting: Sorting;
    canUpdate: boolean;
    canDelete: boolean;
}) {
    const title = canUpdate ? `Edit ${role.name}` : role.name;

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title={title} />
            <header className="flex flex-wrap items-start justify-between gap-4">
                <h1 className="text-2xl font-semibold">{title}</h1>
                <Button variant="outline" asChild>
                    <Link href={index()}>
                        <ArrowLeft aria-hidden="true" />
                        Back to roles
                    </Link>
                </Button>
            </header>
            <RoleForm
                key={role.id}
                role={role}
                permissions={permissions}
                editable={canUpdate}
            />
            <section className="space-y-3 rounded-lg border bg-card p-4 sm:p-6">
                <h2 className="font-semibold">Assigned users</h2>
                <TableFilters
                    action={show.url(role.id)}
                    sorting={sorting}
                    sortOptions={columns}
                >
                    <Field
                        label="Search assigned users"
                        name="search"
                        type="search"
                        defaultValue={filters.search}
                        placeholder="Name or email"
                    />
                </TableFilters>
                <div className="overflow-hidden rounded-lg border">
                    {members.data.length ? (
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
                                <tbody className="divide-y">
                                    {members.data.map((member) => (
                                        <tr key={member.id}>
                                            <td className="p-3 font-medium">
                                                {member.name}
                                            </td>
                                            <td className="p-3">
                                                {member.email}
                                            </td>
                                            <td className="p-3 capitalize">
                                                {member.status}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="p-3 text-sm text-muted-foreground">
                            {filters.search
                                ? 'No assigned users match your search.'
                                : 'No users are assigned to this role.'}
                        </p>
                    )}
                    <Pages page={members} />
                </div>
            </section>
            {canDelete && (
                <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
                    <h2 className="font-semibold">Role management</h2>
                    <DeleteRole role={role} />
                </section>
            )}
        </div>
    );
}
