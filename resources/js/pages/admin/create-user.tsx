import { Form, Head, Link } from '@inertiajs/react';
import AlertError from '@/components/alert-error';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Field } from '@/features/identity/admin-controls';
import type { RoleOption } from '@/features/identity/admin-controls';
import { index, store } from '@/routes/admin/users';

export default function CreateUser({ roles }: { roles: RoleOption[] }) {
    const hasRoles = roles.length > 0;

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Create user" />
            <h1 className="text-2xl font-semibold">Create user</h1>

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
                                <div className="grid gap-2">
                                    <Label htmlFor="create-user-role">
                                        Role
                                    </Label>
                                    <Select
                                        name="role_id"
                                        disabled={!hasRoles}
                                        required
                                    >
                                        <SelectTrigger
                                            id="create-user-role"
                                            className="w-full bg-background"
                                            aria-describedby="create-user-role-description"
                                        >
                                            <SelectValue
                                                placeholder={
                                                    hasRoles
                                                        ? 'Select a role'
                                                        : 'No roles available'
                                                }
                                            />
                                        </SelectTrigger>
                                        <SelectContent
                                            align="start"
                                            avoidCollisions
                                            collisionPadding={12}
                                        >
                                            {roles.map((role) => (
                                                <SelectItem
                                                    key={role.id}
                                                    value={String(role.id)}
                                                >
                                                    {role.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <p
                                        id="create-user-role-description"
                                        className="text-sm text-muted-foreground"
                                    >
                                        The selected role determines this user’s
                                        permissions.
                                    </p>
                                </div>
                            </fieldset>
                        </div>

                        {errors.creation && (
                            <div className="px-4 pb-4 sm:px-6 sm:pb-6">
                                <AlertError
                                    title="Demo mode"
                                    errors={[errors.creation]}
                                />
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
