import { Form, Head, Link } from '@inertiajs/react';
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
import { create, destroy, index, show } from '@/routes/admin/users';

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
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Users" />
            <div className="flex flex-wrap items-start justify-between gap-3">
                <h1 className="text-2xl font-semibold">Users</h1>
                <Button asChild>
                    <Link href={create()}>Create user</Link>
                </Button>
            </div>
            <TableFilters
                action={index.url()}
                sorting={sorting}
                sortOptions={columns}
            >
                <Field
                    label="Search users"
                    name="search"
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
                                            {user.status}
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
        </div>
    );
}

const userActionClassName =
    'bg-transparent text-muted-foreground shadow-none hover:bg-slate-100/70 hover:text-muted-foreground active:bg-slate-200/70 data-[state=open]:bg-slate-100/70 dark:hover:bg-slate-800/55 dark:active:bg-slate-800/80 dark:data-[state=open]:bg-slate-800/55';

function UserActions({ user }: { user: ListedUser }) {
    return (
        <div className="flex gap-2">
            {user.can_update && (
                <Button
                    variant="outline"
                    size="sm"
                    className={`${userActionClassName} hover:border-slate-400 active:border-slate-400 dark:hover:border-slate-500 dark:active:border-slate-500`}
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
                            className={`${userActionClassName} hover:border-red-300 active:border-red-300 data-[state=open]:border-red-300 dark:hover:border-red-500/60 dark:active:border-red-500/60 dark:data-[state=open]:border-red-500/60`}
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
