<?php

use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\UnitOfMeasure;
use App\Modules\Inventory\Actions\ManageStock;
use App\Modules\Inventory\Queries\ReconcileInventory;
use App\Modules\Warehouse\Models\StorageLocation;
use App\Modules\Warehouse\Models\Warehouse;
use Database\Seeders\DemoSeeder;
use Database\Seeders\DemoUsersSeeder;
use Illuminate\Support\Facades\DB;
use Ramsey\Uuid\Uuid;

test('the demo workspace contains reconciled inventory and can be seeded again without changing existing data', function () {
    $this->seed(DemoSeeder::class);

    $this->assertDatabaseCount('users', 7);
    $this->assertDatabaseCount('products', 32);

    $warehouse = Warehouse::query()->where('code', 'KUL-01')->firstOrFail();
    expect($warehouse->manager?->email)->toBe('warehousemanager@example.com');

    foreach (['draft', 'in_transit', 'closed', 'cancelled'] as $status) {
        $this->assertDatabaseHas('stock_transfers', ['status' => $status]);
    }

    $this->assertDatabaseHas('stock_reservations', ['remaining' => '20']);
    $this->assertDatabaseHas('stock_reservations', ['remaining' => '0']);
    $this->assertDatabaseHas('stock_thresholds', ['warehouse_id' => $warehouse->id, 'minimum' => '20']);
    expect(app(ReconcileInventory::class)->discrepancies()['total'])->toBe(0);

    $operations = DB::table('stock_operations')->count();
    $movements = DB::table('stock_movements')->count();
    expect($movements)->toBeGreaterThanOrEqual(100)
        ->and(DB::table('stock_transfers')->count())->toBeGreaterThanOrEqual(12)
        ->and(StorageLocation::query()->forPhysicalWork()->count())->toBe(12);
    $this->assertDatabaseCount('warehouses', 4);
    DB::table('stock_thresholds')->where('warehouse_id', $warehouse->id)->where('minimum', '20')->update(['minimum' => '25']);
    $warehouse->update(['name' => 'My demo warehouse']);
    $this->travel(1)->day();

    $this->seed(DemoSeeder::class);

    $this->assertDatabaseCount('stock_operations', $operations);
    $this->assertDatabaseCount('stock_movements', $movements);
    $this->assertDatabaseHas('stock_thresholds', ['warehouse_id' => $warehouse->id, 'minimum' => '25']);
    expect($warehouse->refresh()->name)->toBe('My demo warehouse');
});

test('refreshing legacy fixtures keeps record IDs and existing stock operations and skips edited or conflicting fixtures', function () {
    $this->seed(DemoUsersSeeder::class);
    $audit = app(RecordAudit::class);
    $warehouse = Warehouse::factory()->create(['code' => 'DEMO-WH', 'name' => 'Kuala Lumpur Demo Warehouse']);
    $bin = StorageLocation::factory()->for($warehouse)->create(['code' => 'DEMO-BIN', 'name' => 'Main stockroom']);
    $edited = StorageLocation::factory()->for($warehouse)->create(['code' => 'DEMO-PACK', 'name' => 'Outbound packing team']);
    $category = Category::factory()->create(['name' => 'Demo packaging']);
    $unit = UnitOfMeasure::factory()->create(['code' => 'DEMO-EA', 'name' => 'Each', 'precision' => 0]);
    $carton = Product::factory()->for($category)->for($unit, 'unit')->create([
        'sku' => 'DEMO-CARTON', 'name' => 'Demo carton', 'description' => null, 'reference_cost' => null, 'price' => null,
    ]);
    $conflict = Category::factory()->create(['name' => 'Cartons and mailers']);
    DB::transaction(function () use ($audit, $warehouse, $bin, $edited, $category, $unit, $carton): void {
        foreach ([
            [$warehouse, AuditEvent::WarehouseCreated],
            [$bin, AuditEvent::StorageLocationCreated],
            [$edited, AuditEvent::StorageLocationCreated],
            [$category, AuditEvent::CategoryCreated],
            [$unit, AuditEvent::UnitOfMeasureCreated],
            [$carton, AuditEvent::ProductCreated],
        ] as [$record, $event]) {
            $audit->handle($event, $record->id);
        }
    });

    $actor = User::query()->where('email', 'superadmin@example.com')->sole();
    $key = Uuid::uuid5(Uuid::NAMESPACE_URL, 'stockwise.demo.inventory/opening-DEMO-CARTON')->toString();
    $operation = app(ManageStock::class)->receive($actor, $key, $carton->id, $bin->id, '240', 'Opening demo stock');

    $this->seed(DemoSeeder::class);

    expect($warehouse->refresh()->code)->toBe('KUL-01')
        ->and($bin->refresh()->code)->toBe('A-01')
        ->and($carton->refresh()->sku)->toBe('CTN-4030')
        ->and($edited->refresh()->code)->toBe('DEMO-PACK')
        ->and($category->refresh()->name)->toBe('Demo packaging')
        ->and($conflict->refresh()->name)->toBe('Cartons and mailers')
        ->and(app(ReconcileInventory::class)->discrepancies()['total'])->toBe(0);
    $this->assertDatabaseHas('stock_movements', ['stock_operation_id' => $operation, 'product_id' => $carton->id, 'location_id' => $bin->id]);
    $this->assertDatabaseHas('stock_levels', ['product_id' => $carton->id, 'location_id' => $bin->id, 'on_hand' => '240']);
});
