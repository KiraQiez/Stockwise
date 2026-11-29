import { Form, Head, Link } from '@inertiajs/react';
import {
    Errors,
    Field,
    Pages,
    selectClass,
} from '@/features/identity/admin-controls';
import type {
    Account,
    AccountStatus,
    Page,
    RoleOption,
} from '@/features/identity/admin-controls';
import { Button } from '@/components/ui/button';
import { index, show } from '@/routes/admin/users';

type Props = {
    users: Page<Account>;
    roles: RoleOption[];
    filters: { search?: string; status?: AccountStatus; role?: number };
};

export default function Users({ users, roles, filters }: Props) {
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
            <Form {...index.form()} className="flex flex-wrap items-end gap-3">
                {({ errors }) => (
                    <>
                        <Field
                            label="Search users"
                            name="search"
                            defaultValue={filters.search}
                            placeholder="Name or email"
                        />
                        <label className="grid gap-2 text-sm">
                            Status
                            <select
                                name="status"
                                defaultValue={filters.status ?? ''}
                                className={selectClass}
                            >
                                <option value="">All statuses</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </label>
                        <label className="grid gap-2 text-sm">
                            Role
                            <select
                                name="role"
                                defaultValue={filters.role ?? ''}
                                className={selectClass}
                            >
                                <option value="">All roles</option>
                                {roles.map((role) => (
                                    <option key={role.id} value={role.id}>
                                        {role.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <Button type="submit" variant="outline">
                            Filter
                        </Button>
                        <Errors errors={errors} />
                    </>
                )}
            </Form>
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
                                    <th className="p-3">Name</th>
                                    <th className="p-3">Email</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Roles</th>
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
