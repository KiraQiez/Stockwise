<?php

use App\Models\User;
use App\Modules\Identity\Capability;
use App\Modules\Identity\Models\Role;
use Database\Seeders\IdentityPermissionsSeeder;
use Spatie\Permission\Models\Permission;

test('seeding keeps existing role grants and reconciles registered capabilities', function () {
    $this->seed(IdentityPermissionsSeeder::class);
    $administrator = Role::findByName('Administrator', 'web');
    $administrator->syncPermissions([Capability::ViewUsers->value]);

    $this->seed(IdentityPermissionsSeeder::class);

    expect($administrator->fresh()->permissions->pluck('name')->all())->toBe([Capability::ViewUsers->value])
        ->and(Permission::query()->count())->toBe(count(Capability::cases()))
        ->and(Role::findByName(Role::SUPER_ADMIN, 'web')->permissions)->toHaveCount(count(Capability::cases()));
});

test('registered capabilities require a role grant on an active account', function () {
    $this->seed(IdentityPermissionsSeeder::class);
    $user = User::factory()->unverified()->create();
    $role = Role::findByName('Administrator', 'web');
    $role->givePermissionTo(Permission::findOrCreate('not.registered', 'web'));
    $user->assignRole($role);

    expect($user->can(Capability::ViewUsers->value))->toBeTrue()
        ->and($user->can('not.registered'))->toBeFalse();

    $user->removeRole($role);
    $user->givePermissionTo(Capability::ViewUsers->value);

    expect($user->fresh()->can(Capability::ViewUsers->value))->toBeFalse();
});
