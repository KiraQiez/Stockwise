import { Form, Head, Link } from '@inertiajs/react';
import AlertError from '@/components/alert-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/features/identity/admin-controls';
import type { RoleOption } from '@/features/identity/admin-controls';
import { index, store } from '@/routes/admin/users';

export default function CreateUser({ roles }: { roles: RoleOption[] }) {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Create user" />
            <h1 className="text-2xl font-semibold">Create user</h1>
            <Form
                {...store.form()}
                disableWhileProcessing
                className="rounded-lg border"
            >
                {({ errors, processing }) => (
                    <>
                        <div className="space-y-6 p-4 sm:p-6">
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                <Field
                                    label="Name"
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
                                <Field
                                    label="Email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                />
                            </div>
                            <fieldset className="space-y-2">
                                <legend className="mb-2 text-sm font-medium">
                                    Roles
                                </legend>
                                {roles.length > 0 ? (
                                    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                                        {roles.map((role) => (
                                            <label
                                                key={role.id}
                                                className="flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-sm hover:bg-muted/50 has-[[data-state=checked]]:border-primary/40 has-[[data-state=checked]]:bg-muted/50"
                                            >
                                                <Checkbox
                                                    name="role_ids[]"
                                                    value={String(role.id)}
                                                />
                                                {role.name}
                                            </label>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        No roles are available.
                                    </p>
                                )}
                            </fieldset>
                            {errors.creation && (
                                <AlertError
                                    title="Demo mode"
                                    errors={[errors.creation]}
                                />
                            )}
                        </div>
                        <div className="flex flex-wrap justify-end gap-2 border-t bg-muted/25 px-4 py-3 sm:px-6">
                            <Button variant="outline" asChild>
                                <Link href={index()}>Cancel</Link>
                            </Button>
                            <Button type="submit" disabled={processing}>
                                Create user
                            </Button>
                        </div>
                    </>
                )}
            </Form>
        </div>
    );
}
