import { Head } from '@inertiajs/react';
import type { PermissionOption } from '@/features/identity/admin-controls';
import RoleForm from '@/features/identity/role-form';

export default function CreateRole({
    permissions,
}: {
    permissions: PermissionOption[];
}) {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Create role" />
            <h1 className="text-2xl font-semibold">Create role</h1>
            <RoleForm permissions={permissions} />
        </div>
    );
}
