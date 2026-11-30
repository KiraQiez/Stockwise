<?php

use App\Models\User;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\Models\Role;
use Database\Seeders\IdentityPermissionsSeeder;

beforeEach(function () {
    $this->seed(IdentityPermissionsSeeder::class);
});

test('bootstrap assigns the first super admin to an existing demo account', function () {
    $user = User::factory()->unverified()->create(['email' => 'superadmin@example.com', 'status' => AccountStatus::Active]);
    $other = User::factory()->unverified()->create(['email' => 'admin@example.com', 'status' => AccountStatus::Active]);

    $this->artisan('stockwise:bootstrap-super-admin', ['email' => $user->email])->assertSuccessful();
    $this->artisan('stockwise:bootstrap-super-admin', ['email' => $other->email])->assertFailed();

    expect($user->refresh()->hasRole(Role::SUPER_ADMIN))->toBeTrue()
        ->and($user->status)->toBe(AccountStatus::Active)
        ->and($other->refresh()->hasRole(Role::SUPER_ADMIN))->toBeFalse();

    $this->actingAs($user)->get(route('admin.users.index'))->assertOk();
});

test('existing stored authenticator settings do not interrupt demo sign-in', function () {
    $user = User::factory()->unverified()->create([
        'email' => 'admin@example.com',
        'two_factor_secret' => encrypt('prior enrollment'),
        'two_factor_confirmed_at' => now(),
    ])->assignRole('Administrator');

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertRedirect(route('dashboard', absolute: false));
    $this->assertAuthenticatedAs($user);
    $this->get(route('admin.users.index'))->assertOk();
    $this->get('/two-factor-challenge')->assertNotFound();
});

test('administration reads require a capability and writes need a recent password', function () {
    $unauthorized = User::factory()->create();
    $this->actingAs($unauthorized)->get(route('admin.users.index'))->assertForbidden();

    $admin = demoIdentityUser(Role::SUPER_ADMIN);
    $this->actingAs($admin)->get(route('admin.users.index'))->assertOk();
    $this->post(route('admin.roles.store'), ['name' => 'New role'])->assertRedirect(route('password.confirm'));
    $this->assertDatabaseMissing('roles', ['name' => 'New role']);
});

test('the last active demo super admin cannot close their account or move their sign-in address', function () {
    $user = User::factory()->unverified()->create(['email' => 'superadmin@example.com'])->assignRole(Role::SUPER_ADMIN);
    User::factory()->create()->assignRole(Role::SUPER_ADMIN);

    $this->actingAs($user)->delete(route('profile.destroy'), ['password' => 'password'])->assertSessionHasErrors('account');
    $this->patch(route('profile.update'), ['name' => $user->name, 'email' => 'changed@example.com'])->assertSessionHasErrors('email');

    expect($user->refresh()->status)->toBe(AccountStatus::Active)
        ->and($user->email)->toBe('superadmin@example.com');
});

test('user creation refuses reserved demo addresses as well', function () {
    $user = demoIdentityUser('Administrator');

    $this->actingAs($user)->withSession(identityProof())
        ->post(route('admin.users.store'), ['name' => 'Reserve', 'email' => 'analyst@example.com'])
        ->assertRedirect(route('admin.users.create'))
        ->assertSessionHasErrors('creation');
    $this->assertDatabaseMissing('users', ['email' => 'analyst@example.com']);
});
