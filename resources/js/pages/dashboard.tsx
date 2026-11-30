import { Head, Link, usePage } from '@inertiajs/react';
import { PackageOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { index as inventory } from '@/routes/inventory';
import { dashboard } from '@/routes';

export default function Dashboard() {
    const { viewInventory } = usePage().props.auth.can;

    return (
        <>
            <Head title="Dashboard" />
            <div className="space-y-6 p-4 sm:p-6">
                <h1 className="text-2xl font-semibold tracking-tight">
                    Dashboard
                </h1>
                <section className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
                    <PackageOpen
                        aria-hidden="true"
                        className="size-8 text-muted-foreground"
                    />
                    {viewInventory ? (
                        <>
                            <h2 className="font-medium">Warehouse inventory</h2>
                            <p className="max-w-sm text-sm text-muted-foreground">
                                View stock balances, transfers, reservations and
                                movement history.
                            </p>
                            <Button asChild variant="outline">
                                <Link href={inventory()}>Open inventory</Link>
                            </Button>
                        </>
                    ) : (
                        <h2 className="font-medium">Warehouse workspace</h2>
                    )}
                </section>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
