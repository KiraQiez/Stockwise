import { Form, Link } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import {
    Errors,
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { destroy, index, show } from '@/routes/admin/users';

const columns = [
    { value: 'name', label: 'Full name' },
    { value: 'username', label: 'Username' },
    { value: 'email', label: 'Email' },
    { value: 'status', label: 'Status' },
];

type ListedUser = Account & {
    username: string;
    can_update: boolean;
    can_delete: boolean;
};

type Props = {
    users: Page<ListedUser>;
    roles: RoleOption[];
    sorting: Sorting;
    filters: { search?: string; status?: AccountStatus; role?: number };
};

export default function Users({ users, roles, filters, sorting }: Props) {
    return (
        <>
            <TableFilters
                action={index.url()}
                sorting={sorting}
                sortOptions={columns}
            >
                <Field
                    label="Search users"
                    name="search"
                    type="search"
                    defaultValue={filters.search}
                    placeholder="Full name, username, or email"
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
            <div className="table-surface">
                {users.data.length === 0 ? (
                    <p className="p-3 text-sm text-muted-foreground">
                        No users match these filters.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead className="border-b">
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
                                    <th scope="col" className="p-3">
                                        Actions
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
                                        <td className="p-3">{user.username}</td>
                                        <td className="p-3">{user.email}</td>
                                        <td className="p-3 capitalize">
                                            <Badge
                                                variant={
                                                    user.status === 'active'
                                                        ? 'success'
                                                        : 'secondary'
                                                }
                                            >
                                                {user.status}
                                            </Badge>
                                        </td>
                                        <td className="p-3">
                                            {user.roles
                                                .map((role) => role.name)
                                                .join(', ') || 'None'}
                                        </td>
                                        <td className="p-3">
                                            <UserActions user={user} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <Pages page={users} />
            </div>
        </>
    );
}

const userActionClassName =
    'border-border bg-card text-muted-foreground shadow-none hover:bg-accent data-[state=open]:bg-accent';

function UserActions({ user }: { user: ListedUser }) {
    return (
        <div className="flex gap-2">
            {user.can_update && (
                <Button
                    variant="outline"
                    size="sm"
                    className={`${userActionClassName} hover:text-accent-foreground`}
                    asChild
                >
                    <Link
                        href={show.url(user.id) + '#account-details'}
                        aria-label={`Edit ${user.name}`}
                    >
                        <Pencil aria-hidden="true" />
                        Edit
                    </Link>
                </Button>
            )}
            {user.can_delete && (
                <Dialog>
                    <DialogTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className={`${userActionClassName} hover:text-danger`}
                            aria-label={`Delete ${user.name}`}
                        >
                            <Trash2 aria-hidden="true" />
                            Delete
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Delete {user.name}?</DialogTitle>
                            <DialogDescription>
                                This user will lose access and disappear from
                                the list. Their history will be kept.
                            </DialogDescription>
                        </DialogHeader>
                        <Form {...destroy.form(user.id)} className="space-y-4">
                            {({ errors, processing }) => (
                                <>
                                    <Errors errors={errors} />
                                    <DialogFooter>
                                        <DialogClose asChild>
                                            <Button
                                                type="button"
                                                variant="outline"
                                            >
                                                Cancel
                                            </Button>
                                        </DialogClose>
                                        <Button
                                            type="submit"
                                            variant="destructive"
                                            disabled={processing}
                                        >
                                            Delete user
                                        </Button>
                                    </DialogFooter>
                                </>
                            )}
                        </Form>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}
