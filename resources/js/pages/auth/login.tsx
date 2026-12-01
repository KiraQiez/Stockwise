import { Form, Head, Link, useForm } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { home, register } from '@/routes';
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

            <div className="grid md:grid-cols-2">
                <section
                    className="space-y-6 p-6 sm:p-10"
                    aria-labelledby="login-heading"
                >
                    <Link
                        href={home()}
                        className="inline-flex items-center gap-2 rounded-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                        <AppLogoIcon className="size-10" />
                        <span className="text-lg">StockWise</span>
                    </Link>
                    <div className="space-y-2">
                        <h1
                            id="login-heading"
                            className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl"
                        >
                            Log in to StockWise
                        </h1>
                        <p className="text-muted-foreground">
                            Enter your email and password to access your
                            warehouse workspace.
                        </p>
                    </div>
                    {status && (
                        <div
                            role="status"
                            className="rounded-lg bg-success-surface p-3 text-sm font-medium text-success"
                        >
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
                                            className="h-11"
                                            aria-invalid={Boolean(errors.email)}
                                            aria-describedby={
                                                errors.email
                                                    ? 'login-email-error'
                                                    : undefined
                                            }
                                            required
                                            autoComplete="email"
                                            placeholder="email@example.com"
                                        />
                                        <InputError
                                            id="login-email-error"
                                            message={errors.email}
                                        />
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
                                            className="h-11"
                                            aria-invalid={Boolean(
                                                errors.password,
                                            )}
                                            aria-describedby={
                                                errors.password
                                                    ? 'login-password-error'
                                                    : undefined
                                            }
                                            required
                                            autoComplete="current-password"
                                            placeholder="Password"
                                        />
                                        <InputError
                                            id="login-password-error"
                                            message={errors.password}
                                        />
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
                                        size="lg"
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
                </section>
                <section
                    aria-labelledby="demo-accounts-heading"
                    className="min-w-0 space-y-4 border-t bg-accent p-6 sm:p-10 md:border-t-0 md:border-l"
                >
                    <h2
                        id="demo-accounts-heading"
                        className="text-xl font-semibold tracking-tight text-accent-foreground"
                    >
                        Demo accounts
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Password for all demo accounts{' '}
                        <code className="rounded-md border bg-card px-1.5 py-0.5 text-foreground">
                            {demoPassword}
                        </code>
                    </p>
                    <ul className="divide-y overflow-hidden workspace-panel">
                        {demoAccounts.map((account) => (
                            <li
                                key={account.email}
                                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2"
                            >
                                <div className="min-w-0">
                                    <p className="text-sm font-medium">
                                        {account.name}
                                    </p>
                                    <p className="text-xs wrap-anywhere text-muted-foreground">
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
    wide: true,
};
