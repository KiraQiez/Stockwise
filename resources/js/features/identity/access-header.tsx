import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { index as roles } from '@/routes/admin/roles';
import { index as users } from '@/routes/admin/users';

const title = 'Access & Permission';

export default function AccessHeader({
    section,
    children,
}: {
    section: 'Users' | 'Roles';
    children?: ReactNode;
}) {
    const { can } = usePage().props.auth;
    const sections = [
        { label: 'Users', href: users(), visible: can.viewUsers },
        { label: 'Roles', href: roles(), visible: can.viewRoles },
    ];

    return (
        <header className="space-y-4">
            <Head title={title} />
            <h1 className="text-2xl font-semibold">{title}</h1>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <nav
                    aria-label="Access and permission"
                    className="inline-flex gap-1 rounded-full border bg-muted/50 p-1"
                >
                    {sections
                        .filter(({ visible }) => visible)
                        .map(({ label, href }) => (
                            <Link
                                key={label}
                                href={href}
                                aria-current={
                                    section === label ? 'page' : undefined
                                }
                                className={cn(
                                    'rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                    section === label &&
                                        'bg-background text-foreground shadow-xs',
                                )}
                            >
                                {label}
                            </Link>
                        ))}
                </nav>
                {children}
            </div>
        </header>
    );
}
