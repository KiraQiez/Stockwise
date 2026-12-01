import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { SectionSelector } from '@/components/section-selector';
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
        <div className="workspace-page">
            <Head title={title} />
            <header className="space-y-4">
                <h1 className="page-title">{title}</h1>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <SectionSelector
                        label="Access and permission"
                        section={section}
                        sections={sections}
                    />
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
