import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Field } from '@/features/identity/admin-controls';
import type {
    ManagedRole,
    PermissionOption,
} from '@/features/identity/admin-controls';
import { index, store, update } from '@/routes/admin/roles';

const permissionLabels: Record<string, string> = {
    'inventory.view': 'View inventory',
    'inventory.receive': 'Receive stock',
    'inventory.dispatch': 'Dispatch and reserve stock',
    'inventory.adjust': 'Adjust stock',
    'inventory.transfer': 'Manage transfers',
    'inventory.transfer_receive': 'Receive transfers',
    'inventory.reconcile': 'Reconcile stock',
    'inventory.manage_thresholds': 'Manage low-stock thresholds',
    'products.view': 'View catalog',
    'products.create': 'Create catalog records',
    'products.update': 'Edit catalog records',
    'products.archive': 'Archive products',
    'warehouses.view': 'View warehouses',
    'warehouses.manage': 'Manage warehouses and locations',
    'roles.assign': 'Assign roles to users',
    'roles.create': 'Create roles',
    'roles.delete': 'Delete roles',
    'roles.manage_permissions': 'Change role permissions',
    'roles.manage_protected': 'Manage protected roles',
    'roles.update': 'Edit roles',
    'roles.view': 'View roles',
    'users.deactivate': 'Change account status',
    'users.reset_password': 'Send password reset links',
    'users.update': 'Edit users',
    'users.view': 'View users',
};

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
    const permissionError = Object.entries(form.errors).find(
        ([key]) =>
            key === 'permission_ids' || key.startsWith('permission_ids.'),
    )?.[1];

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!editable || form.processing) {
            return;
        }

        form.transform(({ permission_ids, ...data }) =>
            canAssign ? { ...data, permission_ids } : data,
        );
        form.submit(role ? update(role.id) : store());
    }

    function choose(ids: number[], checked: boolean) {
        form.setData(({ permission_ids, ...data }) => ({
            ...data,
            permission_ids: checked
                ? [...new Set([...permission_ids, ...ids])]
                : permission_ids.filter((id) => !ids.includes(id)),
        }));
    }

    return (
        <form
            onSubmit={submit}
            className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
        >
            <div className="min-w-0 divide-y overflow-hidden rounded-lg border bg-card">
                <section
                    id="role-details"
                    className="min-w-0 space-y-5 p-4 sm:p-6"
                >
                    <h2 className="font-semibold">Role details</h2>
                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                            <Field
                                label="Role name"
                                name="name"
                                value={form.data.name}
                                readOnly={!editable || role?.is_system}
                                disabled={form.processing}
                                required
                                maxLength={255}
                                aria-invalid={Boolean(form.errors.name)}
                                aria-describedby={
                                    form.errors.name
                                        ? 'role-name-error'
                                        : undefined
                                }
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                            />
                            <InputError
                                id="role-name-error"
                                message={form.errors.name}
                            />
                        </div>
                        <div className="space-y-2">
                            <Field
                                label="Description"
                                name="description"
                                value={form.data.description}
                                placeholder={editable ? 'Optional' : undefined}
                                readOnly={!editable}
                                disabled={form.processing}
                                maxLength={500}
                                aria-invalid={Boolean(form.errors.description)}
                                aria-describedby={
                                    form.errors.description
                                        ? 'role-description-error'
                                        : undefined
                                }
                                onChange={(event) =>
                                    form.setData(
                                        'description',
                                        event.target.value,
                                    )
                                }
                            />
                            <InputError
                                id="role-description-error"
                                message={form.errors.description}
                            />
                        </div>
                    </div>
                </section>
                <section className="min-w-0 space-y-4 bg-muted/25 p-4 sm:p-6">
                    <div className="space-y-1">
                        <h2 className="font-semibold">Permissions</h2>
                        <p className="text-sm text-muted-foreground">
                            {editable && canAssign
                                ? 'Turn on the permissions this role should grant. Changes apply when you save.'
                                : 'Permissions are read-only for this role.'}
                        </p>
                    </div>
                    <InputError message={permissionError} />
                    {groups.size === 0 && (
                        <p className="text-sm text-muted-foreground">
                            No permissions available.
                        </p>
                    )}
                    <div className="grid gap-4 md:grid-cols-2">
                        {Array.from(groups, ([module, options]) => {
                            const assignableIds = options
                                .filter((permission) => permission.assignable)
                                .map((permission) => permission.id);
                            const allSelected = assignableIds.every((id) =>
                                form.data.permission_ids.includes(id),
                            );

                            return (
                                <section
                                    key={module}
                                    className="rounded-lg border bg-card"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b px-3 py-2">
                                        <h3 className="text-sm font-medium capitalize">
                                            {module}
                                        </h3>
                                        {editable &&
                                            assignableIds.length > 0 && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="ghost"
                                                    disabled={form.processing}
                                                    onClick={() =>
                                                        choose(
                                                            assignableIds,
                                                            !allSelected,
                                                        )
                                                    }
                                                >
                                                    {allSelected
                                                        ? 'Turn all off'
                                                        : 'Turn all on'}
                                                    <span className="sr-only">
                                                        {' '}
                                                        for {module}
                                                    </span>
                                                </Button>
                                            )}
                                    </div>
                                    <ul className="divide-y">
                                        {options.map((permission) => (
                                            <li key={permission.id}>
                                                <PermissionSwitch
                                                    label={permissionLabel(
                                                        permission.name,
                                                    )}
                                                    checked={form.data.permission_ids.includes(
                                                        permission.id,
                                                    )}
                                                    locked={
                                                        !editable ||
                                                        !permission.assignable
                                                    }
                                                    disabled={form.processing}
                                                    onChange={(checked) =>
                                                        choose(
                                                            [permission.id],
                                                            checked,
                                                        )
                                                    }
                                                />
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            );
                        })}
                    </div>
                </section>
                {editable && (
                    <div className="flex flex-wrap justify-end gap-2 px-4 py-3 sm:px-6">
                        <Button variant="outline" asChild>
                            <Link href={index()}>Cancel</Link>
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {role ? 'Save role' : 'Create role'}
                        </Button>
                    </div>
                )}
            </div>
            <RolePreview
                name={form.data.name}
                description={form.data.description}
                isSystem={role?.is_system ?? false}
                permissions={permissions.filter((permission) =>
                    form.data.permission_ids.includes(permission.id),
                )}
                total={permissions.length}
            />
        </form>
    );
}

function permissionLabel(name: string): string {
    return permissionLabels[name] ?? name;
}

function RolePreview({
    name,
    description,
    isSystem,
    permissions,
    total,
}: {
    name: string;
    description: string;
    isSystem: boolean;
    permissions: PermissionOption[];
    total: number;
}) {
    const groups = Map.groupBy(
        permissions,
        (permission) => permission.name.split('.')[0],
    );

    return (
        <aside
            aria-label="Role preview"
            className="space-y-4 rounded-lg border bg-card p-4 sm:p-6 lg:sticky lg:top-4"
        >
            <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold">Preview</h2>
                {isSystem && (
                    <span className="rounded-md border px-2 py-0.5 text-xs text-muted-foreground">
                        System role
                    </span>
                )}
            </div>
            <div className="space-y-1">
                <p className="font-medium break-words">
                    {name.trim() || (
                        <span className="text-muted-foreground">
                            Untitled role
                        </span>
                    )}
                </p>
                <p className="text-sm break-words text-muted-foreground">
                    {description.trim() || 'No description'}
                </p>
            </div>
            <p className="text-sm">
                <span className="font-medium">{permissions.length}</span>
                <span className="text-muted-foreground">
                    {' '}
                    of {total} permissions granted
                </span>
            </p>
            {groups.size === 0 ? (
                <p className="text-sm text-muted-foreground">
                    This role grants no permissions yet.
                </p>
            ) : (
                <div className="space-y-3 border-t pt-4">
                    {Array.from(groups, ([module, options]) => (
                        <section key={module} className="space-y-1">
                            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                {module}
                            </h3>
                            <ul className="space-y-0.5 text-sm">
                                {options.map((permission) => (
                                    <li key={permission.id}>
                                        {permissionLabel(permission.name)}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            )}
        </aside>
    );
}

function PermissionSwitch({
    label,
    checked,
    locked,
    disabled,
    onChange,
}: {
    label: string;
    checked: boolean;
    locked: boolean;
    disabled: boolean;
    onChange: (checked: boolean) => void;
}) {
    return (
        <label className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm has-disabled:cursor-default">
            <span className="min-w-0 flex-1">
                {label}
                {locked && (
                    <span className="block text-xs text-muted-foreground">
                        Read only
                    </span>
                )}
            </span>
            <input
                type="checkbox"
                role="switch"
                className="peer sr-only"
                checked={checked}
                disabled={locked || disabled}
                onChange={(event) => onChange(event.target.checked)}
            />
            <span
                aria-hidden="true"
                className="relative h-6 w-11 shrink-0 rounded-md border border-input bg-muted peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 after:absolute after:top-0.5 after:left-0.5 after:size-4.5 after:rounded-sm after:bg-muted-foreground after:content-[''] peer-checked:after:translate-x-5 peer-checked:after:bg-primary-foreground"
            />
            <span
                aria-hidden="true"
                className="w-6 shrink-0 text-xs font-medium text-muted-foreground peer-checked:text-foreground"
            >
                {checked ? 'On' : 'Off'}
            </span>
        </label>
    );
}
