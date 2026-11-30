<?php

namespace Database\Seeders;

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\Models\Role;
use App\Modules\Inventory\Actions\ManageReservations;
use App\Modules\Inventory\Actions\ManageStock;
use App\Modules\Inventory\Actions\ManageTransfers;
use App\Modules\Warehouse\Models\Warehouse;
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
            $hub = Warehouse::query()->where('code', 'DEMO-WH')->lockForUpdate()->firstOrFail();

            // This receipt and the rest of the demo operations commit together.
            if (DB::table('stock_operations')->where('operation_key', $this->key('opening-DEMO-CARTON'))->exists()) {
                return;
            }

            $actor = User::query()->where('email', 'superadmin@example.com')->where('status', AccountStatus::Active)->first();
            if (! $actor?->hasRole(Role::SUPER_ADMIN)) {
                $this->command?->warn('Demo inventory requires the active demo Super Admin.');

                return;
            }

            $branch = Warehouse::query()->where('code', 'DEMO-PG')->firstOrFail();
            $source = $hub->locations()->where('code', 'DEMO-BIN')->firstOrFail();
            $destination = $branch->locations()->where('code', 'DEMO-BIN')->firstOrFail();

            $openingStock = [
                'DEMO-CARTON' => '240',
                'DEMO-TAPE' => '85',
                'DEMO-LABEL' => '30',
                'DEMO-WRAP' => '140.50',
                'DEMO-GLOVE' => '60',
            ];
            $products = Product::query()->whereIn('sku', array_keys($openingStock))
                ->whereNull('archived_at')->pluck('id', 'sku');

            if (! $hub->isActive() || ! $branch->isActive() || ! $source->isActive()
                || ! $destination->isActive() || $products->count() !== count($openingStock)) {
                $this->command?->warn('Demo inventory requires active demo products, warehouses and stockrooms.');

                return;
            }

            $date = now(config()->string('app.business_timezone'))->toImmutable();
            foreach ($openingStock as $sku => $quantity) {
                $stock->receive($actor, $this->key('opening-'.$sku), $products[$sku], $source->id, $quantity, 'Opening demo stock', $date->subDays(12)->toDateString());
            }

            $cartons = $products['DEMO-CARTON'];
            $tape = $products['DEMO-TAPE'];
            $labels = $products['DEMO-LABEL'];
            $wrap = $products['DEMO-WRAP'];
            $gloves = $products['DEMO-GLOVE'];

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
        }, attempts: 3);
    }

    private function key(string $operation): string
    {
        return Uuid::uuid5(Uuid::NAMESPACE_URL, 'stockwise.demo.inventory/'.$operation)->toString();
    }
}
