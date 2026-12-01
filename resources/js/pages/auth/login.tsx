import { Form, Head, useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
    demoAccounts: { email: string; name: string }[];
    demoPassword: string;
};

export default function Login({
    status,
    canResetPassword,
    demoAccounts,
    demoPassword,
}: Props) {
    const demoLogin = useForm({ email: '', password: demoPassword });

    function signInAs(email: string) {
        demoLogin.transform((data) => ({ ...data, email }));
        demoLogin.submit(store());
    }

    return (
        <>
            <Head title="Log in" />

            <div className="grid gap-6 md:grid-cols-2 md:gap-8">
                <div className="space-y-5">
                    {status && (
                        <div className="rounded-lg bg-success-surface p-3 text-sm font-medium text-success">
                            {status}
                        </div>
                    )}

                    <Form
                        {...store.form()}
                        resetOnSuccess={['password']}
                        className="flex flex-col gap-5"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="grid gap-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="email">
                                            Email address
                                        </Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            name="email"
                                            required
                                            autoComplete="email"
                                            placeholder="email@example.com"
                                        />
                                        <InputError message={errors.email} />
                                    </div>

                                    <div className="grid gap-2">
                                        <div className="flex items-center">
                                            <Label htmlFor="password">
                                                Password
                                            </Label>
                                            {canResetPassword && (
                                                <TextLink
                                                    href={request()}
                                                    className="ml-auto text-sm"
                                                >
                                                    Forgot your password?
                                                </TextLink>
                                            )}
                                        </div>
                                        <PasswordInput
                                            id="password"
                                            name="password"
                                            required
                                            autoComplete="current-password"
                                            placeholder="Password"
                                        />
                                        <InputError message={errors.password} />
                                    </div>

                                    <div className="flex items-center space-x-3">
                                        <Checkbox
                                            id="remember"
                                            name="remember"
                                        />
                                        <Label htmlFor="remember">
                                            Remember me
                                        </Label>
                                    </div>

                                    <Button
                                        type="submit"
                                        className="mt-2 w-full"
                                        disabled={processing}
                                        data-test="login-button"
                                    >
                                        {processing && <Spinner />}
                                        Log in
                                    </Button>
                                </div>
                            </>
                        )}
                    </Form>

                    <p className="text-center text-sm text-muted-foreground">
                        Don't have an account?{' '}
                        <TextLink href={register()}>Register</TextLink>
                    </p>
                </div>
                <section
                    aria-labelledby="demo-accounts-heading"
                    className="min-w-0 space-y-3 border-t pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-8"
                >
                    <h2 id="demo-accounts-heading" className="font-semibold">
                        Demo accounts
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Password for all demo accounts{' '}
                        <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">
                            {demoPassword}
                        </code>
                    </p>
                    <ul className="divide-y overflow-hidden rounded-xl border bg-background">
                        {demoAccounts.map((account) => (
                            <li
                                key={account.email}
                                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                            >
                                <div className="min-w-0">
                                    <p className="text-sm font-medium">
                                        {account.name}
                                    </p>
                                    <p className="text-xs break-all text-muted-foreground">
                                        {account.email}
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={demoLogin.processing}
                                    onClick={() => signInAs(account.email)}
                                    aria-label={'Log in as ' + account.name}
                                >
                                    Log in
                                </Button>
                            </li>
                        ))}
                    </ul>
                    <InputError
                        message={
                            demoLogin.errors.email ?? demoLogin.errors.password
                        }
                    />
                </section>
            </div>
        </>
    );
}

Login.layout = {
    title: 'Log in to StockWise',
    wide: true,
    description: 'Enter your email and password, or choose a demo account.',
};
