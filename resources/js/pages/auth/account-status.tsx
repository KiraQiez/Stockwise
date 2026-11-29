import { Form, Head } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { logout } from '@/routes';

export default function AccountStatus() {
    return (
        <>
            <Head title="Account pending approval" />
            <p className="text-sm text-muted-foreground">
                Your email is verified. An administrator must approve your
                account before you can use StockWise.
            </p>
            <Form {...logout.form()}>
                <Button type="submit" variant="outline" className="w-full">
                    Sign out
                </Button>
            </Form>
        </>
    );
}

AccountStatus.layout = {
    title: 'Account pending approval',
};
