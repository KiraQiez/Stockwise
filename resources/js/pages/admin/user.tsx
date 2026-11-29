import { Form, Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Errors, Field } from '@/features/identity/admin-controls';
import type { Account, RoleOption } from '@/features/identity/admin-controls';
import {
    approve,
    index,
    resetPassword,
    status,
    update,
} from '@/routes/admin/users';
import { update as updateRoles } from '@/routes/admin/users/roles';

type Props = {
    account: Account & { permissions: string[] };
    roles: RoleOption[];
    can: {
        update: boolean;
        approve: boolean;
        assign: boolean;
        status: boolean;
        reset: boolean;
    };
};

export default function User({ account, can, roles }: Props) {
    const grants = useForm({ role_ids: account.roles.map((role) => role.id) });
    const approving = account.status === 'pending' && can.approve;

    function saveRoles(event: FormEvent) {
        event.preventDefault();
        grants.submit(
            approving ? approve(account.id) : updateRoles(account.id),
        );
    }

    return (
        <div className="max-w-3xl space-y-6 p-4 sm:p-6">
            <Head title={account.name} />
            <Link
                href={index()}
                className="text-sm underline underline-offset-4"
            >
                All users
            </Link>
            <header>
                <h1 className="text-2xl font-semibold">{account.name}</h1>
                <p className="text-sm text-muted-foreground">
                    {account.email} ·{' '}
                    <span className="capitalize">{account.status}</span> ·{' '}
                    {account.email_verified_at
                        ? 'Email verified'
                        : 'Email unverified'}
                </p>
            </header>
            {can.update && (
                <Form
                    {...update.form(account.id)}
                    className="space-y-3 rounded-lg border p-4"
                >
                    {({ errors, processing }) => (
                        <>
                            <h2 className="font-semibold">Account details</h2>
                            <Field
                                label="Name"
                                name="name"
                                defaultValue={account.name}
                                required
                            />
                            <Field
                                label="Email"
                                name="email"
                                type="email"
                                defaultValue={account.email}
                                required
                            />
                            <Errors errors={errors} />
                            <Button type="submit" disabled={processing}>
                                Save details
                            </Button>
                        </>
                    )}
                </Form>
            )}
            <section className="space-y-3 rounded-lg border p-4">
                <h2 className="font-semibold">Roles</h2>
                {can.assign ? (
                    <form onSubmit={saveRoles} className="space-y-3">
                        <fieldset className="grid gap-2 sm:grid-cols-2">
                            <legend className="sr-only">Assigned roles</legend>
                            {roles.map((role) => (
                                <label
                                    key={role.id}
                                    className="flex items-center gap-2 text-sm"
                                >
                                    <input
                                        type="checkbox"
                                        checked={grants.data.role_ids.includes(
                                            role.id,
                                        )}
                                        onChange={(event) =>
                                            grants.setData(
                                                'role_ids',
                                                event.target.checked
                                                    ? [
                                                          ...grants.data
                                                              .role_ids,
                                                          role.id,
                                                      ]
                                                    : grants.data.role_ids.filter(
                                                          (id) =>
                                                              id !== role.id,
                                                      ),
                                            )
                                        }
                                    />
                                    {role.name}
                                </label>
                            ))}
                        </fieldset>
                        {approving && !account.email_verified_at && (
                            <p className="text-sm text-muted-foreground">
                                The user must verify their email before
                                approval.
                            </p>
                        )}
                        <Errors errors={grants.errors} />
                        <Button
                            type="submit"
                            disabled={
                                grants.processing ||
                                (approving &&
                                    (!account.email_verified_at ||
                                        grants.data.role_ids.length === 0))
                            }
                        >
                            {approving
                                ? 'Approve with selected roles'
                                : 'Save roles'}
                        </Button>
                    </form>
                ) : (
                    <p className="text-sm">
                        {account.roles.map((role) => role.name).join(', ') ||
                            'No roles assigned'}
                    </p>
                )}
            </section>
            <section className="space-y-3 rounded-lg border p-4">
                <h2 className="font-semibold">Effective permissions</h2>
                {account.permissions.length ? (
                    <ul className="grid gap-1 text-sm sm:grid-cols-2">
                        {account.permissions.map((permission) => (
                            <li key={permission}>{permission}</li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        No permissions granted.
                    </p>
                )}
            </section>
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
                <Form {...resetPassword.form(account.id)} className="space-y-2">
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
    );
}
