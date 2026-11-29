<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('the register page shows the disabled registration screen', function () {
    $this->get(route('register'))
        ->assertInertia(fn (Assert $page) => $page->component('auth/register'));
});

test('public registration submissions are refused with a form error', function () {
    $this->from(route('register'))->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ])->assertRedirect(route('register'))
        ->assertSessionHasErrors(['email' => 'Registration is disabled. Use a demo account to explore StockWise.']);

    $this->assertGuest();
    $this->assertDatabaseMissing('users', ['email' => 'test@example.com']);
});

test('the retired approval and verification pages are unavailable', function () {
    $this->actingAs(User::factory()->create())->get('/account-status')->assertNotFound();
    $this->get('/email/verify')->assertNotFound();
});
