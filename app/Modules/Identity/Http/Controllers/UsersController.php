<?php

namespace App\Modules\Identity\Http\Controllers;

use App\Concerns\ProfileValidationRules;
use App\Concerns\ResolvesPerPage;
use App\Http\TableQuery;
use App\Models\User;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\Actions\IdentityChanges;
use App\Modules\Identity\Actions\ManageUsers;
use App\Modules\Identity\Capability;
use App\Modules\Identity\Models\Role;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class UsersController
{
    use ProfileValidationRules;
    use ResolvesPerPage;

    public function index(Request $request, IdentityChanges $changes): Response
    {
        Gate::authorize(Capability::ViewUsers->value);
        $actor = $request->user();
        $canUpdate = $actor->can(Capability::UpdateUsers->value);
        $canDelete = $actor->can(Capability::DeactivateUsers->value);

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::enum(AccountStatus::class)],
            'role' => ['nullable', 'integer'],
            ...TableQuery::rules(['name', 'username', 'email', 'status']),
        ]);

        $table = new TableQuery($filters, 'name');

        return Inertia::render('admin/users', [
            'users' => User::query()->select('id', 'name', 'email', 'status', 'email_verified_at')
                ->selectRaw("coalesce(username, split_part(email, '@', 1)) as username")
                ->with('roles:id,name', 'roles.permissions')
                ->when($filters['search'] ?? null, fn ($query, $search) => $query->whereAny(['name', 'email', 'username'], 'ilike', '%'.$search.'%'))
                ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
                ->when($filters['role'] ?? null, fn ($query, $role) => $query->whereHas('roles', fn ($query) => $query->whereKey($role)))
                ->orderBy($table->sort, $table->direction)->orderBy('id')
                ->paginate($this->perPage($request))->onEachSide(1)->withQueryString()
                ->through(function (User $user) use ($actor, $changes, $canUpdate, $canDelete): array {
                    $manageable = ($canUpdate || $canDelete) && $changes->canManageAccount($actor, $user);

                    return [
                        ...$user->only('id', 'name', 'username', 'email', 'status', 'email_verified_at'),
                        'roles' => $user->roles->map->only('id', 'name')->values(),
                        'can_update' => $manageable && $canUpdate,
                        'can_delete' => $manageable && $canDelete && $actor->isNot($user),
                    ];
                }),
            'roles' => $this->roles(),
            'filters' => $filters,
            'sorting' => $table->sorting(),
        ]);
    }

    public function create(): Response
    {
        Gate::authorize(Capability::ViewUsers->value);

        return Inertia::render('admin/create-user', [
            'roles' => $this->roles(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize(Capability::ViewUsers->value);
        abort_if($request->expectsJson(), 403, config('showcase.disabled_message'));

        return to_route('admin.users.create')->withErrors([
            'creation' => config('showcase.disabled_message'),
        ]);
    }

    public function show(Request $request, User $user, IdentityChanges $changes): Response
    {
        Gate::authorize(Capability::ViewUsers->value);
        $actor = $request->user();
        $manageable = $changes->canManageAccount($actor, $user);
        $roleOptions = Role::query()->where('guard_name', 'web')->with('permissions')->orderBy('name')->get()
            ->filter(fn (Role $role): bool => ($role->name !== Role::SUPER_ADMIN || $actor->hasRole(Role::SUPER_ADMIN, 'web'))
                && $changes->canManageGrants($actor, $role->permissions->pluck('name')))
            ->map->only('id', 'name')->values();

        return Inertia::render('admin/user', [
            'account' => [
                ...$user->only('id', 'uuid', 'name', 'email', 'status', 'email_verified_at'),
                'username' => $user->username ?? Str::before($user->email, '@'),
                'demo_email' => array_key_exists($user->email, config('showcase.accounts')),
                'roles' => $user->roles->map->only('id', 'name')->values(),
                'permissions' => $user->getPermissionsViaRoles()->pluck('name')
                    ->filter(fn (string $name): bool => Capability::tryFrom($name) !== null)->unique()->values(),
            ],
            'roles' => $roleOptions,
            'can' => [
                'update' => $manageable && $actor->can(Capability::UpdateUsers->value),
                'assign' => $manageable && $actor->isNot($user) && $actor->can(Capability::AssignRoles->value),
                'status' => $manageable && $actor->can(Capability::DeactivateUsers->value),
                'reset' => $manageable && $actor->can(Capability::ResetUserPasswords->value),
            ],
        ]);
    }

    public function update(Request $request, User $user, ManageUsers $users, IdentityChanges $changes): RedirectResponse
    {
        Gate::authorize(Capability::UpdateUsers->value);
        $request->merge(['email' => Str::lower($request->string('email')->trim()->toString())]);
        $input = $request->validate([
            ...$this->profileRules($user->id),
            'username' => ['sometimes', 'required', 'string', 'max:255'],
            'role_id' => ['sometimes', 'required', 'integer', 'min:1'],
        ]);
        $actor = $request->user();

        if (isset($input['role_id'])) {
            Gate::authorize(Capability::AssignRoles->value);

            $changes->run(function () use ($actor, $user, $users, $input): void {
                $users->updateProfile($actor, $user, $input['name'], $input['email'], $input['username'] ?? null);
                $users->assignRoles($actor, $user, [(int) $input['role_id']]);
            });
        } else {
            $users->updateProfile($actor, $user, $input['name'], $input['email'], $input['username'] ?? null);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'User updated.']);

        return back();
    }

    public function destroy(Request $request, User $user, ManageUsers $users): RedirectResponse
    {
        Gate::authorize(Capability::DeactivateUsers->value);
        $users->delete($request->user(), $user);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'User deleted.']);

        return to_route('admin.users.index');
    }

    public function rolesUpdate(Request $request, User $user, ManageUsers $users): RedirectResponse
    {
        Gate::authorize(Capability::AssignRoles->value);
        $users->assignRoles($request->user(), $user, $this->roleIds($request));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'User updated.']);

        return back();
    }

    public function status(Request $request, User $user, ManageUsers $users): RedirectResponse
    {
        Gate::authorize(Capability::DeactivateUsers->value);
        $input = $request->validate(['status' => ['required', Rule::enum(AccountStatus::class)]]);
        $users->changeStatus($request->user(), $user, AccountStatus::from($input['status']));

        return back();
    }

    public function resetPassword(Request $request, User $user, ManageUsers $users): RedirectResponse
    {
        Gate::authorize(Capability::ResetUserPasswords->value);
        $users->requestPasswordReset($request->user(), $user);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Password reset requested.']);

        return back();
    }

    /** @return list<int> */
    private function roleIds(Request $request): array
    {
        $data = $request->validate([
            'role_ids' => ['present', 'array', 'list', 'max:100'],
            'role_ids.*' => ['integer', 'distinct', 'min:1'],
        ]);

        return array_values(array_map('intval', $data['role_ids']));
    }

    /** @return Collection<int, Role> */
    private function roles(): Collection
    {
        return Role::query()->where('guard_name', 'web')->orderBy('name')->get(['id', 'name']);
    }
}
