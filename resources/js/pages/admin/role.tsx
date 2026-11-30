import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type {
    ManagedRole,
    PermissionOption,
} from '@/features/identity/admin-controls';
import DeleteRole from '@/features/identity/delete-role';
import RoleForm from '@/features/identity/role-form';
import { index } from '@/routes/admin/roles';

export default function Role({
    role,
    permissions,
    canUpdate,
    canDelete,
}: {
    role: ManagedRole & { permission_ids: number[] };
    permissions: PermissionOption[];
    canUpdate: boolean;
    canDelete: boolean;
}) {
    const title = canUpdate ? `Edit ${role.name}` : role.name;

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title={title} />
            <header className="flex flex-wrap items-start justify-between gap-4">
                <h1 className="text-2xl font-semibold">{title}</h1>
                <Button variant="outline" asChild>
                    <Link href={index()}>
                        <ArrowLeft aria-hidden="true" />
                        Back to roles
                    </Link>
                </Button>
            </header>
            <RoleForm
                key={role.id}
                role={role}
                permissions={permissions}
                editable={canUpdate}
            />
            {canDelete && (
                <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
                    <h2 className="font-semibold">Role management</h2>
                    <DeleteRole role={role} />
                </section>
            )}
        </div>
    );
}
