import { Form, Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import {
    Errors,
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
import RoleForm from '@/features/identity/role-form';
import { destroy, index, show } from '@/routes/admin/roles';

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
    return (
        <div className="max-w-4xl space-y-6 p-4 sm:p-6">
            <Head title={role.name} />
            <Link
                href={index()}
                className="text-sm underline underline-offset-4"
            >
                All roles
            </Link>
            <header className="space-y-1">
                <h1 className="text-2xl font-semibold">{role.name}</h1>
                {role.description && (
                    <p className="text-sm text-muted-foreground">
                        {role.description}
                    </p>
                )}
                {!canUpdate && (
                    <p className="text-sm text-muted-foreground">
                        You can view this role’s permissions.
                    </p>
                )}
            </header>
            <RoleForm
                role={role}
                permissions={permissions}
                editable={canUpdate}
            />
            <section className="space-y-3 rounded-lg border p-4">
                <h2 className="font-semibold">Assigned users</h2>
                <TableFilters
                    action={show.url(role.id)}
                    perPage={members.per_page}
                    sorting={sorting}
                    sortOptions={columns}
                >
                    <Field
                        label="Search assigned users"
                        name="search"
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
                <Form
                    {...destroy.form(role.id)}
                    onBefore={() =>
                        window.confirm('Delete this unassigned role?')
                    }
                    className="space-y-2"
                >
                    {({ errors, processing }) => (
                        <>
                            <Errors errors={errors} />
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={processing}
                            >
                                Delete role
                            </Button>
                        </>
                    )}
                </Form>
            )}
        </div>
    );
}
