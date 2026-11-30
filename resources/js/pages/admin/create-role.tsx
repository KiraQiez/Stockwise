import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PermissionOption } from '@/features/identity/admin-controls';
import RoleForm from '@/features/identity/role-form';
import { index } from '@/routes/admin/roles';

export default function CreateRole({
    permissions,
}: {
    permissions: PermissionOption[];
}) {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <Head title="Create role" />
            <header className="flex flex-wrap items-start justify-between gap-4">
                <h1 className="text-2xl font-semibold">Create role</h1>
                <Button variant="outline" asChild>
                    <Link href={index()}>
                        <ArrowLeft aria-hidden="true" />
                        Back to roles
                    </Link>
                </Button>
            </header>
            <RoleForm permissions={permissions} />
        </div>
    );
}
