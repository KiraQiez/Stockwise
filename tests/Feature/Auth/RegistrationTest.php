<?php

use App\Models\User;
use App\Modules\Identity\AccountStatus;
use Inertia\Testing\AssertableInertia as Assert;

test('the register page shows the disabled registration screen', function () {
    $this->get(route('register'))
        ->assertInertia(fn (Assert $page) => $page->component('auth/register'));
});

test('public registration submissions are refused', function () {
    $this->postJson(route('register.store'), [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ])->assertForbidden()->assertJsonPath('message', 'Registration is disabled.');

    $this->assertGuest();
    $this->assertDatabaseMissing('users', ['email' => 'test@example.com']);
});

test('pending accounts see the approval screen without an email verification step', function () {
    $user = User::factory()->unverified()->create(['status' => AccountStatus::Pending]);

    $this->actingAs($user)->get(route('account.status'))
        ->assertInertia(fn (Assert $page) => $page->component('auth/account-status'));
    $this->get('/email/verify')->assertNotFound();
});
