import { Form, Head } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
    return (
        <>
            <Head title="Verify your email" />
            <p className="text-sm text-muted-foreground">
                Open the verification link sent to your email. You can request a
                new link below.
            </p>
            {status === 'verification-link-sent' && (
                <p role="status" className="text-sm">
                    A new verification link was sent.
                </p>
            )}
            <div className="space-y-3">
                <Form {...send.form()}>
                    {({ processing }) => (
                        <Button
                            type="submit"
                            disabled={processing}
                            className="w-full"
                        >
                            Resend verification email
                        </Button>
                    )}
                </Form>
                <Form {...logout.form()}>
                    <Button type="submit" variant="outline" className="w-full">
                        Sign out
                    </Button>
                </Form>
            </div>
        </>
    );
}

VerifyEmail.layout = {
    title: 'Verify your email',
};
