import { Form, Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Errors, Pages } from '@/features/identity/admin-controls';
import type {
    Account,
    ManagedRole,
    Page,
    PermissionOption,
} from '@/features/identity/admin-controls';
import RoleForm from '@/features/identity/role-form';
import { destroy, index } from '@/routes/admin/roles';

type Member = Pick<Account, 'id' | 'name' | 'email' | 'status'>;

export default function Role({
    role,
    permissions,
    members,
    canUpdate,
    canDelete,
}: {
    role: ManagedRole & { permission_ids: number[] };
    permissions: PermissionOption[];
    members: Page<Member>;
    canUpdate: boolean;
    canDelete: boolean;
}) {
    return (
        <div className="max-w-4xl space-y-6 p-4 sm:p-6">
            <Head title={role.name} />
            <Link
                href={index()}
                className="text-sm underline underline-offset-4"
            >
                All roles
            </Link>
            <header className="space-y-1">
                <h1 className="text-2xl font-semibold">{role.name}</h1>
                {role.description && (
                    <p className="text-sm text-muted-foreground">
                        {role.description}
                    </p>
                )}
                {!canUpdate && (
                    <p className="text-sm text-muted-foreground">
                        You can view this role’s permissions.
                    </p>
                )}
            </header>
            <RoleForm
                role={role}
                permissions={permissions}
                editable={canUpdate}
            />
            <section className="space-y-3 rounded-lg border p-4">
                <h2 className="font-semibold">Assigned users</h2>
                <div className="overflow-hidden rounded-lg border">
                    {members.data.length ? (
                        <ul className="divide-y text-sm">
                            {members.data.map((member) => (
                                <li
                                    key={member.id}
                                    className="flex flex-wrap justify-between gap-2 p-3"
                                >
                                    <span>
                                        {member.name} · {member.email}
                                    </span>
                                    <span className="capitalize">
                                        {member.status}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="p-3 text-sm text-muted-foreground">
                            No users are assigned to this role.
                        </p>
                    )}
                    <Pages page={members} />
                </div>
            </section>
            {canDelete && (
                <Form
                    {...destroy.form(role.id)}
                    onBefore={() =>
                        window.confirm('Delete this unassigned role?')
                    }
                    className="space-y-2"
                >
                    {({ errors, processing }) => (
                        <>
                            <Errors errors={errors} />
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={processing}
                            >
                                Delete role
                            </Button>
                        </>
                    )}
                </Form>
            )}
        </div>
    );
}
