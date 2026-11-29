<?php

namespace App\Modules\Identity\Http\Controllers;

use App\Concerns\ProfileValidationRules;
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

    public function index(Request $request): Response
    {
        Gate::authorize(Capability::ViewUsers->value);
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::enum(AccountStatus::class)],
            'role' => ['nullable', 'integer'],
        ]);

        return Inertia::render('admin/users', [
            'users' => User::query()->select('id', 'name', 'email', 'status', 'email_verified_at')
                ->with('roles:id,name')
                ->when($filters['search'] ?? null, fn ($query, $search) => $query->whereAny(['name', 'email'], 'ilike', '%'.$search.'%'))
                ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
                ->when($filters['role'] ?? null, fn ($query, $role) => $query->whereHas('roles', fn ($query) => $query->whereKey($role)))
                ->orderBy('name')->orderBy('id')->paginate(25)->withQueryString(),
            'roles' => $this->roles(),
            'filters' => $filters,
            'canCreate' => $request->user()->can(Capability::CreateUsers->value),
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
                ...$user->only('id', 'name', 'email', 'status', 'email_verified_at'),
                'demo_email' => array_key_exists($user->email, config('showcase.accounts')),
                'roles' => $user->roles->map->only('id', 'name')->values(),
                'permissions' => $user->getPermissionsViaRoles()->pluck('name')
                    ->filter(fn (string $name): bool => Capability::tryFrom($name) !== null)->unique()->values(),
            ],
            'roles' => $roleOptions,
            'can' => [
                'update' => $manageable && $actor->can(Capability::UpdateUsers->value),
                'approve' => $manageable && $actor->isNot($user) && $actor->can(Capability::ApproveUsers->value) && $actor->can(Capability::AssignRoles->value),
                'assign' => $manageable && $actor->isNot($user) && $actor->can(Capability::AssignRoles->value),
                'status' => $manageable && $actor->can(Capability::DeactivateUsers->value),
                'reset' => $manageable && $actor->can(Capability::ResetUserPasswords->value),
            ],
        ]);
    }

    public function store(Request $request, ManageUsers $users): RedirectResponse
    {
        Gate::authorize(Capability::CreateUsers->value);
        $request->merge(['email' => Str::lower($request->string('email')->trim()->toString())]);
        $input = $request->validate($this->profileRules());
        $user = $users->create($request->user(), $input['name'], $input['email']);

        return to_route('admin.users.show', $user);
    }

    public function update(Request $request, User $user, ManageUsers $users): RedirectResponse
    {
        Gate::authorize(Capability::UpdateUsers->value);
        $request->merge(['email' => Str::lower($request->string('email')->trim()->toString())]);
        $input = $request->validate($this->profileRules($user->id));
        $users->updateProfile($request->user(), $user, $input['name'], $input['email']);

        return back();
    }

    public function approve(Request $request, User $user, ManageUsers $users): RedirectResponse
    {
        Gate::authorize(Capability::ApproveUsers->value);
        $users->assignRoles($request->user(), $user, $this->roleIds($request), approve: true);

        return back();
    }

    public function rolesUpdate(Request $request, User $user, ManageUsers $users): RedirectResponse
    {
        Gate::authorize(Capability::AssignRoles->value);
        $users->assignRoles($request->user(), $user, $this->roleIds($request));

        return back();
    }

    public function status(Request $request, User $user, ManageUsers $users): RedirectResponse
    {
        Gate::authorize(Capability::DeactivateUsers->value);
        $input = $request->validate(['status' => ['required', Rule::enum(AccountStatus::class)->only([AccountStatus::Active, AccountStatus::Inactive])]]);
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
