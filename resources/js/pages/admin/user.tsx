import { Form, Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Errors, Field } from '@/features/identity/admin-controls';
import type { Account, RoleOption } from '@/features/identity/admin-controls';
import { index, resetPassword, status, update } from '@/routes/admin/users';
import { update as updateRoles } from '@/routes/admin/users/roles';

type Props = {
    account: Account & { permissions: string[]; demo_email: boolean };
    roles: RoleOption[];
    can: {
        update: boolean;
        assign: boolean;
        status: boolean;
        reset: boolean;
    };
};

export default function User({ account, can, roles }: Props) {
    const grants = useForm({ role_ids: account.roles.map((role) => role.id) });

    function saveRoles(event: FormEvent) {
        event.preventDefault();
        grants.submit(updateRoles(account.id));
    }

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title={can.update ? `Edit ${account.name}` : account.name} />
            <Link
                href={index()}
                className="text-sm underline underline-offset-4"
            >
                All users
            </Link>
            <header>
                <h1 className="text-2xl font-semibold">
                    {can.update ? `Edit ${account.name}` : account.name}
                </h1>
                <p className="text-sm text-muted-foreground">
                    {account.email} ·{' '}
                    <span className="capitalize">{account.status}</span>
                </p>
            </header>
            <div className="grid divide-y overflow-hidden rounded-lg border bg-card lg:grid-cols-[3fr_2fr] lg:divide-x lg:divide-y-0">
                <section
                    id="account-details"
                    className="min-w-0 space-y-5 p-4 sm:p-6"
                >
                    <h2 className="font-semibold">Account details</h2>
                    <Form
                        {...update.form(account.id)}
                        onBefore={() => can.update}
                        disableWhileProcessing
                        className="space-y-4"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field
                                        label="Full name"
                                        name="name"
                                        defaultValue={account.name}
                                        readOnly={!can.update}
                                        required
                                    />
                                    <Field
                                        label="Username"
                                        value={account.email.split('@')[0]}
                                        readOnly
                                    />
                                    <div className="sm:col-span-2">
                                        <Field
                                            label="Email address"
                                            name="email"
                                            type="email"
                                            defaultValue={account.email}
                                            readOnly={
                                                !can.update ||
                                                account.demo_email
                                            }
                                            required
                                        />
                                    </div>
                                </div>
                                {can.update && (
                                    <>
                                        <Errors errors={errors} />
                                        <Button
                                            type="submit"
                                            disabled={processing}
                                        >
                                            Save details
                                        </Button>
                                    </>
                                )}
                            </>
                        )}
                    </Form>
                </section>
                <section className="min-w-0 space-y-5 bg-muted/25 p-4 sm:p-6">
                    <h2 className="font-semibold">Access</h2>
                    {can.assign ? (
                        <form onSubmit={saveRoles} className="space-y-3">
                            <fieldset className="grid gap-2 sm:grid-cols-2">
                                <legend className="sr-only">
                                    Assigned roles
                                </legend>
                                {roles.map((role) => (
                                    <label
                                        key={role.id}
                                        className="flex items-center gap-2 rounded-md border bg-background px-3 py-2.5 text-sm"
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
                                                                  id !==
                                                                  role.id,
                                                          ),
                                                )
                                            }
                                        />
                                        {role.name}
                                    </label>
                                ))}
                            </fieldset>
                            <Errors errors={grants.errors} />
                            <Button type="submit" disabled={grants.processing}>
                                Save roles
                            </Button>
                        </form>
                    ) : (
                        <p className="text-sm">
                            {account.roles
                                .map((role) => role.name)
                                .join(', ') || 'No roles assigned'}
                        </p>
                    )}
                </section>
            </div>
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
