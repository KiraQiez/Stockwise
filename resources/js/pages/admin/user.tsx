import { Form, Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Errors, Field } from '@/features/identity/admin-controls';
import type { Account, RoleOption } from '@/features/identity/admin-controls';
import UserRoleSelect from '@/features/identity/user-role-select';
import { index, resetPassword, status, update } from '@/routes/admin/users';
import { update as updateRoles } from '@/routes/admin/users/roles';

type Props = {
    account: Account & {
        uuid: string;
        username: string;
        permissions: string[];
        demo_email: boolean;
    };
    roles: RoleOption[];
    can: {
        update: boolean;
        assign: boolean;
        status: boolean;
        reset: boolean;
    };
};

export default function User({ account, can, roles }: Props) {
    const currentRole =
        account.roles.length === 1 ? String(account.roles[0].id) : '';
    const form = useForm({
        name: account.name,
        username: account.username,
        email: account.email,
        role_id: currentRole,
    });
    const roleChanged =
        can.assign &&
        form.data.role_id !== '' &&
        form.data.role_id !== currentRole;

    function saveUser(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (can.update) {
            form.transform(({ name, email, username, role_id }) => ({
                name,
                email,
                ...(username !== account.username ? { username } : {}),
                ...(roleChanged ? { role_id } : {}),
            }));
            form.submit(update(account.id));
        } else if (roleChanged) {
            form.transform(({ role_id }) => ({ role_ids: [Number(role_id)] }));
            form.submit(updateRoles(account.id));
        }
    }

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title={can.update ? `Edit ${account.name}` : account.name} />
            <header className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">
                        {can.update ? `Edit ${account.name}` : account.name}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {account.email} ·{' '}
                        <span className="capitalize">{account.status}</span>
                    </p>
                </div>
                <Button variant="outline" asChild>
                    <Link href={index()}>
                        <ArrowLeft aria-hidden="true" />
                        Back to users
                    </Link>
                </Button>
            </header>
            <form
                onSubmit={saveUser}
                className="overflow-hidden rounded-lg border bg-card"
            >
                <div className="grid divide-y lg:grid-cols-[3fr_2fr] lg:divide-x lg:divide-y-0">
                    <section
                        id="account-details"
                        className="min-w-0 space-y-5 p-4 sm:p-6"
                    >
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <h2 className="font-semibold">Account details</h2>
                            {account.uuid && (
                                <span className="text-xs text-muted-foreground">
                                    UUID{' '}
                                    <code className="break-all">
                                        {account.uuid}
                                    </code>
                                </span>
                            )}
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Full name"
                                name="name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                readOnly={!can.update}
                                required
                            />
                            <Field
                                label="Username"
                                name="username"
                                value={form.data.username}
                                onChange={(event) =>
                                    form.setData('username', event.target.value)
                                }
                                readOnly={!can.update}
                                maxLength={255}
                                required
                            />
                            <div className="sm:col-span-2">
                                <Field
                                    label="Email address"
                                    name="email"
                                    type="email"
                                    value={form.data.email}
                                    onChange={(event) =>
                                        form.setData(
                                            'email',
                                            event.target.value,
                                        )
                                    }
                                    readOnly={!can.update || account.demo_email}
                                    required
                                />
                            </div>
                        </div>
                    </section>
                    <section className="min-w-0 space-y-5 bg-muted/25 p-4 sm:p-6">
                        <h2 className="font-semibold">Access</h2>
                        {can.assign ? (
                            <>
                                <UserRoleSelect
                                    roles={roles}
                                    value={form.data.role_id}
                                    onValueChange={(role) =>
                                        form.setData('role_id', role)
                                    }
                                />
                                {account.roles.length > 1 && (
                                    <p className="text-sm text-muted-foreground">
                                        Current roles:{' '}
                                        {account.roles
                                            .map((role) => role.name)
                                            .join(', ')}
                                        . Selecting a role replaces these
                                        assignments when you save.
                                    </p>
                                )}
                            </>
                        ) : (
                            <p className="text-sm">
                                {account.roles
                                    .map((role) => role.name)
                                    .join(', ') || 'No roles assigned'}
                            </p>
                        )}
                    </section>
                </div>
                <div className="px-4 sm:px-6">
                    <Errors errors={form.errors} />
                </div>
                {(can.update || can.assign) && (
                    <div className="flex flex-wrap justify-end gap-2 border-t px-4 py-3 sm:px-6">
                        <Button variant="outline" asChild>
                            <Link href={index()}>Cancel</Link>
                        </Button>
                        <Button
                            type="submit"
                            disabled={
                                form.processing || (!can.update && !roleChanged)
                            }
                        >
                            Save user
                        </Button>
                    </div>
                )}
            </form>
            <section className="space-y-3 rounded-lg border bg-card p-4 sm:p-6">
                <h2 className="font-semibold">Effective permissions</h2>
                {account.permissions.length ? (
                    <ul className="grid gap-2 text-sm sm:grid-cols-2 xl:grid-cols-3">
                        {account.permissions.map((permission) => (
                            <li
                                key={permission}
                                className="rounded-md bg-muted/50 px-3 py-2 break-all"
                            >
                                {permission}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        No permissions granted.
                    </p>
                )}
            </section>
            {(can.status || (can.reset && account.status !== 'inactive')) && (
                <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
                    <h2 className="font-semibold">Account management</h2>
                    <div className="flex flex-wrap items-start gap-3">
                        {can.status && (
                            <Form
                                {...status.form(account.id)}
                                onBefore={() =>
                                    account.status === 'inactive' ||
                                    window.confirm(
                                        'Deactivate this account and revoke its sessions?',
                                    )
                                }
                                className="space-y-2"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        <input
                                            type="hidden"
                                            name="status"
                                            value={
                                                account.status === 'inactive'
                                                    ? 'active'
                                                    : 'inactive'
                                            }
                                        />
                                        <Errors errors={errors} />
                                        <Button
                                            type="submit"
                                            variant={
                                                account.status === 'inactive'
                                                    ? 'outline'
                                                    : 'destructive'
                                            }
                                            disabled={processing}
                                        >
                                            {account.status === 'inactive'
                                                ? 'Reactivate account'
                                                : 'Deactivate account'}
                                        </Button>
                                    </>
                                )}
                            </Form>
                        )}
                        {can.reset && account.status !== 'inactive' && (
                            <Form
                                {...resetPassword.form(account.id)}
                                className="space-y-2"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        <Errors errors={errors} />
                                        <Button
                                            type="submit"
                                            variant="outline"
                                            disabled={processing}
                                        >
                                            Send password reset link
                                        </Button>
                                    </>
                                )}
                            </Form>
                        )}
                    </div>
                </section>
            )}
        </div>
    );
}
