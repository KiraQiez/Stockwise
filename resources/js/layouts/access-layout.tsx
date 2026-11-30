import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { create as createRole, index as roles } from '@/routes/admin/roles';
import { create as createUser, index as users } from '@/routes/admin/users';

const title = 'Access & Permission';

export default function AccessLayout({ children }: { children: ReactNode }) {
    const { component, props } = usePage<{ canCreate?: boolean }>();
    const { viewUsers, viewRoles } = props.auth.can;
    const section = component === 'admin/roles' ? 'Roles' : 'Users';
    const sections = [
        { label: 'Users', href: users(), visible: viewUsers },
        { label: 'Roles', href: roles(), visible: viewRoles },
    ].filter(({ visible }) => visible);

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title={title} />
            <header className="space-y-4">
                <h1 className="text-2xl font-semibold">{title}</h1>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <nav
                        aria-label="Access and permission"
                        className="rounded-md border bg-muted/60 p-1"
                    >
                        <div className="relative flex">
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'pointer-events-none absolute inset-y-0 left-0 rounded-sm bg-primary motion-safe:transition-transform motion-safe:duration-200',
                                    sections.length === 2 ? 'w-1/2' : 'w-full',
                                    sections.length === 2 &&
                                        section === 'Roles' &&
                                        'translate-x-full',
                                )}
                            />
                            {sections.map(({ label, href }) => (
                                <Link
                                    key={label}
                                    href={href}
                                    aria-current={
                                        section === label ? 'page' : undefined
                                    }
                                    className={cn(
                                        'relative inline-flex h-8 w-18 items-center justify-center rounded-sm text-sm font-medium focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-safe:transition-colors',
                                        section === label
                                            ? 'text-primary-foreground'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {label}
                                </Link>
                            ))}
                        </div>
                    </nav>
                    {section === 'Users' ? (
                        <Button asChild>
                            <Link href={createUser()}>Create user</Link>
                        </Button>
                    ) : (
                        props.canCreate && (
                            <Button asChild>
                                <Link href={createRole()}>Create role</Link>
                            </Button>
                        )
                    )}
                </div>
            </header>
            {children}
        </div>
    );
}
