<?php

namespace App\Modules\Inventory\Actions;

use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Catalog\Models\Product;
use App\Modules\Identity\Capability;
use App\Modules\Warehouse\Models\Warehouse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

final class ManageStock
{
    public function __construct(private StockPosting $posting, private RecordAudit $audit, private ManageStockCapacity $capacity) {}

    public function receive(User $actor, string $key, int $product, int $location, string $quantity, string $reason, ?string $effectiveDate = null): int
    {
        return $this->physical($actor, $key, 'receive', Capability::ReceiveStock, $product, $location, $quantity, $reason, $effectiveDate);
    }

    public function dispatch(User $actor, string $key, int $product, int $location, string $quantity, string $reason, ?string $effectiveDate = null): int
    {
        return $this->physical($actor, $key, 'dispatch', Capability::DispatchStock, $product, $location, $quantity, $reason, $effectiveDate);
    }

    public function adjust(User $actor, string $key, int $product, int $location, string $delta, string $reason, ?string $effectiveDate = null): int
    {
        return $this->physical($actor, $key, 'adjust', Capability::AdjustStock, $product, $location, $delta, $reason, $effectiveDate);
    }

    public function count(User $actor, string $key, int $product, int $location, int $revision, string $quantity, string $reason, ?string $effectiveDate = null, ?string $maximum = null): int
    {
        $quantity = $this->posting->quantity($quantity, allowZero: true);

        $maximum = $maximum === null ? null : $this->capacity->normalize($maximum);
        $payload = compact('product', 'location', 'revision', 'quantity');
        if ($maximum !== null) {
            $payload['maximum'] = $maximum;
        }

        return $this->posting->run($actor, [Capability::ReconcileStock], $key, 'count', 'physical_count', null, $reason, $payload, function (int $operation) use ($actor, $product, $location, $revision, $quantity, $maximum): array {
            [$catalog, $storage] = $this->posting->lockMasters([$product], [$location]);
            $this->posting->requirePhysical($storage->get($location));
            $this->posting->checkPrecision($catalog->get($product), $quantity);
            $level = $this->posting->level($product, $location);
            if ($level->revision !== $revision) {
                throw ValidationException::withMessages(['revision' => 'Stock changed since the count started. Refresh and review the balance before posting.']);
            }

            if ($maximum !== null) {
                $this->capacity->saveLocked($actor, $catalog->get($product), $storage->get($location)->warehouse_id, $maximum);
            }

            DB::table('stock_operations')->where('id', $operation)->update(['origin_id' => $level->id]);
            $delta = $this->posting->subtract($quantity, $level->on_hand);
            if ($delta === '0') {
                return [];
            }

            return [$this->posting->move($operation, $level, $delta)];
        }, effectiveDate: $effectiveDate);
    }

    public function correct(User $actor, string $key, int $movementId, string $reason): int
    {
        return $this->posting->run($actor, [Capability::ReconcileStock, Capability::AdjustStock], $key, 'correction', 'stock_movement', $movementId, $reason, [], function (int $operation) use ($movementId): array {
            $original = DB::table('stock_movements as movement')->join('stock_operations as posting', 'posting.id', '=', 'movement.stock_operation_id')
                ->where('movement.id', $movementId)->firstOrFail(['movement.*', 'posting.kind']);
            [, $storage] = $this->posting->lockMasters([$original->product_id], [$original->location_id]);
            $this->posting->requirePhysical($storage->get($original->location_id));

            if (! in_array($original->kind, ['receive', 'dispatch', 'adjust', 'count'], true)
                || DB::table('stock_movements')->where('corrects_movement_id', $movementId)->exists()) {
                throw ValidationException::withMessages(['movement_id' => 'Only uncorrected stand-alone movements can be reversed.']);
            }

            $level = $this->posting->level($original->product_id, $original->location_id);

            return [$this->posting->move($operation, $level, $this->posting->subtract('0', $original->on_hand_delta), corrects: $movementId)];
        });
    }

    public function threshold(User $actor, int $productId, ?int $warehouseId, string $minimum): void
    {
        $minimum = $this->posting->quantity($minimum, allowZero: true);

        DB::transaction(function () use ($actor, $productId, $warehouseId, $minimum): void {
            Gate::forUser(User::query()->findOrFail($actor->id))->authorize(Capability::ManageStockThresholds->value);
            $product = Product::query()->with('unit')->lockForUpdate()->findOrFail($productId);
            if (! $product->isActive()) {
                throw ValidationException::withMessages(['product_id' => 'Select an active product.']);
            }

            if ($warehouseId !== null && ! Warehouse::query()->lockForUpdate()->findOrFail($warehouseId)->isActive()) {
                throw ValidationException::withMessages(['warehouse_id' => 'Select an active warehouse.']);
            }

            $this->posting->checkPrecision($product, $minimum);
            $keys = ['product_id' => $productId, 'warehouse_id' => $warehouseId];
            DB::table('stock_thresholds')->upsert([$keys + ['minimum' => $minimum]], ['product_id', 'warehouse_id'], ['minimum']);
            $id = DB::table('stock_thresholds')->where($keys)->value('id');
            $this->audit->handle(AuditEvent::StockThresholdUpdated, $id, $actor->id);
        }, attempts: 3);
    }

    private function physical(User $actor, string $key, string $kind, Capability $capability, int $product, int $location, string $quantity, string $reason, ?string $effectiveDate = null): int
    {
        $quantity = $this->posting->quantity($quantity, allowNegative: $kind === 'adjust');

        return $this->posting->run($actor, [$capability], $key, $kind, 'standalone', null, $reason, compact('product', 'location', 'quantity'), function (int $operation) use ($kind, $product, $location, $quantity): array {
            [$catalog, $storage] = $this->posting->lockMasters([$product], [$location]);
            $this->posting->requirePhysical($storage->get($location));
            $this->posting->checkPrecision($catalog->get($product), $quantity);
            $level = $this->posting->level($product, $location);

            return [$this->posting->move($operation, $level, $kind === 'dispatch' ? '-'.$quantity : $quantity)];
        }, effectiveDate: $effectiveDate);
    }
}
