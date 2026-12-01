import { Form, Head, Link } from '@inertiajs/react';
import { BackButton } from '@/components/back-button';
import DemoModeNotice from '@/components/demo-mode-notice';
import { Button } from '@/components/ui/button';
import { Field } from '@/features/identity/admin-controls';
import type { RoleOption } from '@/features/identity/admin-controls';
import UserRoleSelect from '@/features/identity/user-role-select';
import { index, store } from '@/routes/admin/users';

export default function CreateUser({ roles }: { roles: RoleOption[] }) {
    const hasRoles = roles.length > 0;

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Create user" />
            <header className="flex flex-wrap items-start justify-between gap-4">
                <h1 className="text-2xl font-semibold">Create user</h1>
                <BackButton href={index()} />
            </header>

            <Form
                {...store.form()}
                disableWhileProcessing
                className="overflow-hidden rounded-lg border bg-card"
            >
                {({ errors, processing }) => (
                    <>
                        <div className="grid divide-y lg:grid-cols-[3fr_2fr] lg:divide-x lg:divide-y-0">
                            <fieldset
                                className="min-w-0 p-4 sm:p-6"
                                aria-labelledby="account-details"
                            >
                                <h2
                                    id="account-details"
                                    className="mb-5 font-semibold"
                                >
                                    Account details
                                </h2>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field
                                        label="Full name"
                                        name="name"
                                        autoComplete="name"
                                        required
                                    />
                                    <Field
                                        label="Username"
                                        name="username"
                                        autoComplete="username"
                                        required
                                    />
                                    <div className="sm:col-span-2">
                                        <Field
                                            label="Email address"
                                            name="email"
                                            type="email"
                                            autoComplete="email"
                                            required
                                        />
                                    </div>
                                </div>
                            </fieldset>

                            <fieldset
                                className="min-w-0 bg-muted/25 p-4 sm:p-6"
                                aria-labelledby="access-heading"
                            >
                                <h2
                                    id="access-heading"
                                    className="mb-5 font-semibold"
                                >
                                    Access
                                </h2>
                                <UserRoleSelect
                                    roles={roles}
                                    name="role_id"
                                    required
                                />
                            </fieldset>
                        </div>

                        {errors.creation && (
                            <div className="px-4 pb-4 sm:px-6 sm:pb-6">
                                <DemoModeNotice message={errors.creation} />
                            </div>
                        )}

                        <div className="flex flex-wrap justify-end gap-2 border-t px-4 py-3 sm:px-6">
                            <Button variant="outline" asChild>
                                <Link href={index()}>Cancel</Link>
                            </Button>
                            <Button
                                type="submit"
                                disabled={processing || !hasRoles}
                            >
                                Create user
                            </Button>
                        </div>
                    </>
                )}
            </Form>
        </div>
    );
}
