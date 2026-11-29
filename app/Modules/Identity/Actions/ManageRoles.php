<?php

namespace App\Modules\Identity\Actions;

use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Identity\Capability;
use App\Modules\Identity\Models\Role;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Models\Permission;

class ManageRoles
{
    public function __construct(private IdentityChanges $changes, private RecordAudit $audit) {}

    /** @param list<int>|null $permissionIds */
    public function save(User $actor, ?Role $role, string $name, ?string $description, ?array $permissionIds): Role
    {
        return $this->changes->run(function () use ($actor, $role, $name, $description, $permissionIds): Role {
            $actor = $this->changes->authorize($actor, $role ? Capability::UpdateRoles : Capability::CreateRoles);
            $role = $role ? Role::query()->findOrFail($role->id) : new Role(['guard_name' => 'web']);
            $previous = $role->exists ? $role->permissions : collect();

            if ($role->exists) {
                $this->authorizeRole($actor, $role);
                abort_if($role->is_system && $role->name !== $name, 403);
            }

            if (Role::query()->where('guard_name', 'web')->whereRaw('lower(name) = ?', [Str::lower($name)])
                ->when($role->exists, fn ($query) => $query->whereKeyNot($role->id))->exists()) {
                throw ValidationException::withMessages(['name' => 'A role with this name already exists.']);
            }

            $permissions = $previous;
            if ($permissionIds !== null) {
                $this->changes->authorize($actor, Capability::ManageRolePermissions);
                $permissions = Permission::query()->where('guard_name', 'web')
                    ->whereIn('name', array_column(Capability::cases(), 'value'))
                    ->whereKey($permissionIds)->get();
                if ($permissions->count() !== count($permissionIds)) {
                    throw ValidationException::withMessages(['permission_ids' => 'Select registered permissions.']);
                }

                abort_if($permissions->contains('name', Capability::ManageProtectedRoles->value), 403);
                $this->changes->authorizeGrants($actor, $permissions->pluck('name'));
            }

            $role->fill(['name' => $name, 'description' => $description]);
            $nameChanged = $role->isDirty('name');
            $descriptionChanged = $role->isDirty('description');
            $event = $role->exists ? AuditEvent::RoleUpdated : AuditEvent::RoleCreated;
            $role->save();

            if ($permissionIds !== null) {
                $role->syncPermissions($permissions);
            }

            $this->audit->handle($event, $role->id, $actor->id, [
                'name_changed' => $nameChanged,
                'description_changed' => $descriptionChanged,
                'previous_permission_ids' => array_values($previous->map(fn (Permission $permission): int => (int) $permission->getKey())->all()),
                'permission_ids' => array_values($permissions->map(fn (Permission $permission): int => (int) $permission->getKey())->all()),
            ]);

            return $role;
        });
    }

    public function delete(User $actor, Role $role): void
    {
        $this->changes->run(function () use ($actor, $role): void {
            $actor = $this->changes->authorize($actor, Capability::DeleteRoles);
            $role = Role::query()->findOrFail($role->id);
            $this->authorizeRole($actor, $role);

            if ($role->is_system || $role->users()->exists()) {
                throw ValidationException::withMessages(['role' => 'Only unassigned custom roles can be deleted.']);
            }

            $this->audit->handle(AuditEvent::RoleDeleted, $role->id, $actor->id, [
                'previous_permission_ids' => array_values($role->permissions->map(fn (Permission $permission): int => (int) $permission->getKey())->all()),
            ]);

            $role->delete();
        });
    }

    private function authorizeRole(User $actor, Role $role): void
    {
        abort_if($role->guard_name !== 'web' || $role->name === Role::SUPER_ADMIN || $actor->hasRole($role), 403);
        $this->changes->authorizeGrants($actor, $role->permissions->pluck('name'));
    }
}
