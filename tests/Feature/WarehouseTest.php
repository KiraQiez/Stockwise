<?php

use App\Contracts\MasterDataUsage;
use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Identity\AccountStatus;
use App\Modules\Warehouse\Models\StorageLocation;
use App\Modules\Warehouse\Models\Warehouse;
use Database\Seeders\DemoMasterDataSeeder;
use Database\Seeders\IdentityPermissionsSeeder;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed(IdentityPermissionsSeeder::class);
});

test('warehouse managers maintain locations and system transit is created once and protected', function () {
    $manager = User::factory()->create()->assignRole('Warehouse Manager');
    $this->actingAs($manager)->post(route('warehouses.store'), ['code' => ' wh-a ', 'name' => 'North'])->assertSessionHasNoErrors();
    $warehouse = Warehouse::query()->where('code', 'WH-A')->firstOrFail();
    $transit = $warehouse->locations()->sole();
    expect($transit->is_transit)->toBeTrue()
        ->and($transit->acceptsPhysicalWork())->toBeFalse();

    $this->post(route('warehouses.store'), ['code' => 'wh-a', 'name' => 'Duplicate'])->assertSessionHasErrors('code');
    $this->patch(route('warehouses.update', $warehouse), ['code' => 'WH-A', 'name' => 'North Depot'])->assertSessionHasNoErrors();
    $this->post(route('warehouses.locations.store', $warehouse), ['code' => ' tranSit ', 'name' => 'Custom'])->assertSessionHasErrors('code');
    $this->patch(route('warehouses.locations.update', [$warehouse, $transit]), ['code' => 'NEW', 'name' => 'New'])->assertForbidden();
    $this->patch(route('warehouses.locations.archive', [$warehouse, $transit]))->assertForbidden();
    expect($warehouse->locations()->count())->toBe(1);

    $this->post(route('warehouses.locations.store', $warehouse), ['code' => ' a-01 ', 'name' => 'Rack one'])->assertSessionHasNoErrors();
    $location = $warehouse->locations()->where('code', 'A-01')->firstOrFail();
    expect($location->acceptsPhysicalWork())->toBeTrue();
    expect(StorageLocation::query()->forPhysicalWork()->pluck('id')->all())->toBe([$location->id]);
    $this->post(route('warehouses.locations.store', $warehouse), ['code' => 'a-01', 'name' => 'Duplicate'])->assertSessionHasErrors('code');
    $secondWarehouse = Warehouse::factory()->create();
    $this->post(route('warehouses.locations.store', $secondWarehouse), ['code' => 'a-01', 'name' => 'Another rack'])->assertSessionHasNoErrors();
    $this->patch(route('warehouses.locations.update', [$secondWarehouse, $location]), ['code' => 'B-01', 'name' => 'Wrong warehouse'])->assertNotFound();
    $this->patch(route('warehouses.locations.update', [$warehouse, $location]), ['code' => 'B-01', 'name' => 'Rack one'])->assertSessionHasNoErrors();

    $reader = User::factory()->create()->assignRole('Warehouse Staff');
    $this->actingAs($reader)->get(route('warehouses.show', $warehouse))->assertInertia(fn (Assert $page) => $page
        ->component('warehouses/warehouse')->where('canManage', false)->has('locations.data', 2)
        ->where('locations.data.0.is_transit', true)->where('warehouse.name', 'North Depot'));
    $this->post(route('warehouses.locations.store', $warehouse), ['code' => 'OTHER', 'name' => 'Unauthorized'])->assertForbidden();
});

test('archived warehouses and locations remain visible and cannot accept physical work', function () {
    $warehouse = Warehouse::factory()->create();
    $location = StorageLocation::factory()->for($warehouse)->create();
    $other = StorageLocation::factory()->for($warehouse)->create();

    $this->actingAs(User::factory()->create()->assignRole('Warehouse Manager'))
        ->patch(route('warehouses.locations.archive', [$warehouse, $location]))->assertSessionHasNoErrors();
    expect($location->fresh()->acceptsPhysicalWork())->toBeFalse()
        ->and($other->acceptsPhysicalWork())->toBeTrue();

    $this->patch(route('warehouses.archive', $warehouse))->assertSessionHasNoErrors();
    expect($other->fresh()->acceptsPhysicalWork())->toBeFalse();
    expect(StorageLocation::query()->forPhysicalWork()->exists())->toBeFalse();
    $this->get(route('warehouses.show', $warehouse))->assertInertia(fn (Assert $page) => $page
        ->where('canManage', false)->has('locations.data', 2));
    $this->post(route('warehouses.locations.store', $warehouse), ['code' => 'A-02', 'name' => 'Another rack'])->assertSessionHasErrors('warehouse');
    $this->assertDatabaseHas('audit_records', ['action' => 'warehouse.archived', 'subject_id' => $warehouse->id]);
    $this->assertDatabaseHas('audit_records', ['action' => 'storage_location.archived', 'subject_id' => $location->id]);
});

test('warehouse creation saves optional physical locations and rejects invalid location codes', function () {
    $manager = User::factory()->create()->assignRole('Warehouse Manager');
    $input = ['code' => 'NORTH', 'name' => 'North Depot'];
    $this->actingAs($manager)->post(route('warehouses.store'), [
        ...$input, 'locations' => [
            ['code' => ' bin-a ', 'name' => 'First bin'],
            ['code' => 'BIN-A', 'name' => 'Duplicate'],
            ['code' => 'transit', 'name' => 'Reserved code'],
        ],
    ])->assertSessionHasErrors(['locations.1.code', 'locations.2.code']);
    $this->assertDatabaseMissing('warehouses', ['code' => 'NORTH']);

    $this->post(route('warehouses.store'), [
        ...$input, 'locations' => [
            ['code' => ' bin-a ', 'name' => 'First bin'],
            ['code' => 'BIN-B', 'name' => 'Second bin'],
        ],
    ])->assertSessionHasNoErrors();
    $warehouse = Warehouse::query()->where('code', 'NORTH')->sole();
    expect($warehouse->locations()->orderBy('code')->pluck('code')->all())->toBe(['BIN-A', 'BIN-B', StorageLocation::TRANSIT_CODE]);
    $this->assertDatabaseHas('audit_records', [
        'action' => 'storage_location.created',
        'subject_id' => $warehouse->locations()->where('code', 'BIN-A')->sole()->id,
        'actor_id' => $manager->id,
    ]);
});

test('rejecting an initial location rolls back the warehouse and every location', function () {
    $manager = User::factory()->create()->assignRole('Warehouse Manager');
    $this->partialMock(RecordAudit::class, function ($audit): void {
        $audit->shouldReceive('handle')->withArgs(fn (AuditEvent $event, int $id): bool => $event === AuditEvent::StorageLocationCreated
            && StorageLocation::query()->findOrFail($id)->code === 'BIN-B')
            ->once()->andThrow(new RuntimeException('Audit writer unavailable.'));
    });

    $this->actingAs($manager)->post(route('warehouses.store'), [
        'code' => 'ROLLBACK', 'name' => 'Rollback', 'locations' => [
            ['code' => 'BIN-A', 'name' => 'First bin'],
            ['code' => 'BIN-B', 'name' => 'Second bin'],
        ],
    ])->assertServerError();
    $this->assertDatabaseMissing('warehouses', ['code' => 'ROLLBACK']);
    $this->assertDatabaseMissing('audit_records', ['action' => 'warehouse.created', 'actor_id' => $manager->id]);
    $this->assertDatabaseCount('storage_locations', 0);
});

test('live stock and open work block warehouse and location archival', function () {
    $warehouse = Warehouse::factory()->create();
    $location = StorageLocation::factory()->for($warehouse)->create();
    $this->mock(MasterDataUsage::class, function ($usage) use ($warehouse, $location): void {
        $usage->shouldReceive('blocksWarehouseArchive')->with($warehouse->id)->once()->andReturnTrue();
        $usage->shouldReceive('blocksLocationArchive')->with($location->id)->once()->andReturnTrue();
    });

    $this->actingAs(User::factory()->create()->assignRole('Warehouse Manager'))
        ->patch(route('warehouses.archive', $warehouse))->assertSessionHasErrors('warehouse');
    $this->patch(route('warehouses.locations.archive', [$warehouse, $location]))->assertSessionHasErrors('location');
    expect($warehouse->fresh()->isActive())->toBeTrue()
        ->and($location->fresh()->isActive())->toBeTrue();
});

test('warehouse creation and its first audit event roll back if auditing transit fails', function () {
    $manager = User::factory()->create()->assignRole('Warehouse Manager');
    $this->partialMock(RecordAudit::class, function ($audit): void {
        $audit->shouldReceive('handle')->withArgs(fn (AuditEvent $event): bool => $event === AuditEvent::StorageLocationCreated)
            ->once()->andThrow(new RuntimeException('Audit writer unavailable.'));
    });

    $this->actingAs($manager)->post(route('warehouses.store'), ['code' => 'ROLLBACK', 'name' => 'Rollback'])->assertServerError();
    $this->assertDatabaseMissing('warehouses', ['code' => 'ROLLBACK']);
    $this->assertDatabaseMissing('audit_records', ['action' => 'warehouse.created', 'actor_id' => $manager->id]);
    $this->assertDatabaseCount('storage_locations', 0);
});

test('optional demo master data seeding preserves edits and does not duplicate records', function () {
    $this->seed(DemoMasterDataSeeder::class);
    $warehouse = Warehouse::query()->where('code', 'KUL-01')->firstOrFail();
    $warehouse->update(['name' => 'Local demo warehouse']);

    $this->seed(DemoMasterDataSeeder::class);

    expect($warehouse->fresh()->name)->toBe('Local demo warehouse')
        ->and($warehouse->locations()->count())->toBe(4)
        ->and($warehouse->locations()->where('is_transit', true)->count())->toBe(1);
    $this->assertDatabaseCount('products', 32);
});

test('warehouse manager assignments are optional and new assignments require active warehouse management access', function () {
    $administrator = User::factory()->create()->assignRole('Administrator');
    $manager = User::factory()->create()->assignRole('Warehouse Manager');
    $staff = User::factory()->create()->assignRole('Warehouse Staff');
    $input = ['code' => 'MANAGED', 'name' => 'Managed warehouse'];

    $this->actingAs($administrator)->get(route('warehouses.create'))
        ->assertInertia(fn (Assert $page) => $page->has('managers', 2));
    $this->post(route('warehouses.store'), [...$input, 'manager_id' => $staff->id])->assertSessionHasErrors('manager_id');
    $this->post(route('warehouses.store'), [...$input, 'manager_id' => (string) $manager->id])->assertSessionHasNoErrors();

    $warehouse = Warehouse::query()->where('code', 'MANAGED')->firstOrFail();
    expect($warehouse->manager_id)->toBe($manager->id);
    $this->get(route('warehouses.index', ['search' => 'MANAGED']))
        ->assertInertia(fn (Assert $page) => $page->where('warehouses.data.0.manager.name', $manager->name));

    $manager->forceFill(['status' => AccountStatus::Inactive])->save();
    $this->patch(route('warehouses.update', $warehouse), [...$input, 'manager_id' => $manager->id])->assertSessionHasNoErrors();
    $this->patch(route('warehouses.update', $warehouse), [...$input, 'manager_id' => 'unassigned'])->assertSessionHasNoErrors();
    expect($warehouse->fresh()->manager_id)->toBeNull();
    $this->patch(route('warehouses.update', $warehouse), [...$input, 'manager_id' => $manager->id])->assertSessionHasErrors('manager_id');

    $audit = DB::table('audit_records')->where('action', 'warehouse.updated')->where('subject_id', $warehouse->id)->latest('id')->firstOrFail();
    $details = json_decode($audit->details, true, flags: JSON_THROW_ON_ERROR);
    expect($details['manager_changed'])->toBeTrue()
        ->and($details['manager_ids'])->toBeEmpty();
});
