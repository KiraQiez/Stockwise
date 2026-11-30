<?php

use App\Modules\Inventory\Queries\ReconcileInventory;
use App\Modules\Warehouse\Models\Warehouse;
use Database\Seeders\DemoSeeder;
use Illuminate\Support\Facades\DB;

test('the demo workspace contains reconciled inventory and can be seeded again without changing existing data', function () {
    $this->seed(DemoSeeder::class);

    $this->assertDatabaseCount('users', 7);
    $this->assertDatabaseCount('products', 5);

    $warehouse = Warehouse::query()->where('code', 'DEMO-WH')->firstOrFail();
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
    expect($movements)->toBeGreaterThan(0);
    DB::table('stock_thresholds')->where('warehouse_id', $warehouse->id)->update(['minimum' => '25']);
    $warehouse->update(['name' => 'My demo warehouse']);
    $this->travel(1)->day();

    $this->seed(DemoSeeder::class);

    $this->assertDatabaseCount('stock_operations', $operations);
    $this->assertDatabaseCount('stock_movements', $movements);
    $this->assertDatabaseHas('stock_thresholds', ['warehouse_id' => $warehouse->id, 'minimum' => '25']);
    expect($warehouse->refresh()->name)->toBe('My demo warehouse');
});
