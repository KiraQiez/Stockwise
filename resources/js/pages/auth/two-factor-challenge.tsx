import { Form, Head } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { store } from '@/routes/two-factor/login';

export default function TwoFactorChallenge() {
    const [recovery, setRecovery] = useState(false);
    const name = recovery ? 'recovery_code' : 'code';

    return (
        <>
            <Head title="Two-factor authentication" />
            <Form
                {...store.form()}
                resetOnError
                className="space-y-4"
                key={name}
            >
                {({ errors, processing }) => (
                    <>
                        <div className="grid gap-2">
                            <Label htmlFor={name}>
                                {recovery
                                    ? 'Recovery code'
                                    : 'Authentication code'}
                            </Label>
                            <Input
                                id={name}
                                name={name}
                                autoComplete="one-time-code"
                                inputMode={recovery ? 'text' : 'numeric'}
                                required
                                autoFocus
                            />
                            <InputError message={errors[name]} />
                        </div>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="w-full"
                        >
                            Sign in
                        </Button>
                    </>
                )}
            </Form>
            <Button
                type="button"
                variant="link"
                onClick={() => setRecovery(!recovery)}
            >
                {recovery
                    ? 'Use an authentication code'
                    : 'Use a recovery code'}
            </Button>
        </>
    );
}

TwoFactorChallenge.layout = {
    title: 'Two-factor authentication',
    description:
        'Use a code from your authenticator or one of your recovery codes.',
};
