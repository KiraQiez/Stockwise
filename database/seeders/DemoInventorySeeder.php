<?php

namespace Database\Seeders;

use App\Models\User;
use App\Modules\Audit\AuditEvent;
use App\Modules\Catalog\Models\Product;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\Models\Role;
use App\Modules\Inventory\Actions\ManageReservations;
use App\Modules\Inventory\Actions\ManageStock;
use App\Modules\Inventory\Actions\ManageTransfers;
use App\Modules\Warehouse\Models\StorageLocation;
use App\Modules\Warehouse\Models\Warehouse;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Ramsey\Uuid\Uuid;
use RuntimeException;

class DemoInventorySeeder extends Seeder
{
    public function run(ManageStock $stock, ManageReservations $reservations, ManageTransfers $transfers): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('Demo inventory can only be seeded in local and testing environments.');
        }

        DB::transaction(function () use ($stock, $reservations, $transfers): void {
            $hub = Warehouse::query()->where('code', 'KUL-01')->lockForUpdate()->first();
            $actor = User::query()->where('email', 'superadmin@example.com')->where('status', AccountStatus::Active)->first();
            if ($hub === null || ! $actor?->hasRole(Role::SUPER_ADMIN)) {
                $this->command?->warn('Sample inventory requires the Kuala Lumpur fixture and active showcase Super Admin.');

                return;
            }

            if (! $this->posted('opening-DEMO-CARTON')) {
                $this->seedOriginal($actor, $hub, $stock, $reservations, $transfers);
            }
            if (! $this->posted('regional-v1-CTN-3020-KUL-01')) {
                $this->seedRegional($actor, $stock, $reservations, $transfers);
            }
        }, attempts: 3);
    }

    private function seedOriginal(User $actor, Warehouse $hub, ManageStock $stock, ManageReservations $reservations, ManageTransfers $transfers): void
    {
        $branch = Warehouse::query()->where('code', 'PEN-01')->whereIn('id', $this->fixtureIds(AuditEvent::WarehouseCreated))->first();
        $source = $hub->locations()->where('code', 'A-01')->whereIn('id', $this->fixtureIds(AuditEvent::StorageLocationCreated))->first();
        $destination = $branch?->locations()->where('code', 'A-01')->whereIn('id', $this->fixtureIds(AuditEvent::StorageLocationCreated))->first();

        $openingStock = [
            'CTN-4030' => ['DEMO-CARTON', '240'],
            'TAP-4850' => ['DEMO-TAPE', '85'],
            'LBL-100150' => ['DEMO-LABEL', '30'],
            'WRP-0500' => ['DEMO-WRAP', '140.50'],
            'PPE-GLV-M' => ['DEMO-GLOVE', '60'],
        ];
        $products = Product::query()->whereIn('sku', array_keys($openingStock))
            ->whereIn('id', $this->fixtureIds(AuditEvent::ProductCreated))->whereNull('archived_at')->pluck('id', 'sku');

        if (! $hub->isActive() || ! $branch?->isActive() || ! $source?->acceptsPhysicalWork()
            || ! $destination?->acceptsPhysicalWork() || $products->count() !== count($openingStock)) {
            $this->command?->warn('Demo inventory requires active demo products, warehouses and stockrooms.');

            return;
        }

        $date = now(config()->string('app.business_timezone'))->toImmutable();
        foreach ($openingStock as $sku => [$legacySku, $quantity]) {
            $stock->receive($actor, $this->key('opening-'.$legacySku), $products[$sku], $source->id, $quantity, 'Opening warehouse stock', $date->subDays(12)->toDateString());
        }

        $cartons = $products['CTN-4030'];
        $tape = $products['TAP-4850'];
        $labels = $products['LBL-100150'];
        $wrap = $products['WRP-0500'];
        $gloves = $products['PPE-GLV-M'];

        $stock->receive($actor, $this->key('branch-receipt'), $labels, $destination->id, '8', 'Penang replenishment delivery', $date->subDays(8)->toDateString());
        $stock->dispatch($actor, $this->key('label-dispatch'), $labels, $source->id, '18', 'Courier label replenishment', $date->subDays(5)->toDateString());
        $adjustment = $stock->adjust($actor, $this->key('wrap-adjustment'), $wrap, $source->id, '-2.50', 'Damaged protective wrap reported', $date->subDays(3)->toDateString());
        $adjustedMovement = DB::table('stock_movements')->where('stock_operation_id', $adjustment)->sole();
        $stock->correct($actor, $this->key('wrap-reversal'), $adjustedMovement->id, 'Damage was reported against the wrong roll');

        $gloveBalance = DB::table('stock_levels')->where('product_id', $gloves)->where('location_id', $source->id)
            ->selectRaw('revision, (on_hand - 1)::text as counted')->sole();
        $stock->count($actor, $this->key('glove-count'), $gloves, $source->id, $gloveBalance->revision, $gloveBalance->counted, 'Cycle count found one fewer pair of gloves');

        $reservation = $reservations->reserve($actor, $this->key('carton-reservation'), $cartons, $source->id, '30', 'Cartons for the next outbound shipment', $date->subDays(2)->toDateString());
        $reservationId = (int) DB::table('stock_reservations')->where('stock_operation_id', $reservation)->value('id');
        $reservations->dispatch($actor, $this->key('carton-partial-shipment'), $reservationId, '10', 'First batch collected by courier');
        $reservation = $reservations->reserve($actor, $this->key('glove-reservation'), $gloves, $source->id, '12', 'Gloves for warehouse crew', $date->subDay()->toDateString());
        $reservationId = (int) DB::table('stock_reservations')->where('stock_operation_id', $reservation)->value('id');
        $reservations->release($actor, $this->key('glove-release'), $reservationId, '12', 'Crew request cancelled');

        $transfers->draft($actor, $this->key('draft-transfer'), $source->id, $destination->id, [
            ['product_id' => $gloves, 'quantity' => '12'],
            ['product_id' => $wrap, 'quantity' => '20.50'],
        ], 'Replenish Penang packing supplies');
        $inTransit = $transfers->draft($actor, $this->key('partial-transfer'), $source->id, $destination->id, [
            ['product_id' => $cartons, 'quantity' => '40'],
            ['product_id' => $tape, 'quantity' => '20'],
        ], 'Weekly transfer to Penang');
        $transfers->dispatch($actor, $this->key('partial-transfer-dispatch'), $inTransit);
        $transfers->receive($actor, $this->key('partial-transfer-receipt'), $inTransit, $cartons, '25');

        $completed = $transfers->draft($actor, $this->key('completed-transfer'), $source->id, $destination->id, [
            ['product_id' => $tape, 'quantity' => '10'],
        ], 'Packing tape delivery to Penang');
        $transfers->dispatch($actor, $this->key('completed-transfer-dispatch'), $completed);
        $transfers->receive($actor, $this->key('completed-transfer-receipt'), $completed, $tape, '10');

        $cancelled = $transfers->draft($actor, $this->key('cancelled-transfer'), $source->id, $destination->id, [
            ['product_id' => $labels, 'quantity' => '4'],
        ], 'Extra dispatch labels requested');
        $transfers->cancel($actor, $this->key('cancel-transfer'), $cancelled, 'Penang received enough labels in its last delivery');

        foreach ([[$labels, $hub->id, '20'], [$cartons, null, '100']] as [$productId, $warehouseId, $minimum]) {
            if (! DB::table('stock_thresholds')->where(['product_id' => $productId, 'warehouse_id' => $warehouseId])->exists()) {
                $stock->threshold($actor, $productId, $warehouseId, $minimum);
            }
        }
    }

    private function seedRegional(User $actor, ManageStock $stock, ManageReservations $reservations, ManageTransfers $transfers): void
    {
        $warehouseCodes = array_keys(DemoMasterDataSeeder::WAREHOUSES);
        $skus = array_slice(array_keys(DemoMasterDataSeeder::PRODUCTS), 5);
        $products = Product::query()->whereIn('sku', $skus)->whereNull('archived_at')
            ->whereIn('id', $this->fixtureIds(AuditEvent::ProductCreated))->pluck('id', 'sku');
        $warehouses = Warehouse::query()->whereIn('code', $warehouseCodes)->whereNull('archived_at')
            ->whereIn('id', $this->fixtureIds(AuditEvent::WarehouseCreated))->pluck('id', 'code');
        $locations = StorageLocation::query()->forPhysicalWork()
            ->whereIn('id', $this->fixtureIds(AuditEvent::StorageLocationCreated))
            ->whereIn('warehouse_id', $warehouses->values())
            ->whereIn('code', ['A-01', 'PK-01', 'ST-01'])->get()->groupBy('warehouse_id');
        if ($products->count() !== count($skus) || $warehouses->count() !== count($warehouseCodes)
            || $locations->flatten(1)->count() !== count($warehouseCodes) * 3) {
            $this->command?->warn('Skipped regional inventory because some fixture identifiers are occupied or inactive.');

            return;
        }

        $date = now(config()->string('app.business_timezone'))->toImmutable();
        $binCodes = ['A-01', 'PK-01', 'ST-01'];
        foreach ($skus as $index => $sku) {
            foreach ($warehouseCodes as $branch => $warehouseCode) {
                $warehouseId = $warehouses[$warehouseCode];
                $bin = $binCodes[$index % count($binCodes)];
                $location = $locations[$warehouseId]->firstWhere('code', $bin);
                $quantity = (string) (24 + ($index * 23 + $branch * 11) % 180);
                $day = $date->subDays(8 + ($index * 3 + $branch) % 36)->toDateString();
                $stock->receive($actor, $this->key("regional-v1-{$sku}-{$warehouseCode}"), $products[$sku], $location->id, $quantity, 'Supplier restock for '.$warehouseCode, $day);
            }
        }

        $restockReasons = ['Replenish outbound packing lanes', 'Weekly inter-branch stock rotation', 'Restock the regional dispatch team'];
        for ($index = 0; $index < 12; $index++) {
            $warehouse = $warehouseCodes[$index % count($warehouseCodes)];
            $nextWarehouse = $warehouseCodes[($index + 1) % count($warehouseCodes)];
            $sku = $skus[$index];
            $product = $products[$sku];
            $secondProduct = $products[$skus[$index + 3]];
            $bin = $binCodes[$index % count($binCodes)];
            $source = $locations[$warehouses[$warehouse]]->firstWhere('code', $bin);
            $destination = $locations[$warehouses[$nextWarehouse]]->firstWhere('code', $bin);
            $key = 'regional-v1-transfer-'.$index;
            $draft = $transfers->draft($actor, $this->key($key), $source->id, $destination->id, [
                ['product_id' => $product, 'quantity' => '12'],
                ['product_id' => $secondProduct, 'quantity' => '8'],
            ], $restockReasons[$index % count($restockReasons)], $date->subDays(12 - $index)->toDateString());

            switch (intdiv($index, 3)) {
                case 1:
                    $transfers->dispatch($actor, $this->key($key.'-dispatch'), $draft);
                    $transfers->receive($actor, $this->key($key.'-partial'), $draft, $product, '6');
                    break;
                case 2:
                    $transfers->dispatch($actor, $this->key($key.'-dispatch'), $draft);
                    $transfers->receive($actor, $this->key($key.'-receipt-first'), $draft, $product, '12');
                    $transfers->receive($actor, $this->key($key.'-receipt-second'), $draft, $secondProduct, '8');
                    break;
                case 3:
                    $transfers->cancel($actor, $this->key($key.'-cancel'), $draft, 'Destination stock was replenished by a supplier delivery');
                    break;
            }
        }

        foreach (array_slice($skus, 12, 8) as $index => $sku) {
            $warehouseId = $warehouses[$warehouseCodes[$index % count($warehouseCodes)]];
            $location = $locations[$warehouseId]->firstWhere('code', $binCodes[$index % count($binCodes)]);
            $product = $products[$sku];
            $key = 'regional-v1-order-'.$index;
            $reservation = $reservations->reserve($actor, $this->key($key), $product, $location->id, '12', 'Hold for outbound order SO-'.(4721 + $index));
            $reservationId = (int) DB::table('stock_reservations')->where('stock_operation_id', $reservation)->value('id');
            if ($index % 2 === 0) {
                $reservations->dispatch($actor, $this->key($key.'-dispatch'), $reservationId, '12', 'Courier collected the full shipment');
            } else {
                $reservations->release($actor, $this->key($key.'-release'), $reservationId, '4', 'Customer reduced the order quantity');
            }
            if (! DB::table('stock_thresholds')->where(['product_id' => $product, 'warehouse_id' => $warehouseId])->exists()) {
                $stock->threshold($actor, $product, $warehouseId, $index % 2 === 0 ? '180' : '30');
            }
        }
    }

    private function posted(string $operation): bool
    {
        return DB::table('stock_operations')->where('operation_key', $this->key($operation))->exists();
    }

    private function fixtureIds(AuditEvent $event): Builder
    {
        return DB::table('audit_records')->where(['action' => $event->value, 'actor_id' => null])->select('subject_id');
    }

    private function key(string $operation): string
    {
        return Uuid::uuid5(Uuid::NAMESPACE_URL, 'stockwise.demo.inventory/'.$operation)->toString();
    }
}
