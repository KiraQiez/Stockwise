<?php

use App\Models\User;
use App\Modules\Identity\AccountStatus;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;

beforeEach(function () {
    $this->skipUnlessFortifyHas(Features::registration());
});

test('registration screen can be rendered', function () {
    $response = $this->get(route('register'));

    $response->assertOk();
});

test('new users can register', function () {
    Notification::fake();

    $response = $this->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('dashboard', absolute: false));

    $user = User::query()->where('email', 'test@example.com')->firstOrFail();
    expect($user->status)->toBe(AccountStatus::Pending);
    Notification::assertSentTo($user, VerifyEmail::class);
    $this->assertDatabaseHas('audit_records', ['action' => 'user.registered', 'subject_id' => $user->id]);
    $this->get(route('dashboard'))->assertRedirect(route('account.status'));
    $this->get(route('account.status'))->assertRedirect(route('verification.notice'));
});

test('verification leaves an applicant waiting for approval', function () {
    $user = User::factory()->unverified()->create(['status' => AccountStatus::Pending]);
    $verificationUrl = URL::temporarySignedRoute('verification.verify', now()->addMinutes(10), [
        'id' => $user->id,
        'hash' => sha1($user->email),
    ]);

    $this->actingAs($user)->get($verificationUrl)->assertRedirect();

    expect($user->refresh()->hasVerifiedEmail())->toBeTrue()
        ->and($user->status)->toBe(AccountStatus::Pending);
    $this->assertDatabaseHas('audit_records', ['action' => 'user.verified', 'subject_id' => $user->id]);
    $this->get(route('account.status'))->assertInertia(fn (Assert $page) => $page->component('auth/account-status'));
    $this->get(route('profile.edit'))->assertRedirect(route('account.status'));
});
