import { Form } from '@inertiajs/react';
import { useState } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    confirm,
    disable,
    enable,
    qrCode,
    recoveryCodes,
    regenerateRecoveryCodes,
    secretKey,
} from '@/routes/two-factor';

export type MfaState = {
    enabled: boolean;
    pending: boolean;
    passwordConfirmed: boolean;
};

type Setup = { qrCode: string; secret: string };

async function getJson<T>(url: string): Promise<T> {
    const response = await fetch(url, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
        throw new Error('Could not load the authentication details.');
    }
    return (await response.json()) as T;
}

export default function TwoFactorSettings({ state }: { state: MfaState }) {
    const [setup, setSetup] = useState<Setup>();
    const [codes, setCodes] = useState<string[]>();
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    async function revealSetup() {
        setLoading(true);
        setMessage('');
        try {
            const [qr, key] = await Promise.all([
                getJson<{ svg: string }>(qrCode.url()),
                getJson<{ secretKey: string }>(secretKey.url()),
            ]);
            setSetup({ qrCode: qr.svg, secret: key.secretKey });
        } catch {
            setMessage(
                'Unable to load setup details. Confirm your password or sign in again and retry.',
            );
        } finally {
            setLoading(false);
        }
    }

    async function revealCodes() {
        setLoading(true);
        setMessage('');
        try {
            setCodes(await getJson<string[]>(recoveryCodes.url()));
        } catch {
            setMessage(
                'Unable to load recovery codes. Confirm your password or sign in again and retry.',
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="space-y-4 border-t pt-6">
            <Heading
                variant="small"
                title="Two-factor authentication"
                description="Use an authenticator to protect your account. Administration requires two-factor authentication."
            />
            {message && (
                <p role="alert" className="text-sm text-destructive">
                    {message}
                </p>
            )}
            {!state.passwordConfirmed && (
                <p className="text-sm text-muted-foreground">
                    You may be asked to confirm your password before changing
                    these settings.
                </p>
            )}

            {!state.pending && !state.enabled && (
                <Form {...enable.form()}>
                    {({ processing }) => (
                        <Button type="submit" disabled={processing}>
                            Set up two-factor authentication
                        </Button>
                    )}
                </Form>
            )}

            {state.pending && (
                <div className="space-y-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => void revealSetup()}
                        disabled={loading}
                    >
                        Show setup code
                    </Button>
                    {setup && (
                        <div className="space-y-2">
                            <img
                                className="size-40 bg-white p-2"
                                src={
                                    'data:image/svg+xml,' +
                                    encodeURIComponent(setup.qrCode)
                                }
                                alt="Two-factor authentication setup QR code"
                            />
                            <p className="text-sm">
                                Manual setup key{' '}
                                <code className="break-all">
                                    {setup.secret}
                                </code>
                            </p>
                        </div>
                    )}
                    <Form
                        {...confirm.form()}
                        errorBag="confirmTwoFactorAuthentication"
                        resetOnError
                        onSuccess={() => setSetup(undefined)}
                        className="space-y-3"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="grid max-w-xs gap-2">
                                    <Label htmlFor="code">
                                        Authentication code
                                    </Label>
                                    <Input
                                        id="code"
                                        name="code"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        required
                                    />
                                    <InputError message={errors.code} />
                                </div>
                                <Button type="submit" disabled={processing}>
                                    Confirm setup
                                </Button>
                            </>
                        )}
                    </Form>
                </div>
            )}

            {state.enabled && (
                <div className="space-y-4">
                    <p className="text-sm">
                        Two-factor authentication is enabled.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                codes ? setCodes(undefined) : void revealCodes()
                            }
                            disabled={loading}
                        >
                            {codes
                                ? 'Hide recovery codes'
                                : 'Show recovery codes'}
                        </Button>
                        <Form
                            {...regenerateRecoveryCodes.form()}
                            onSuccess={() => setCodes(undefined)}
                        >
                            {({ processing }) => (
                                <Button
                                    type="submit"
                                    variant="outline"
                                    disabled={processing}
                                >
                                    Regenerate recovery codes
                                </Button>
                            )}
                        </Form>
                    </div>
                    {codes && (
                        <div className="space-y-2">
                            <p className="text-sm text-muted-foreground">
                                Save these codes somewhere secure. Each code
                                works once.
                            </p>
                            <ul className="grid gap-1 font-mono text-sm sm:grid-cols-2">
                                {codes.map((code) => (
                                    <li key={code}>{code}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}

            {(state.enabled || state.pending) && (
                <Form
                    {...disable.form()}
                    onBefore={() =>
                        !state.enabled ||
                        window.confirm('Disable two-factor authentication?')
                    }
                    onSuccess={() => {
                        setCodes(undefined);
                        setSetup(undefined);
                    }}
                >
                    {({ errors, processing }) => (
                        <>
                            <InputError message={errors.account} />
                            <Button
                                type="submit"
                                variant="outline"
                                disabled={processing}
                            >
                                {state.pending
                                    ? 'Cancel setup'
                                    : 'Disable two-factor authentication'}
                            </Button>
                        </>
                    )}
                </Form>
            )}
        </section>
    );
}
