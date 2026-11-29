<?php

use App\Models\User;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\AdminSession;
use App\Modules\Identity\Capability;
use App\Modules\Identity\Models\Role;
use Database\Seeders\IdentityPermissionsSeeder;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;

beforeEach(function () {
    $this->seed(IdentityPermissionsSeeder::class);
});

function enrolledIdentityUser(string|Role $role): User
{
    $user = User::factory()->create([
        'two_factor_secret' => encrypt('test enrollment'),
        'two_factor_confirmed_at' => now(),
    ]);

    return $user->assignRole($role);
}

function identityProof(User $user): array
{
    return [
        'identity.mfa' => AdminSession::proof($user),
        'auth.password_confirmed_at' => now()->getTimestamp(),
    ];
}

test('an administrator approves a verified account with roles and can find its audit record', function () {
    $actor = enrolledIdentityUser('Administrator');
    $user = User::factory()->create(['status' => AccountStatus::Pending]);
    $role = Role::findByName('Warehouse Staff', 'web');

    $this->actingAs($actor)->withSession(identityProof($actor))
        ->post(route('admin.users.approve', $user), ['role_ids' => [$role->id]])
        ->assertSessionHasNoErrors();

    expect($user->refresh()->status)->toBe(AccountStatus::Active)
        ->and($user->hasRole($role))->toBeTrue();

    $this->get(route('admin.users.index', ['search' => $user->email, 'status' => 'active', 'role' => $role->id]))
        ->assertInertia(fn (Assert $page) => $page->component('admin/users')->has('users.data', 1)->where('users.data.0.id', $user->id));
    $this->get(route('admin.audit.index', ['actor' => $actor->id, 'action' => 'user.approved', 'subject' => $user->id]))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/audit')->has('records.data', 1)
            ->where('records.data.0.subject_id', $user->id)
            ->missing('records.data.0.details.email'));
});

test('approval rejects unverified accounts, self-assignment, and protected role grants', function () {
    $actor = enrolledIdentityUser('Administrator');
    $user = User::factory()->unverified()->create(['status' => AccountStatus::Pending]);
    $role = Role::findByName('Warehouse Staff', 'web');
    $protected = Role::findByName(Role::SUPER_ADMIN, 'web');

    $this->actingAs($actor)->withSession(identityProof($actor))
        ->post(route('admin.users.approve', $user), ['role_ids' => [$role->id]])->assertSessionHasErrors('account');
    $this->put(route('admin.users.roles.update', $actor), ['role_ids' => [$protected->id]])->assertForbidden();
    $this->put(route('admin.users.roles.update', $user), ['role_ids' => [$protected->id]])->assertForbidden();

    expect($user->refresh()->status)->toBe(AccountStatus::Pending)
        ->and($user->roles)->toHaveCount(0);
});

test('an administrator manages custom roles and revocation applies to an existing session', function () {
    $actor = enrolledIdentityUser('Administrator');
    $viewAudit = Permission::findByName(Capability::ViewAudit->value, 'web');
    $viewRoles = Permission::findByName(Capability::ViewRoles->value, 'web');

    $this->actingAs($actor)->withSession(identityProof($actor))
        ->post(route('admin.roles.store'), ['name' => 'Auditor', 'description' => 'Reads audit history', 'permission_ids' => [$viewAudit->id, $viewRoles->id]])
        ->assertSessionHasNoErrors();
    $role = Role::findByName('Auditor', 'web');
    $auditor = enrolledIdentityUser($role);

    $this->actingAs($auditor)->withSession(identityProof($auditor))
        ->get(route('admin.audit.index'))->assertOk();
    $this->actingAs($actor)->withSession(identityProof($actor))
        ->patch(route('admin.roles.update', $role), ['name' => 'Auditor', 'permission_ids' => [$viewRoles->id]])->assertSessionHasNoErrors();

    $this->actingAs($auditor->fresh())->withSession(identityProof($auditor))
        ->get(route('admin.audit.index'))->assertForbidden();
    $this->get(route('admin.roles.show', $role))->assertInertia(fn (Assert $page) => $page->has('members.data', 1));

    $this->actingAs($actor)->withSession(identityProof($actor))
        ->delete(route('admin.roles.destroy', $role))->assertSessionHasErrors('role');
    $auditor->removeRole($role);
    $this->delete(route('admin.roles.destroy', $role))->assertRedirect(route('admin.roles.index'));
    $this->assertDatabaseHas('audit_records', ['action' => 'role.deleted', 'subject_id' => $role->id]);
});

test('role editors cannot grant capabilities they lack or modify their own role', function () {
    $role = Role::create(['name' => 'Delegated editor', 'guard_name' => 'web']);
    $role->syncPermissions([Capability::CreateRoles->value, Capability::UpdateRoles->value, Capability::ManageRolePermissions->value]);
    $actor = enrolledIdentityUser($role);
    $view = Permission::findByName(Capability::ViewAudit->value, 'web');

    $this->actingAs($actor)->withSession(identityProof($actor))
        ->post(route('admin.roles.store'), ['name' => 'Unapproved', 'permission_ids' => [$view->id]])->assertForbidden();
    $this->patch(route('admin.roles.update', $role), ['name' => 'New editor'])->assertForbidden();

    $this->assertDatabaseMissing('roles', ['name' => 'Unapproved']);
});

test('deactivation clears session records and remember tokens and supports audited reactivation', function () {
    $actor = enrolledIdentityUser('Administrator');
    $user = User::factory()->create()->assignRole('Warehouse Staff');
    $originalToken = $user->remember_token;
    // The test session driver is in memory. Insert a row from the production session schema.
    DB::table('sessions')->insert(['id' => 'tracked-session', 'user_id' => $user->id, 'payload' => '', 'last_activity' => now()->getTimestamp()]);

    config(['session.driver' => 'database']);

    $this->actingAs($actor)->withSession(identityProof($actor))
        ->patch(route('admin.users.status', $user), ['status' => 'inactive'])->assertSessionHasNoErrors();

    expect($user->refresh()->status)->toBe(AccountStatus::Inactive)
        ->and($user->remember_token)->not->toBe($originalToken);
    $this->assertDatabaseMissing('sessions', ['id' => 'tracked-session']);
    $this->patch(route('admin.users.status', $user), ['status' => 'active'])->assertSessionHasNoErrors();
    expect($user->refresh()->status)->toBe(AccountStatus::Active);
});

test('administrators create pending accounts with a secure password link', function () {
    Notification::fake();
    $actor = enrolledIdentityUser('Administrator');

    $this->actingAs($actor)->withSession(identityProof($actor))
        ->post(route('admin.users.store'), ['name' => 'New hire', 'email' => 'NewHire@example.com'])
        ->assertSessionHasNoErrors();

    $user = User::query()->where('email', 'newhire@example.com')->firstOrFail();
    expect($user->status)->toBe(AccountStatus::Pending);
    Notification::assertSentTo($user, ResetPassword::class);
    $this->assertDatabaseHas('audit_records', ['action' => 'user.created', 'subject_id' => $user->id]);
});
