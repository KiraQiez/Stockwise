import { Head } from '@inertiajs/react';
import { BackButton } from '@/components/back-button';
import type { PermissionOption } from '@/features/identity/admin-controls';
import RoleForm from '@/features/identity/role-form';
import { index } from '@/routes/admin/roles';

export default function CreateRole({
    permissions,
}: {
    permissions: PermissionOption[];
}) {
    return (
        <div className="workspace-page">
            <Head title="Create role" />
            <header className="flex flex-wrap items-start justify-between gap-4">
                <h1 className="page-title">Create role</h1>
                <BackButton href={index()} />
            </header>
            <RoleForm permissions={permissions} />
        </div>
    );
}
