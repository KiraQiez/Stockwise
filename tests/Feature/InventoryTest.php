<?php

use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Catalog\Actions\ManageCatalog;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\UnitOfMeasure;
use App\Modules\Identity\Capability;
use App\Modules\Inventory\Actions\ManageReservations;
use App\Modules\Inventory\Actions\ManageStock;
use App\Modules\Inventory\Actions\ManageTransfers;
use App\Modules\Inventory\Queries\ReconcileInventory;
use App\Modules\Warehouse\Actions\ManageWarehouses;
use App\Modules\Warehouse\Models\StorageLocation;
use Carbon\CarbonImmutable;
use Database\Seeders\IdentityPermissionsSeeder;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

beforeEach(function () {
    $this->seed(IdentityPermissionsSeeder::class);
});

function stockKey(): string
{
    return Str::uuid()->toString();
}

/** @return array{User, Product, StorageLocation, StorageLocation, StorageLocation} */
function stockFixture(): array
{
    $actor = User::factory()->create()->assignRole('Administrator');
    $product = Product::factory()->create();
    $warehouses = app(ManageWarehouses::class);
    $source = $warehouses->saveWarehouse($actor, null, ['name' => 'North', 'code' => 'NORTH']);
    $destination = $warehouses->saveWarehouse($actor, null, ['name' => 'South', 'code' => 'SOUTH']);

    return [
        $actor, $product, StorageLocation::factory()->for($source)->create(), StorageLocation::factory()->for($destination)->create(),
        $source->locations()->where('is_transit', true)->sole(),
    ];
}

function stockBalance(int $product, int $location): ?object
{
    return DB::table('stock_levels')->where(['product_id' => $product, 'location_id' => $location])->first();
}

test('stock posting is idempotent and authorizes replays before reading the result', function () {
    [$actor, $product, $source] = stockFixture();
    $stock = app(ManageStock::class);
    $key = stockKey();
    $first = $stock->receive($actor, $key, $product->id, $source->id, '10', 'Initial stock');

    expect($stock->receive($actor, $key, $product->id, $source->id, '10.0', 'Initial stock'))->toBe($first);
    expect(fn () => $stock->receive($actor, $key, $product->id, $source->id, '11', 'Initial stock'))
        ->toThrow(ConflictHttpException::class);
    expect(fn () => $stock->receive($actor, stockKey(), $product->id, $source->id, '0.5', 'Invalid whole unit'))
        ->toThrow(ValidationException::class);

    $this->assertDatabaseCount('stock_operations', 1);
    $this->assertDatabaseCount('stock_movements', 1);
    $this->assertDatabaseHas('audit_records', ['action' => 'stock.posted', 'operation_id' => $key]);
    expect(stockBalance($product->id, $source->id)->on_hand)->toBe('10.000000');

    $actor->removeRole('Administrator');
    expect($actor->fresh()->can(Capability::ReceiveStock->value))->toBeFalse();
    expect(fn () => $stock->receive($actor, $key, $product->id, $source->id, '10', 'Initial stock'))
        ->toThrow(AuthorizationException::class);
});

test('a failed audit record rolls back the stock level, ledger and operation claim', function () {
    [$actor, $product, $source] = stockFixture();
    $this->mock(RecordAudit::class, function ($audit): void {
        $audit->shouldReceive('handle')->once()->andThrow(new RuntimeException('Audit unavailable'));
    });

    expect(fn () => app(ManageStock::class)->receive($actor, stockKey(), $product->id, $source->id, '3', 'Receipt'))
        ->toThrow(RuntimeException::class, 'Audit unavailable');
    $this->assertDatabaseCount('stock_levels', 0);
    $this->assertDatabaseCount('stock_movements', 0);
    $this->assertDatabaseCount('stock_operations', 0);
});

test('reservations protect availability and shipment and release update both balances and history', function () {
    [$actor, $product, $source] = stockFixture();
    $stock = app(ManageStock::class);
    $reservations = app(ManageReservations::class);
    $stock->receive($actor, stockKey(), $product->id, $source->id, '10', 'Receipt');
    $operation = $reservations->reserve($actor, stockKey(), $product->id, $source->id, '7', 'Hold');
    $reservation = DB::table('stock_reservations')->where('stock_operation_id', $operation)->firstOrFail();
    expect(fn () => $stock->dispatch($actor, stockKey(), $product->id, $source->id, '4', 'Dispatch'))
        ->toThrow(ValidationException::class);
    expect(fn () => $reservations->reserve($actor, stockKey(), $product->id, $source->id, '4', 'Second hold'))
        ->toThrow(ValidationException::class);

    $reservations->dispatch($actor, stockKey(), $reservation->id, '4', 'Ship');
    $reservations->release($actor, stockKey(), $reservation->id, '3', 'Cancel remainder');
    expect(stockBalance($product->id, $source->id)->on_hand)->toBe('6.000000')
        ->and(stockBalance($product->id, $source->id)->reserved)->toBe('0.000000')
        ->and(app(ReconcileInventory::class)->discrepancies()['total'])->toBe(0);
    $this->assertDatabaseCount('stock_operations', 4);
    $this->assertDatabaseCount('stock_movements', 4);
});

test('transfer posting keeps stock in transit until receipt, return or loss', function () {
    [$actor, $product, $source, $destination, $transit] = stockFixture();
    $stock = app(ManageStock::class);
    $transfers = app(ManageTransfers::class);
    $stock->receive($actor, stockKey(), $product->id, $source->id, '15', 'Receipt');
    $items = [['product_id' => $product->id, 'quantity' => '10']];
    $key = stockKey();
    $id = $transfers->draft($actor, $key, $source->id, $destination->id, $items);
    expect($transfers->draft($actor, $key, $source->id, $destination->id, $items))->toBe($id);
    $transfers->dispatch($actor, stockKey(), $id);
    expect(stockBalance($product->id, $destination->id))->toBeNull()
        ->and(stockBalance($product->id, $transit->id)->on_hand)->toBe('10.000000');

    $transfers->receive($actor, stockKey(), $id, $product->id, '8');
    expect(fn () => $transfers->receive($actor, stockKey(), $id, $product->id, '3'))->toThrow(ValidationException::class);
    $transfers->returnToSource($actor, stockKey(), $id, $product->id, '1', 'Returned');
    $transfers->writeOff($actor, stockKey(), $id, $product->id, '1', 'Damaged');
    expect(stockBalance($product->id, $source->id)->on_hand)->toBe('6.000000')
        ->and(stockBalance($product->id, $destination->id)->on_hand)->toBe('8.000000')
        ->and(stockBalance($product->id, $transit->id)->on_hand)->toBe('0.000000')
        ->and(DB::table('stock_transfers')->where('id', $id)->value('status'))->toBe('closed')
        ->and(app(ReconcileInventory::class)->discrepancies()['total'])->toBe(0);
});

test('a failed multiline transfer leaves every balance, movement and draft unchanged', function () {
    [$actor, $product, $source, $destination, $transit] = stockFixture();
    $other = Product::factory()->create();
    app(ManageStock::class)->receive($actor, stockKey(), $product->id, $source->id, '5', 'Receipt');
    $transfers = app(ManageTransfers::class);
    $id = $transfers->draft($actor, stockKey(), $source->id, $destination->id, [
        ['product_id' => $product->id, 'quantity' => '3'],
        ['product_id' => $other->id, 'quantity' => '1'],
    ]);
    expect(fn () => $transfers->dispatch($actor, stockKey(), $id))->toThrow(ValidationException::class);
    expect(stockBalance($product->id, $source->id)->on_hand)->toBe('5.000000')
        ->and(stockBalance($product->id, $transit->id))->toBeNull()
        ->and(DB::table('stock_transfers')->where('id', $id)->value('status'))->toBe('draft');
    $this->assertDatabaseCount('stock_movements', 1);
    $this->assertDatabaseCount('stock_operations', 2);

    $transfers->cancel($actor, stockKey(), $id, 'No stock');
    expect(DB::table('stock_transfers')->where('id', $id)->value('status'))->toBe('cancelled');
});

test('counts detect stale revisions, corrections retain links and archive checks use live balances', function () {
    [$actor, $product, $source] = stockFixture();
    $stock = app(ManageStock::class);
    $receipt = $stock->receive($actor, stockKey(), $product->id, $source->id, '8', 'Receipt');
    $movement = DB::table('stock_movements')->where('stock_operation_id', $receipt)->value('id');
    expect(fn () => $stock->count($actor, stockKey(), $product->id, $source->id, 0, '2', 'Stale'))
        ->toThrow(ValidationException::class);
    expect(fn () => app(ManageCatalog::class)->archiveProduct($actor, $product))->toThrow(ValidationException::class);
    expect(fn () => app(ManageWarehouses::class)->archiveLocation($actor, $source->warehouse, $source))->toThrow(ValidationException::class);

    $stock->correct($actor, stockKey(), $movement, 'Wrong receipt');
    $this->assertDatabaseHas('stock_movements', ['corrects_movement_id' => $movement, 'on_hand_delta' => '-8']);
    $stock->count($actor, stockKey(), $product->id, $source->id, 2, '3', 'Physical count');
    $stock->threshold($actor, $product->id, null, '4');
    $stock->threshold($actor, $product->id, null, '5');
    $this->assertDatabaseCount('stock_thresholds', 1);
    $this->assertDatabaseHas('stock_thresholds', ['product_id' => $product->id, 'minimum' => '5']);
    expect(app(ReconcileInventory::class)->discrepancies()['total'])->toBe(0);

    DB::table('stock_levels')->where('product_id', $product->id)->update(['on_hand' => '2']);
    expect(app(ReconcileInventory::class)->discrepancies()['total'])->toBe(1);
});

test('warehouse balances average product capacity percentages across physical locations', function () {
    [$actor, $cartons, $source, $destination] = stockFixture();
    $warehouse = $source->warehouse;
    $overflow = StorageLocation::factory()->for($warehouse)->create();
    $metres = UnitOfMeasure::factory()->create(['precision' => 2]);
    $wrap = Product::factory()->for($metres, 'unit')->create();
    $stock = app(ManageStock::class);
    $transfers = app(ManageTransfers::class);
    $stock->receive($actor, stockKey(), $cartons->id, $source->id, '25', 'Receipt');
    $stock->receive($actor, stockKey(), $cartons->id, $overflow->id, '5', 'Receipt');
    $stock->receive($actor, stockKey(), $wrap->id, $source->id, '4.5', 'Receipt');
    $transfer = $transfers->draft($actor, stockKey(), $source->id, $destination->id, [['product_id' => $cartons->id, 'quantity' => '10']]);
    $transfers->dispatch($actor, stockKey(), $transfer);
    app(ManageReservations::class)->reserve($actor, stockKey(), $cartons->id, $source->id, '2', 'Hold');

    $createCount = fn (Product $product, string $maximum): array => [
        'kind' => 'count', 'operation_key' => stockKey(), 'product_id' => $product->id, 'location_id' => $source->id,
        'quantity' => stockBalance($product->id, $source->id)->on_hand, 'revision' => stockBalance($product->id, $source->id)->revision,
        'maximum' => $maximum, 'reason' => 'Physical count',
    ];
    $this->actingAs($actor);
    $cartonCount = $createCount($cartons, '40');
    $this->post(route('inventory.store'), $cartonCount)->assertRedirect(route('inventory.index', ['warehouse' => $warehouse->id]));
    $this->post(route('inventory.store'), $cartonCount)->assertSessionHasNoErrors();
    $this->post(route('inventory.store'), [...$createCount($wrap, '6'), 'revision' => 0])->assertSessionHasErrors('revision');
    $this->assertDatabaseCount('stock_capacities', 1);
    $this->post(route('inventory.store'), $createCount($wrap, '6'))->assertSessionHasNoErrors();

    $this->get(route('inventory.index'))->assertInertia(fn (AssertableInertia $page) => $page
        ->has('warehouses.data', 2)
        ->where('warehouses.data.0.id', $warehouse->id)
        ->where('warehouses.data.0.capacity_percentage', '62.5')
        ->where('warehouses.data.0.products_with_maximum', 2)
        ->where('warehouses.data.1.capacity_percentage', null));
    $this->get(route('inventory.index', ['warehouse' => $warehouse->id, 'search' => $cartons->sku]))
        ->assertInertia(fn (AssertableInertia $page) => $page->where('warehouse.id', $warehouse->id)
            ->has('balances.data', 1)
            ->where('balances.data.0.on_hand', '20.000000')
            ->where('balances.data.0.capacity_percentage', '50.0')
            ->has('balances.data.0.locations', 2));
});

test('warehouse capacity editing lists active products and saves changes atomically', function () {
    [$manager, $product, $source, $destination] = stockFixture();
    $warehouse = $source->warehouse;
    $unstocked = Product::factory()->create();
    $archived = Product::factory()->create(['archived_at' => now()]);
    $edit = route('inventory.balances.edit', $warehouse);
    $update = route('inventory.balances.update', $warehouse);
    $reader = User::factory()->create()->assignRole('Warehouse Staff');

    $this->actingAs($reader)->get($edit)->assertForbidden();
    $this->patch($update, ['capacities' => [$product->id => '50']])->assertForbidden();
    $this->actingAs($manager)->get($edit)->assertInertia(fn (AssertableInertia $page) => $page
        ->component('inventory/capacities')->has('products.data', 2));

    $this->patch($update, ['capacities' => [$product->id => '50', $unstocked->id => '10.5']])
        ->assertSessionHasErrors('capacities.'.$unstocked->id)
        ->assertInertiaFlashMissing('toast');
    $this->assertDatabaseCount('stock_capacities', 0);
    $this->patch($update, ['capacities' => [$archived->id => '100']])->assertSessionHasErrors('capacities.'.$archived->id);
    $this->from($edit)->patch($update, ['capacities' => [$product->id => '50', $unstocked->id => '10']])
        ->assertRedirect($edit)
        ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'Warehouse capacities saved.']);
    $this->assertDatabaseHas('stock_capacities', ['product_id' => $product->id, 'warehouse_id' => $warehouse->id, 'maximum' => '50']);
    $this->assertDatabaseMissing('stock_capacities', ['warehouse_id' => $destination->warehouse_id]);
    $this->get(route('inventory.index', ['warehouse' => $warehouse->id, 'search' => $unstocked->sku]))
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('balances.data.0.id', $unstocked->id)
            ->where('balances.data.0.capacity_percentage', '0.0')
            ->has('balances.data.0.locations', 0));
    $this->patch($update, ['capacities' => [$product->id => null]])->assertSessionHasNoErrors();
    $this->assertDatabaseMissing('stock_capacities', ['product_id' => $product->id]);
});

test('inventory screens and writes honor capabilities and expose reconciliation and movement history', function () {
    [$actor, $product, $source, , $transit] = stockFixture();
    $input = [
        'kind' => 'receive', 'operation_key' => stockKey(), 'product_id' => $product->id,
        'location_id' => $source->id, 'quantity' => '6', 'reason' => 'Opening balance',
    ];

    $this->get(route('inventory.index'))->assertRedirect(route('login'));
    $this->actingAs(User::factory()->create()->assignRole('Procurement Officer'))
        ->get(route('inventory.index'))->assertInertia(fn (AssertableInertia $page) => $page->where('canPost', false));
    $this->post(route('inventory.store'), $input)->assertForbidden();
    $this->get(route('inventory.posting', ['kind' => 'receive']))->assertForbidden();
    $this->actingAs(User::factory()->create()->assignRole('Warehouse Staff'))
        ->get(route('inventory.posting', ['kind' => 'adjust']))->assertForbidden();
    $this->get(route('inventory.posting', ['kind' => 'dispatch']))
        ->assertInertia(fn (AssertableInertia $page) => $page->where('kind', 'dispatch'));

    $this->actingAs($actor)->post(route('inventory.store'), [...$input, 'location_id' => $transit->id])->assertSessionHasErrors('location_id');
    $this->post(route('inventory.store'), $input)->assertRedirect(route('inventory.index'));
    $this->post(route('inventory.store'), [...$input, 'quantity' => '7'])->assertConflict();
    $this->get(route('inventory.history', ['product' => $product->id, 'location' => $source->id]))
        ->assertInertia(fn (AssertableInertia $page) => $page->has('movements.data', 1)->where('movements.data.0.reason', 'Opening balance'));
    $this->post(route('inventory.threshold'), ['product_id' => $product->id, 'minimum' => '7', 'warehouse_id' => 'all'])->assertSessionHasNoErrors();
    $this->get(route('inventory.reconciliation'))->assertInertia(fn (AssertableInertia $page) => $page
        ->where('discrepancies.total', 0)->where('thresholds.data.0.is_low', true)->where('thresholds.data.0.available', '6.000000'));
});

test('stock dates default to the business day and historical dates filter the movement ledger', function () {
    config(['app.business_timezone' => 'Asia/Kuala_Lumpur']);
    $this->travelTo(CarbonImmutable::parse('2026-11-30 17:00:00', 'UTC'));
    [$actor, $product, $source] = stockFixture();
    $input = [
        'kind' => 'receive', 'operation_key' => stockKey(), 'product_id' => $product->id,
        'location_id' => $source->id, 'quantity' => '6', 'reason' => 'Late entry',
    ];

    $this->actingAs($actor)->get(route('inventory.posting'))
        ->assertInertia(fn (AssertableInertia $page) => $page->where('today', '2026-12-01'));
    $this->post(route('inventory.store'), [...$input, 'effective_date' => '2026-12-02'])->assertSessionHasErrors('effective_date');
    $this->post(route('inventory.store'), [...$input, 'effective_date' => '2026-11-29'])->assertRedirect(route('inventory.index'));
    $this->post(route('inventory.store'), [...$input, 'effective_date' => '2026-11-29'])->assertRedirect(route('inventory.index'));
    $this->post(route('inventory.store'), [...$input, 'effective_date' => '2026-11-28'])->assertConflict();
    $this->post(route('inventory.store'), [...$input, 'operation_key' => stockKey(), 'reason' => 'Current day'])->assertRedirect(route('inventory.index'));

    $operation = DB::table('stock_operations')->where('operation_key', $input['operation_key'])->firstOrFail();
    expect($operation->effective_date)->toBe('2026-11-29')
        ->and(substr($operation->posted_at, 0, 10))->not->toBe($operation->effective_date)
        ->and(stockBalance($product->id, $source->id)->on_hand)->toBe('12.000000');
    $this->assertDatabaseHas('stock_operations', ['reason' => 'Current day', 'effective_date' => '2026-12-01']);
    $this->get(route('inventory.history', ['product' => $product->id, 'from' => '2026-11-29', 'through' => '2026-11-29']))
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->has('movements.data', 1)
            ->where('movements.data.0.effective_date', '2026-11-29')
            ->where('movements.data.0.reason', 'Late entry'));
    $this->getJson(route('inventory.history', ['from' => '2026-12-01', 'through' => '2026-11-29']))
        ->assertUnprocessable()->assertJsonValidationErrors('through');
});

test('transfer drafts record the signed-in requester, business date, reason and base units', function () {
    [$actor, $product, $source, $destination] = stockFixture();
    $secondProduct = Product::factory()->create();
    $input = [
        'operation_key' => stockKey(),
        'source' => $source->id,
        'destination' => $destination->id,
        'effective_date' => now(config()->string('app.business_timezone'))->subDay()->toDateString(),
        'reason' => 'Restock the south warehouse',
        'full_name' => 'Spoofed requester',
        'items' => [
            ['product_id' => $product->id, 'quantity' => '3'],
            ['product_id' => $secondProduct->id, 'quantity' => '4'],
        ],
    ];

    $this->actingAs($actor)->get(route('inventory.transfers.create'))
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('auth.user.name', $actor->name)
            ->where('products', fn ($products): bool => $products->contains(fn ($row): bool => $row['id'] === $product->id && $row['unit']['code'] === $product->unit->code)));

    $this->post(route('inventory.transfers.store'), [...$input, 'reason' => ''])->assertSessionHasErrors('reason');
    $this->post(route('inventory.transfers.store'), [...$input, 'items' => [$input['items'][0], $input['items'][0]]])->assertSessionHasErrors('items.1.product_id');
    $this->post(route('inventory.transfers.store'), $input)->assertSessionHasNoErrors();
    $transfer = DB::table('stock_transfers')->sole();
    $this->post(route('inventory.transfers.store'), $input)->assertRedirect(route('inventory.transfers.show', $transfer->id));
    $this->post(route('inventory.transfers.store'), [...$input, 'reason' => 'Changed details'])->assertConflict();

    $this->assertDatabaseHas('stock_operations', [
        'kind' => 'transfer_draft', 'origin_id' => $transfer->id,
        'actor_id' => $actor->id, 'effective_date' => $input['effective_date'], 'reason' => $input['reason'],
    ]);
    $this->assertDatabaseCount('stock_transfer_items', 2);
    $this->assertDatabaseCount('stock_movements', 0);

    $this->get(route('inventory.transfers.show', $transfer->id))
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('transfer.entered_by', $actor->name)
            ->where('transfer.transfer_date', $input['effective_date'])
            ->where('transfer.reason', $input['reason'])
            ->has('items', 2)
            ->where('items', fn ($items): bool => $items->contains(fn ($item): bool => $item['sku'] === $product->sku && $item['uom'] === $product->unit->code)));
});
