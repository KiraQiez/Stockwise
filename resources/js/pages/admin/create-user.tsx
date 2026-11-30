import { Form, Head, Link } from '@inertiajs/react';
import AlertError from '@/components/alert-error';
import { Button } from '@/components/ui/button';
import { Field } from '@/features/identity/admin-controls';
import { index, store } from '@/routes/admin/users';

export default function CreateUser() {
    return (
        <div className="max-w-xl space-y-6 p-4 sm:p-6">
            <Head title="Create user" />
            <h1 className="text-2xl font-semibold">Create user</h1>
            <Form
                {...store.form()}
                disableWhileProcessing
                className="space-y-4 rounded-lg border p-4 sm:p-6"
            >
                {({ errors, processing }) => (
                    <>
                        <Field
                            label="Name"
                            name="name"
                            autoComplete="name"
                            required
                        />
                        <Field
                            label="Email address"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                        />
                        {errors.creation && (
                            <AlertError
                                title="Demo mode"
                                errors={[errors.creation]}
                            />
                        )}
                        <div className="flex flex-wrap gap-2">
                            <Button type="submit" disabled={processing}>
                                Create user
                            </Button>
                            <Button variant="outline" asChild>
                                <Link href={index()}>Cancel</Link>
                            </Button>
                        </div>
                    </>
                )}
            </Form>
        </div>
    );
}
