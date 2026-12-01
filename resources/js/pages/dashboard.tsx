import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    BookOpen,
    Boxes,
    Package,
    ShieldCheck,
    Tags,
    Warehouse,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { index as roles } from '@/routes/admin/roles';
import { index as users } from '@/routes/admin/users';
import { index as products } from '@/routes/catalog/products';
import { index as references } from '@/routes/catalog/references';
import { history, index as inventory } from '@/routes/inventory';
import { index as warehouses } from '@/routes/warehouses';
import type { NavItem } from '@/types';

type Shortcut = Pick<NavItem, 'href' | 'title'> & {
    icon: LucideIcon;
    description: string;
    visible: boolean;
};

export default function Dashboard() {
    const can = usePage().props.auth.can;
    const shortcuts: Shortcut[] = [
        {
            title: 'Ledger',
            description: 'Trace receipts, counts, and other stock movements.',
            icon: BookOpen,
            href: history(),
            visible: can.viewInventory,
        },
        {
            title: 'Products',
            description: 'Find products by SKU and view their catalog details.',
            icon: Package,
            href: products(),
            visible: can.viewProducts,
        },
        {
            title: 'Warehouses',
            description: 'Review warehouses, managers, and storage locations.',
            icon: Warehouse,
            href: warehouses(),
            visible: can.viewWarehouses,
        },
        {
            title: 'Categories and units',
            description: 'Browse product categories and units of measure.',
            icon: Tags,
            href: references(),
            visible: can.viewProducts,
        },
        {
            title: 'Access & Permission',
            description: 'Review user access and role permissions.',
            icon: ShieldCheck,
            href: can.viewUsers ? users() : roles(),
            visible: can.viewUsers || can.viewRoles,
        },
    ];
    const visible = shortcuts.filter((shortcut) => shortcut.visible);

    return (
        <div className="workspace-page">
            <Head title="Dashboard" />
            <h1 className="page-title">Dashboard</h1>
            {can.viewInventory && (
                <section className="grid items-start gap-5 rounded-2xl border border-accent-foreground/15 bg-accent px-5 py-6 text-accent-foreground sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:px-7 sm:py-8">
                    <span className="grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground">
                        <Boxes aria-hidden="true" className="size-6" />
                    </span>
                    <div className="space-y-1">
                        <h2 className="text-2xl font-semibold tracking-tight">
                            Stock balances
                        </h2>
                        <p className="max-w-md text-sm leading-relaxed">
                            Review stock on hand and capacity across your
                            warehouses.
                        </p>
                    </div>
                    <Button asChild className="w-fit">
                        <Link href={inventory()}>
                            Open inventory
                            <ArrowUpRight aria-hidden="true" />
                        </Link>
                    </Button>
                </section>
            )}
            {visible.length > 0 ? (
                <ul
                    aria-label="Workspace shortcuts"
                    className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
                >
                    {visible.map(({ title, description, icon: Icon, href }) => (
                        <li key={title}>
                            <Link
                                href={href}
                                className="group flex h-full items-start gap-3 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/45 hover:bg-accent/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-5"
                            >
                                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-primary">
                                    <Icon
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </span>
                                <div className="min-w-0 flex-1 space-y-1">
                                    <h2 className="font-semibold">{title}</h2>
                                    <p className="text-sm leading-relaxed text-muted-foreground">
                                        {description}
                                    </p>
                                </div>
                                <ArrowUpRight
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                                />
                            </Link>
                        </li>
                    ))}
                </ul>
            ) : (
                !can.viewInventory && (
                    <p className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
                        Your account has no workspace access.
                    </p>
                )
            )}
        </div>
    );
}
