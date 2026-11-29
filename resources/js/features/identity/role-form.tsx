import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Errors, Field } from '@/features/identity/admin-controls';
import type {
    ManagedRole,
    PermissionOption,
} from '@/features/identity/admin-controls';
import { store, update } from '@/routes/admin/roles';

export default function RoleForm({
    role,
    permissions,
    editable = true,
}: {
    role?: ManagedRole & { permission_ids: number[] };
    permissions: PermissionOption[];
    editable?: boolean;
}) {
    const form = useForm({
        name: role?.name ?? '',
        description: role?.description ?? '',
        permission_ids: role?.permission_ids ?? [],
    });
    const groups = Map.groupBy(
        permissions,
        (permission) => permission.name.split('.')[0],
    );
    const canAssign = permissions.some((permission) => permission.assignable);

    function submit(event: FormEvent) {
        event.preventDefault();
        form.transform(({ permission_ids, ...data }) =>
            canAssign ? { ...data, permission_ids } : data,
        );
        form.submit(role ? update(role.id) : store());
    }

    function choose(ids: number[], checked: boolean) {
        form.setData(
            'permission_ids',
            checked
                ? [...new Set([...form.data.permission_ids, ...ids])]
                : form.data.permission_ids.filter((id) => !ids.includes(id)),
        );
    }

    return (
        <form onSubmit={submit} className="space-y-4">
            {editable && (
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                        label="Role name"
                        value={form.data.name}
                        readOnly={role?.is_system}
                        required
                        onChange={(event) =>
                            form.setData('name', event.target.value)
                        }
                    />
                    <Field
                        label="Description"
                        value={form.data.description}
                        maxLength={500}
                        onChange={(event) =>
                            form.setData('description', event.target.value)
                        }
                    />
                </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
                {Array.from(groups, ([module, options]) => {
                    const grantable = options
                        .filter((permission) => permission.assignable)
                        .map((permission) => permission.id);
                    const allSelected = grantable.every((id) =>
                        form.data.permission_ids.includes(id),
                    );
                    return (
                        <fieldset
                            key={module}
                            className="space-y-2 rounded-md border p-3"
                        >
                            <legend className="px-1 font-medium capitalize">
                                {module}
                            </legend>
                            {editable && grantable.length > 0 && (
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={allSelected}
                                        onChange={(event) =>
                                            choose(
                                                grantable,
                                                event.target.checked,
                                            )
                                        }
                                    />
                                    Select all available
                                </label>
                            )}
                            {options.map((permission) => (
                                <label
                                    key={permission.id}
                                    className="flex items-center gap-2 text-sm"
                                >
                                    <input
                                        type="checkbox"
                                        checked={form.data.permission_ids.includes(
                                            permission.id,
                                        )}
                                        disabled={
                                            !editable || !permission.assignable
                                        }
                                        onChange={(event) =>
                                            choose(
                                                [permission.id],
                                                event.target.checked,
                                            )
                                        }
                                    />
                                    {permission.name}
                                </label>
                            ))}
                        </fieldset>
                    );
                })}
            </div>
            <Errors errors={form.errors} />
            {editable && (
                <Button type="submit" disabled={form.processing}>
                    {role ? 'Save role' : 'Create role'}
                </Button>
            )}
        </form>
    );
}
