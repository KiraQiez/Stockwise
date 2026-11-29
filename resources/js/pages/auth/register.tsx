import { Head, Link } from '@inertiajs/react';
import { CircleAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { login } from '@/routes';

export default function Register() {
    return (
        <>
            <Head title="Registration disabled" />
            <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Registration is disabled</AlertTitle>
                <AlertDescription>
                    Use a demo account to explore StockWise.
                </AlertDescription>
            </Alert>
            <Button asChild className="w-full">
                <Link href={login()}>View demo accounts</Link>
            </Button>
        </>
    );
}

Register.layout = {
    title: 'Create an account',
};
