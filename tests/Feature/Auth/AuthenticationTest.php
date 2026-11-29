<?php

use App\Models\User;
use App\Modules\Identity\AccountStatus;
use Illuminate\Support\Facades\RateLimiter;
use Inertia\Testing\AssertableInertia as Assert;

test('login screen can be rendered', function () {
    $response = $this->get(route('login'));

    $response->assertInertia(fn (Assert $page) => $page->component('auth/login')
        ->has('demoAccounts', 7)
        ->where('demoAccounts.0.email', 'superadmin@example.com')
        ->where('demoPassword', 'password'));
});

test('inactive accounts cannot sign in or keep using their existing sessions', function () {
    $user = User::factory()->create(['email' => 'analyst@example.com', 'status' => AccountStatus::Inactive]);

    $this->from(route('login'))->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ])->assertSessionHasErrors('email');

    $this->assertGuest();
    $this->actingAs($user)->get(route('dashboard'))->assertRedirect(route('login'));
    $this->assertGuest();
});

test('users can authenticate using the login screen', function () {
    $user = User::factory()->unverified()->create(['email' => 'analyst@example.com']);

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('dashboard', absolute: false));
});

test('users can not authenticate with invalid password', function () {
    $user = User::factory()->unverified()->create(['email' => 'analyst@example.com']);

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $this->assertGuest();
});

test('users can logout', function () {
    $user = User::factory()->unverified()->create(['email' => 'analyst@example.com']);

    $response = $this->actingAs($user)->post(route('logout'));

    $response->assertRedirect(route('home'));

    $this->assertGuest();
});

test('users are rate limited', function () {
    $user = User::factory()->unverified()->create(['email' => 'analyst@example.com']);

    RateLimiter::increment(md5('login'.implode('|', [$user->email, '127.0.0.1'])), amount: 5);

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $response->assertTooManyRequests();
});

test('sign-in is limited to the demo roster even when another account has the correct password', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertSessionHasErrors('email');

    $this->assertGuest();
});
