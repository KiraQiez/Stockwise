import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, PackageOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { index as inventory } from '@/routes/inventory';

export default function Dashboard() {
    const { viewInventory } = usePage().props.auth.can;

    return (
        <div className="workspace-page">
            <Head title="Dashboard" />
            <h1 className="page-title">Dashboard</h1>
            <section className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4 workspace-panel p-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:p-6">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                    <PackageOpen aria-hidden="true" className="size-6" />
                </span>
                <div className="min-w-0 space-y-1">
                    <h2 className="text-lg font-semibold">
                        {viewInventory
                            ? 'Warehouse inventory'
                            : 'Warehouse workspace'}
                    </h2>
                    {viewInventory && (
                        <p className="text-sm text-muted-foreground">
                            View stock balances and the inventory ledger.
                        </p>
                    )}
                </div>
                {viewInventory && (
                    <Button
                        asChild
                        className="col-start-2 justify-self-start sm:col-start-auto"
                    >
                        <Link href={inventory()}>
                            Open inventory
                            <ArrowRight aria-hidden="true" />
                        </Link>
                    </Button>
                )}
            </section>
        </div>
    );
}
