<?php

use App\Models\User;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\AdminSession;
use App\Modules\Identity\Models\Role;
use Database\Seeders\IdentityPermissionsSeeder;
use Laravel\Fortify\Fortify;
use PragmaRX\Google2FA\Google2FA;

beforeEach(function () {
    $this->seed(IdentityPermissionsSeeder::class);
});

test('bootstrap activates one existing verified account and requires MFA before access', function () {
    $user = User::factory()->create(['status' => AccountStatus::Pending]);
    $other = User::factory()->create(['status' => AccountStatus::Pending]);

    $this->artisan('stockwise:bootstrap-super-admin', ['email' => $user->email])->assertSuccessful();
    $this->artisan('stockwise:bootstrap-super-admin', ['email' => $other->email])->assertFailed();

    expect($user->refresh()->hasRole(Role::SUPER_ADMIN))->toBeTrue()
        ->and($user->status)->toBe(AccountStatus::Active)
        ->and($other->refresh()->status)->toBe(AccountStatus::Pending);

    $this->actingAs($user)->get(route('admin.users.index'))->assertRedirect(route('security.edit'));
});

test('Fortify confirmation grants session proof and the last super admin cannot disable MFA', function () {
    $user = User::factory()->create()->assignRole(Role::SUPER_ADMIN);

    $this->actingAs($user)->withSession(['auth.password_confirmed_at' => now()->getTimestamp()])
        ->post(route('two-factor.enable'))->assertSessionHasNoErrors();
    $secret = Fortify::currentEncrypter()->decrypt($user->fresh()->two_factor_secret);
    $code = app(Google2FA::class)->getCurrentOtp($secret);

    $this->post(route('two-factor.confirm'), ['code' => $code])->assertSessionHasNoErrors();
    expect($user->refresh()->hasEnabledTwoFactorAuthentication())->toBeTrue();
    $this->assertDatabaseHas('audit_records', ['action' => 'user.mfa_enabled', 'subject_id' => $user->id]);
    $this->get(route('admin.users.index'))->assertOk();
    $this->delete(route('two-factor.disable'))->assertSessionHasErrors('account');
    expect($user->refresh()->hasEnabledTwoFactorAuthentication())->toBeTrue();
});

test('enrollment alone does not unlock an old session and sensitive writes need a recent password', function () {
    $user = enrolledIdentityUser(Role::SUPER_ADMIN);
    $this->actingAs($user)->get(route('admin.users.index'))->assertRedirect(route('login'));
    $this->assertGuest();

    $this->actingAs($user)->withSession(['identity.mfa' => AdminSession::proof($user)])
        ->post(route('admin.roles.store'), ['name' => 'New role'])
        ->assertRedirect(route('password.confirm'));
    $this->assertDatabaseMissing('roles', ['name' => 'New role']);
});

test('the last eligible super admin cannot close their account or change their verified email', function () {
    $user = enrolledIdentityUser(Role::SUPER_ADMIN);
    $this->actingAs($user)->withSession(identityProof($user))
        ->delete(route('profile.destroy'), ['password' => 'password'])->assertSessionHasErrors('account');
    $this->patch(route('profile.update'), ['name' => $user->name, 'email' => 'changed@example.com'])->assertSessionHasErrors('account');

    expect($user->refresh()->status)->toBe(AccountStatus::Active)
        ->and($user->hasVerifiedEmail())->toBeTrue();
});

test('a fresh login proves MFA with a recovery code and cannot replay it', function () {
    $user = User::factory()->create([
        'two_factor_secret' => Fortify::currentEncrypter()->encrypt(app(Google2FA::class)->generateSecretKey()),
        'two_factor_recovery_codes' => Fortify::currentEncrypter()->encrypt(json_encode(['one-time-code'], JSON_THROW_ON_ERROR)),
        'two_factor_confirmed_at' => now(),
    ])->assignRole('Administrator');

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertRedirect(route('two-factor.login'));
    $this->post(route('two-factor.login.store'), ['recovery_code' => 'one-time-code'])
        ->assertRedirect(route('dashboard', absolute: false));
    $this->get(route('admin.users.index'))->assertOk();

    $this->post(route('logout'));
    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);
    $this->post(route('two-factor.login.store'), ['recovery_code' => 'one-time-code'])
        ->assertSessionHasErrors('recovery_code');
    $this->assertGuest();
});
