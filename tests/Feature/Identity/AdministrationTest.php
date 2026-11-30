<?php

use App\Models\User;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\Capability;
use App\Modules\Identity\Models\Role;
use Database\Seeders\IdentityPermissionsSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;

beforeEach(function () {
    $this->seed(IdentityPermissionsSeeder::class);
});

function demoIdentityUser(string|Role $role): User
{
    return User::factory()->create()->assignRole($role);
}

function identityProof(): array
{
    return ['auth.password_confirmed_at' => now()->getTimestamp()];
}

test('an administrator assigns an existing account roles and records the change', function () {
    $actor = demoIdentityUser('Administrator');
    $user = User::factory()->unverified()->create();
    $role = Role::findByName('Warehouse Staff', 'web');
    $role->givePermissionTo(Permission::findOrCreate('users.approve', 'web'));

    $this->actingAs($actor)->withSession(identityProof())
        ->put(route('admin.users.roles.update', $user), ['role_ids' => [$role->id]])
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'User updated.']);

    expect($user->refresh()->status)->toBe(AccountStatus::Active)
        ->and($user->hasRole($role))->toBeTrue();

    $this->get(route('admin.users.index', ['search' => $user->email, 'status' => 'active', 'role' => $role->id]))
        ->assertInertia(fn (Assert $page) => $page->component('admin/users')->has('users.data', 1)->where('users.data.0.id', $user->id));

    $record = DB::table('audit_records')->where([
        'actor_id' => $actor->id,
        'action' => 'user.roles_changed',
        'subject_id' => $user->id,
    ])->firstOrFail();

    expect(json_decode($record->details, true, flags: JSON_THROW_ON_ERROR))
        ->not->toHaveKey('email');
});

test('the retired approval route is unavailable and protected role grants remain restricted', function () {
    $actor = demoIdentityUser('Administrator');
    $user = User::factory()->unverified()->create();
    $protected = Role::findByName(Role::SUPER_ADMIN, 'web');

    $this->actingAs($actor)->withSession(identityProof())
        ->post('/admin/users/'.$user->id.'/approval')->assertNotFound();
    $this->put(route('admin.users.roles.update', $actor), ['role_ids' => [$protected->id]])->assertForbidden();
    $this->put(route('admin.users.roles.update', $user), ['role_ids' => [$protected->id]])->assertForbidden();

    expect($user->refresh()->status)->toBe(AccountStatus::Active)
        ->and($user->roles)->toHaveCount(0);
});

test('an administrator can open the create role page with grantable permissions', function () {
    $this->actingAs(demoIdentityUser('Administrator'))
        ->get(route('admin.roles.create'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/create-role')
            ->has('permissions')
            ->where('permissions', function ($permissions): bool {
                $options = $permissions->keyBy('name');

                return $options[Capability::ViewRoles->value]['assignable']
                    && ! $options[Capability::ManageProtectedRoles->value]['assignable']
                    && ! $options->has('audit.view');
            }));
});

test('the audit history page is unavailable even to an administrator', function () {
    $this->actingAs(demoIdentityUser('Administrator'))
        ->get('/admin/audit')->assertNotFound();
});

test('the super admin can turn on and delegate protected role management', function () {
    $superAdmin = demoIdentityUser(Role::SUPER_ADMIN);
    $permission = Permission::findByName(Capability::ManageProtectedRoles->value, 'web');
    $delegatedIds = Permission::query()->whereIn('name', array_column(Capability::cases(), 'value'))->pluck('id')->all();

    $this->actingAs($superAdmin)->get(route('admin.roles.create'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('permissions', fn ($options): bool => $options->keyBy('name')[Capability::ManageProtectedRoles->value]['assignable']));

    $this->withSession(identityProof())
        ->post(route('admin.roles.store'), ['name' => 'Protected Role Editor', 'permission_ids' => $delegatedIds])
        ->assertSessionHasNoErrors();
    $role = Role::findByName('Protected Role Editor', 'web');
    $delegate = demoIdentityUser($role);
    expect($delegate->can(Capability::ManageProtectedRoles->value))->toBeTrue();

    $protectedRole = Role::findByName(Role::SUPER_ADMIN, 'web');
    $this->actingAs($delegate)->patch(route('admin.roles.update', $protectedRole), ['name' => Role::SUPER_ADMIN])->assertForbidden();
    $this->put(route('admin.users.roles.update', User::factory()->create()), ['role_ids' => [$protectedRole->id]])->assertForbidden();

    $this->post(route('admin.roles.store'), ['name' => 'Protected Custom Role', 'permission_ids' => [$permission->id]])
        ->assertSessionHasNoErrors();
    $customRole = Role::findByName('Protected Custom Role', 'web');
    expect($customRole->hasPermissionTo($permission))->toBeTrue();

    $this->actingAs(demoIdentityUser('Administrator'))
        ->patch(route('admin.roles.update', $customRole), ['name' => $customRole->name, 'permission_ids' => []])
        ->assertForbidden();
    $this->actingAs($delegate)
        ->patch(route('admin.roles.update', $customRole), ['name' => $customRole->name, 'permission_ids' => []])
        ->assertSessionHasNoErrors();
    expect($customRole->fresh()->permissions)->toBeEmpty();
});

test('an administrator cannot grant protected role management without holding it', function () {
    $administrator = demoIdentityUser('Administrator');
    $permission = Permission::findByName(Capability::ManageProtectedRoles->value, 'web');
    $role = Role::findByName('Warehouse Staff', 'web');

    $this->actingAs($administrator)->withSession(identityProof())
        ->post(route('admin.roles.store'), ['name' => 'Unapproved Protected Role', 'permission_ids' => [$permission->id]])
        ->assertForbidden();
    $this->patch(route('admin.roles.update', $role), ['name' => $role->name, 'permission_ids' => [$permission->id]])
        ->assertForbidden();

    $this->assertDatabaseMissing('roles', ['name' => 'Unapproved Protected Role']);
    expect($role->fresh()->hasPermissionTo($permission))->toBeFalse();
});

test('role creation is restricted to authorized signed-in users', function () {
    $this->get(route('admin.roles.create'))->assertRedirect(route('login'));

    $this->actingAs(demoIdentityUser('Warehouse Staff'))
        ->get(route('admin.roles.create'))->assertForbidden();
});

test('an administrator manages custom roles and revocation applies to an existing session', function () {
    $actor = demoIdentityUser('Administrator');
    $viewUsers = Permission::findByName(Capability::ViewUsers->value, 'web');
    $viewRoles = Permission::findByName(Capability::ViewRoles->value, 'web');

    $this->actingAs($actor)->withSession(identityProof())
        ->post(route('admin.roles.store'), ['name' => 'Access Reviewer', 'description' => 'Reviews accounts and roles', 'permission_ids' => [$viewUsers->id, $viewRoles->id]])
        ->assertSessionHasNoErrors();
    $role = Role::findByName('Access Reviewer', 'web');
    $reviewer = demoIdentityUser($role);

    $this->actingAs($reviewer)->withSession(identityProof())
        ->get(route('admin.users.index'))->assertOk();
    $this->actingAs($actor)->withSession(identityProof())
        ->patch(route('admin.roles.update', $role), ['name' => 'Access Reviewer', 'permission_ids' => [$viewRoles->id]])->assertSessionHasNoErrors();

    $this->actingAs($reviewer->fresh())->withSession(identityProof())
        ->get(route('admin.users.index'))->assertForbidden();
    $this->get(route('admin.roles.show', $role))->assertInertia(fn (Assert $page) => $page
        ->where('auth.can.viewUsers', false)
        ->where('auth.can.viewRoles', true)
        ->missing('members'));

    $this->actingAs($actor)->withSession(identityProof())
        ->patch(route('admin.roles.update', $role), ['name' => 'Access Reviewer', 'permission_ids' => []])->assertSessionHasNoErrors();
    expect($role->fresh()->permissions)->toBeEmpty();
    $this->delete(route('admin.roles.destroy', $role))->assertSessionHasErrors('role');
    $reviewer->removeRole($role);
    $this->get(route('admin.roles.index', ['search' => 'Access Reviewer']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('roles.data.0.can_update', true)
            ->where('roles.data.0.can_delete', true));
    $this->delete(route('admin.roles.destroy', $role))->assertRedirect(route('admin.roles.index'));
    $this->assertDatabaseHas('audit_records', ['action' => 'role.deleted', 'subject_id' => $role->id]);
});

test('role editors cannot grant capabilities they lack or modify their own role', function () {
    $role = Role::create(['name' => 'Delegated editor', 'guard_name' => 'web']);
    $role->syncPermissions([Capability::CreateRoles->value, Capability::UpdateRoles->value, Capability::ManageRolePermissions->value]);
    $actor = demoIdentityUser($role);
    $view = Permission::findByName(Capability::ViewUsers->value, 'web');

    $this->actingAs($actor)->withSession(identityProof())
        ->post(route('admin.roles.store'), ['name' => 'Unapproved', 'permission_ids' => [$view->id]])->assertForbidden();
    $this->patch(route('admin.roles.update', $role), ['name' => 'New editor'])->assertForbidden();

    $this->assertDatabaseMissing('roles', ['name' => 'Unapproved']);
});

test('deactivation clears session records and remember tokens and supports audited reactivation', function () {
    $actor = demoIdentityUser('Administrator');
    $user = User::factory()->create()->assignRole('Warehouse Staff');
    $originalToken = $user->remember_token;
    // The test session driver is in memory. Insert a row from the production session schema.
    DB::table('sessions')->insert(['id' => 'tracked-session', 'user_id' => $user->id, 'payload' => '', 'last_activity' => now()->getTimestamp()]);

    config(['session.driver' => 'database']);

    $this->actingAs($actor)->withSession(identityProof())
        ->patch(route('admin.users.status', $user), ['status' => 'inactive'])->assertSessionHasNoErrors();

    expect($user->refresh()->status)->toBe(AccountStatus::Inactive)
        ->and($user->remember_token)->not->toBe($originalToken);
    $this->assertDatabaseMissing('sessions', ['id' => 'tracked-session']);
    $this->patch(route('admin.users.status', $user), ['status' => 'active'])->assertSessionHasNoErrors();
    expect($user->refresh()->status)->toBe(AccountStatus::Active);
});

test('the demo user form is available to administrators but submissions never create users', function () {
    Notification::fake();
    $actor = demoIdentityUser('Administrator');

    $form = route('admin.users.create');
    $role = Role::findByName('Warehouse Staff', 'web');
    $input = ['name' => 'New hire', 'username' => 'newhire', 'email' => 'newhire@example.com', 'role_id' => $role->id];

    $this->actingAs($actor)->get($form)
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/create-user')
            ->where('roles', fn ($roles): bool => $roles->contains(['id' => $role->id, 'name' => $role->name])));

    $this->post(route('admin.users.store'), $input)
        ->assertRedirect($form)
        ->assertSessionHasErrors(['creation' => 'This feature is unavailable in demo mode.']);

    $this->postJson(route('admin.users.store'), $input)
        ->assertForbidden()->assertJsonPath('message', 'This feature is unavailable in demo mode.');

    $this->assertDatabaseMissing('users', ['email' => 'newhire@example.com']);
    Notification::assertNothingSent();
});

test('the status migration deactivates legacy pending accounts and preserves active ones', function () {
    $migration = require database_path('migrations/2026_11_29_163123_remove_pending_account_status.php');
    $migration->down();

    $legacy = User::factory()->create();
    $active = User::factory()->create();
    DB::table('users')->where('id', $legacy->id)->update(['status' => 'pending']);

    $migration->up();

    expect($legacy->refresh()->status)->toBe(AccountStatus::Inactive)
        ->and($active->refresh()->status)->toBe(AccountStatus::Active);
});

test('user listings paginate ten per page by default and accept only supported page sizes', function () {
    $actor = demoIdentityUser('Administrator');
    User::factory()->count(30)->create();

    $this->actingAs($actor)->get(route('admin.users.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('users.data', 10)
            ->where('users.per_page', 10)
            ->where('users.total', 31)
            ->where('users.from', 1)
            ->where('users.to', 10));

    $this->get(route('admin.users.index', ['per_page' => 25, 'page' => 2]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('users.data', 6)
            ->where('users.from', 26)
            ->where('users.to', 31)
            ->where('users.links.1.url', fn (string $url) => str_contains($url, 'per_page=25')));

    $this->get(route('admin.users.index', ['per_page' => 7]))->assertSessionHasErrors('per_page');
});

test('filtered users stay sorted across pages and reject unsupported sorting', function () {
    $actor = demoIdentityUser('Administrator');
    foreach (range(1, 15) as $number) {
        User::factory()->create(['name' => sprintf('Inventory User %02d', $number)]);
    }

    $query = ['search' => 'Inventory User', 'sort' => 'name', 'direction' => 'desc'];

    $this->actingAs($actor)->get(route('admin.users.index', $query))
        ->assertInertia(fn (Assert $page) => $page
            ->where('sorting', ['sort' => 'name', 'direction' => 'desc'])
            ->where('users.data.0.name', 'Inventory User 15')
            ->where('users.next_page_url', function (string $url) use ($query): bool {
                parse_str(parse_url($url, PHP_URL_QUERY), $parameters);

                return $parameters == [...$query, 'page' => '2'];
            }));

    $this->get(route('admin.users.index', [...$query, 'page' => 2]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('users.from', 11)
            ->where('users.to', 15)
            ->where('users.data.0.name', 'Inventory User 05'));

    $this->getJson(route('admin.users.index', ['sort' => 'id', 'direction' => 'sideways']))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['sort', 'direction']);
});

test('roles can be sorted by member count and role details omit assigned users', function () {
    $actor = demoIdentityUser('Administrator');
    $role = Role::findByName('Warehouse Staff', 'web');
    demoIdentityUser($role);
    demoIdentityUser($role);

    $this->actingAs($actor)->get(route('admin.roles.index', ['sort' => 'users_count', 'direction' => 'desc']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('roles.data.0.id', $role->id)
            ->where('roles.data.0.users_count', 2)
            ->where('roles.data.0.can_update', true)
            ->where('roles.data.0.can_delete', false));

    $this->get(route('admin.roles.index', ['search' => 'Super Admin']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('roles.data.0.can_update', false)
            ->where('roles.data.0.can_delete', false));

    $this->get(route('admin.roles.show', $role))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/role')
            ->where('role.id', $role->id)
            ->where('canDelete', false)
            ->missing('members'));
});

test('staff without user administration access cannot access or submit the demo user form', function () {
    $this->actingAs(demoIdentityUser('Warehouse Staff'))
        ->get(route('admin.users.create'))
        ->assertForbidden();

    $this->post(route('admin.users.store'), ['name' => 'New hire', 'email' => 'newhire@example.com'])
        ->assertForbidden();
});

test('authorized administrators can soft delete an account and revoke its access', function () {
    $actor = demoIdentityUser('Administrator');
    $user = User::factory()->create(['email' => 'stock-room@example.com'])->assignRole('Warehouse Staff');
    Password::createToken($user);

    DB::table('sessions')->insert(['id' => 'deleted-account-session', 'user_id' => $user->id, 'payload' => '', 'last_activity' => now()->getTimestamp()]);
    config(['session.driver' => 'database']);

    $this->actingAs($actor)
        ->get(route('admin.users.index', ['search' => 'stock-room', 'sort' => 'username']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('users.data.0.username', 'stock-room')
            ->where('users.data.0.can_update', true)
            ->where('users.data.0.can_delete', true));

    $target = route('admin.users.destroy', $user);
    $this->delete($target)->assertRedirect(route('password.confirm'));

    $this->withSession(identityProof())->delete($target)->assertRedirect(route('admin.users.index'));
    $this->assertSoftDeleted($user);
    $this->assertDatabaseMissing('sessions', ['id' => 'deleted-account-session']);
    $this->assertDatabaseMissing('password_reset_tokens', ['email' => $user->email]);
    $this->assertDatabaseHas('audit_records', ['action' => 'user.deleted', 'subject_id' => $user->id, 'actor_id' => $actor->id]);

    $this->get(route('admin.users.index', ['search' => 'stock-room']))
        ->assertInertia(fn (Assert $page) => $page->has('users.data', 0));
    $this->get(route('admin.users.show', $user))->assertNotFound();
    $this->delete($target)->assertNotFound();
});

test('account deletion rejects self deletion and protected targets', function () {
    $actor = demoIdentityUser('Administrator');
    $protected = User::factory()->create(['email' => 'superadmin@example.com'])->assignRole(Role::SUPER_ADMIN);

    $this->actingAs($actor)->withSession(identityProof())
        ->delete(route('admin.users.destroy', $actor))->assertForbidden();
    $this->delete(route('admin.users.destroy', $protected))->assertForbidden();

    $anotherSuperAdmin = demoIdentityUser(Role::SUPER_ADMIN);
    $this->actingAs($anotherSuperAdmin)->withSession(identityProof())
        ->delete(route('admin.users.destroy', $protected))
        ->assertSessionHasErrors(['account' => 'Keep at least one active demo Super Admin.']);

    $this->assertNotSoftDeleted($protected);
});

test('saving user details and a role applies both changes together', function () {
    $actor = demoIdentityUser('Administrator');
    $user = demoIdentityUser('Warehouse Staff');
    $role = Role::findByName('Analyst', 'web');
    $protected = Role::findByName(Role::SUPER_ADMIN, 'web');

    $this->actingAs($actor)->withSession(identityProof())
        ->patch(route('admin.users.update', $user), [
            'name' => 'Updated Name',
            'email' => $user->email,
            'role_id' => $protected->id,
        ])->assertForbidden()
        ->assertInertiaFlashMissing('toast');

    expect($user->refresh()->name)->not->toBe('Updated Name');
    $this->assertDatabaseMissing('audit_records', ['action' => 'user.updated', 'subject_id' => $user->id]);

    $this->patch(route('admin.users.update', $user), [
        'name' => 'Updated Name',
        'email' => $user->email,
        'role_id' => $role->id,
    ])->assertSessionHasNoErrors()
        ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'User updated.']);

    expect($user->refresh()->name)->toBe('Updated Name')
        ->and($user->hasExactRoles([$role]))->toBeTrue();
});

test('account details show a unique user UUID', function () {
    $actor = demoIdentityUser('Administrator')->refresh();
    $user = User::factory()->create()->refresh();

    expect(Str::isUuid($user->uuid))->toBeTrue()
        ->and($user->uuid)->not->toBe($actor->uuid);

    $this->actingAs($actor)->get(route('admin.users.show', $user))
        ->assertInertia(fn (Assert $page) => $page->where('account.uuid', $user->uuid));
});

test('administrators can save duplicate usernames and find the accounts by username', function () {
    $actor = demoIdentityUser('Administrator');
    $users = User::factory()->count(2)->create();

    $this->actingAs($actor)->withSession(identityProof());
    foreach ($users as $user) {
        $this->patch(route('admin.users.update', $user), [
            'name' => $user->name,
            'email' => $user->email,
            'username' => 'shared-warehouse',
        ])->assertSessionHasNoErrors();

        expect($user->refresh()->username)->toBe('shared-warehouse');
    }

    $this->get(route('admin.users.index', ['search' => 'shared-warehouse', 'sort' => 'username']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('users.data', 2)
            ->where('users.data.0.username', 'shared-warehouse'));
});
