import { Head } from '@inertiajs/react';
import { PackageOpen } from 'lucide-react';
import { dashboard } from '@/routes';

export default function Dashboard() {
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
                    <h2 className="font-medium">No warehouse activity yet</h2>
                    <p className="max-w-sm text-sm text-muted-foreground">
                        Inventory summaries will appear here as warehouse
                        operations are added.
                    </p>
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
