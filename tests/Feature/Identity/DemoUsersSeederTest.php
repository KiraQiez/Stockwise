<?php

use App\Models\User;
use App\Modules\Identity\AccountStatus;
use Database\Seeders\DemoUsersSeeder;
use Illuminate\Support\Facades\Hash;

test('the demo seeder creates seven active users with the requested roles', function () {
    $this->seed(DemoUsersSeeder::class);

    $assignments = [
        'superadmin' => 'Super Admin',
        'admin' => 'Administrator',
        'warehousemanager' => 'Warehouse Manager',
        'warehousestaff1' => 'Warehouse Staff',
        'warehousestaff2' => 'Warehouse Staff',
        'procurementofficer' => 'Procurement Officer',
        'analyst' => 'Analyst',
    ];

    $this->assertDatabaseCount('users', 7);
    $this->assertDatabaseCount('audit_records', 7);

    foreach ($assignments as $address => $role) {
        $user = User::query()->where('email', $address.'@example.com')->firstOrFail();

        expect($user->status)->toBe(AccountStatus::Active)
            ->and($user->email_verified_at)->toBeNull()
            ->and($user->hasExactRoles([$role], 'web'))->toBeTrue()
            ->and(Hash::check('password', $user->password))->toBeTrue();
    }

    $this->seed(DemoUsersSeeder::class);
    $this->assertDatabaseCount('users', 7);
    $this->assertDatabaseCount('audit_records', 7);
});

test('seeding never elevates or resets an existing account with a demo address', function () {
    $user = User::factory()->unverified()->create([
        'email' => 'superadmin@example.com',
        'password' => 'my-existing-password',
        'status' => AccountStatus::Inactive,
    ]);

    $this->seed(DemoUsersSeeder::class);

    expect($user->refresh()->status)->toBe(AccountStatus::Inactive)
        ->and($user->email_verified_at)->toBeNull()
        ->and($user->roles)->toHaveCount(0)
        ->and(Hash::check('my-existing-password', $user->password))->toBeTrue();
});

test('the seeder refuses shared environments before creating accounts', function () {
    app()->instance('env', 'staging');

    try {
        expect(fn () => $this->seed(DemoUsersSeeder::class))
            ->toThrow(RuntimeException::class, 'Demo users can only be seeded in local and testing environments.');
        $this->assertDatabaseCount('users', 0);
    } finally {
        app()->instance('env', 'testing');
    }
});

test('seeding leaves a soft deleted demo account deleted', function () {
    $user = User::factory()->create(['email' => 'analyst@example.com']);
    $user->delete();

    $this->seed(DemoUsersSeeder::class);

    $this->assertSoftDeleted($user);
    $this->assertDatabaseCount('users', 7);
});
