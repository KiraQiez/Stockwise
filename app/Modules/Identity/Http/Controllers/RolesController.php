<?php

namespace App\Modules\Identity\Http\Controllers;

use App\Concerns\ResolvesPerPage;
use App\Http\TableQuery;
use App\Models\User;
use App\Modules\Identity\Actions\IdentityChanges;
use App\Modules\Identity\Actions\ManageRoles;
use App\Modules\Identity\Capability;
use App\Modules\Identity\Models\Role;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;

class RolesController
{
    use ResolvesPerPage;

    public function index(Request $request, IdentityChanges $changes): Response
    {
        Gate::authorize(Capability::ViewRoles->value);
        $actor = $request->user();
        $canUpdate = $actor->can(Capability::UpdateRoles->value);
        $canDelete = $actor->can(Capability::DeleteRoles->value);

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            ...TableQuery::rules(['name', 'description', 'users_count']),
        ]);
        $table = new TableQuery($filters, 'name');

        return Inertia::render('admin/roles', [
            'roles' => Role::query()->where('guard_name', 'web')->select('id', 'name', 'description', 'is_system')
                ->with('permissions')
                ->when($filters['search'] ?? null, fn ($query, $search) => $query->whereAny(['name', 'description'], 'ilike', '%'.$search.'%'))
                ->withCount('users')->orderBy($table->sort, $table->direction)->orderBy('id')
                ->paginate($this->perPage($request))->onEachSide(1)->withQueryString()
                ->through(function (Role $role) use ($actor, $changes, $canUpdate, $canDelete): array {
                    $manageable = ($canUpdate || $canDelete) && $this->canManageRole($actor, $role, $changes);

                    return [
                        ...$role->only('id', 'name', 'description', 'is_system', 'users_count'),
                        'can_update' => $manageable && $canUpdate,
                        'can_delete' => $manageable && $canDelete && ! $role->is_system && $role->users_count === 0,
                    ];
                }),
            'filters' => $filters,
            'sorting' => $table->sorting(),
            'canCreate' => $actor->can(Capability::CreateRoles->value),
        ]);
    }

    public function create(Request $request): Response
    {
        Gate::authorize(Capability::ViewRoles->value);
        Gate::authorize(Capability::CreateRoles->value);

        return Inertia::render('admin/create-role', [
            'permissions' => $this->permissionOptions($request->user()),
        ]);
    }

    public function show(Request $request, Role $role, IdentityChanges $changes): Response
    {
        Gate::authorize(Capability::ViewRoles->value);
        abort_unless($role->guard_name === 'web', 404);
        $actor = $request->user();
        $manageable = $this->canManageRole($actor, $role, $changes);

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            ...TableQuery::rules(['name', 'email', 'status']),
        ]);
        $table = new TableQuery($filters, 'name');

        return Inertia::render('admin/role', [
            'role' => [
                ...$role->only('id', 'name', 'description', 'is_system'),
                'permission_ids' => $role->permissions
                    ->filter(fn (Permission $permission): bool => Capability::tryFrom($permission->name) !== null)
                    ->pluck('id')->values(),
            ],
            'permissions' => $this->permissionOptions($actor),
            'members' => $role->users()
                ->when($filters['search'] ?? null, fn ($query, $search) => $query->whereAny(['users.name', 'users.email'], 'ilike', '%'.$search.'%'))
                ->orderBy('users.'.$table->sort, $table->direction)->orderBy('users.id')
                ->paginate($this->perPage($request), ['users.id', 'users.name', 'users.email', 'users.status'])->onEachSide(1)->withQueryString(),
            'filters' => $filters,
            'sorting' => $table->sorting(),
            'canUpdate' => $manageable && $actor->can(Capability::UpdateRoles->value),
            'canDelete' => $manageable && ! $role->is_system && ! $role->users()->exists() && $actor->can(Capability::DeleteRoles->value),
        ]);
    }

    public function store(Request $request, ManageRoles $roles): RedirectResponse
    {
        Gate::authorize(Capability::CreateRoles->value);
        $input = $this->validateRole($request);
        $role = $roles->save($request->user(), null, $input['name'], $input['description'], $input['permission_ids']);

        return to_route('admin.roles.show', $role);
    }

    public function update(Request $request, Role $role, ManageRoles $roles): RedirectResponse
    {
        Gate::authorize(Capability::UpdateRoles->value);
        $input = $this->validateRole($request, $role);
        $roles->save($request->user(), $role, $input['name'], $input['description'], $input['permission_ids']);

        return back();
    }

    public function destroy(Request $request, Role $role, ManageRoles $roles): RedirectResponse
    {
        Gate::authorize(Capability::DeleteRoles->value);
        $roles->delete($request->user(), $role);

        return to_route('admin.roles.index');
    }

    private function canManageRole(User $actor, Role $role, IdentityChanges $changes): bool
    {
        return $role->name !== Role::SUPER_ADMIN && ! $actor->hasRole($role)
            && $changes->canManageGrants($actor, $role->permissions->pluck('name'));
    }

    /** @return array{name: string, description: ?string, permission_ids: list<int>|null} */
    private function validateRole(Request $request, ?Role $role = null): array
    {
        $uniqueName = Rule::unique(Role::class)->where('guard_name', 'web');
        if ($role) {
            $uniqueName->ignore($role->id);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255', $uniqueName],
            'description' => ['nullable', 'string', 'max:500'],
            'permission_ids' => ['sometimes', 'array', 'list', 'max:100'],
            'permission_ids.*' => ['integer', 'distinct', 'min:1'],
        ]);

        return [
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'permission_ids' => isset($data['permission_ids']) ? array_values(array_map('intval', $data['permission_ids'])) : null,
        ];
    }

    /** @return list<array{id: int, name: string, assignable: bool}> */
    private function permissionOptions(User $actor): array
    {
        return array_values(Permission::query()->where('guard_name', 'web')
            ->whereIn('name', array_column(Capability::cases(), 'value'))->orderBy('name')->get()
            ->map(fn (Permission $permission): array => [
                'id' => (int) $permission->getKey(),
                'name' => $permission->name,
                'assignable' => $permission->name !== Capability::ManageProtectedRoles->value
                    && $actor->can(Capability::ManageRolePermissions->value)
                    && $actor->can($permission->name),
            ])->all());
    }
}
