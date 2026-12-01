<?php

namespace App\Modules\Inventory\Actions;

use App\Contracts\ProductStockCapacity;
use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Catalog\Models\Product;
use App\Modules\Identity\Capability;
use App\Modules\Warehouse\Models\Warehouse;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use stdClass;

final class ManageStockCapacity implements ProductStockCapacity
{
    public function __construct(private StockPosting $posting, private RecordAudit $audit) {}

    /** @return list<array{id: int, code: string, name: string, maximum: ?string}> */
    public function warehouses(?Product $product): array
    {
        return array_values(DB::table('warehouses')->whereNull('warehouses.archived_at')
            ->leftJoin('stock_capacities as limits', fn (JoinClause $join) => $join
                ->on('limits.warehouse_id', '=', 'warehouses.id')->where('limits.product_id', $product?->id))
            ->orderBy('warehouses.code')
            ->get(['warehouses.id', 'warehouses.code', 'warehouses.name', 'limits.maximum'])
            ->map(fn (stdClass $warehouse): array => [
                'id' => (int) $warehouse->id, 'code' => $warehouse->code, 'name' => $warehouse->name, 'maximum' => $warehouse->maximum,
            ])->all());
    }

    public function hasLimits(Product $product): bool
    {
        return DB::table('stock_capacities')->where('product_id', $product->id)
            ->whereIn('warehouse_id', Warehouse::query()->whereNull('archived_at')->select('id'))->exists();
    }

    /** @param array<array-key, string|null> $limits */
    public function configure(User $actor, Product $product, array $limits): void
    {
        if ($limits === []) {
            return;
        }

        Gate::forUser($actor)->authorize(Capability::ViewWarehouses->value);
        ksort($limits, SORT_NUMERIC);
        $product->loadMissing('unit');

        foreach ($limits as $id => $value) {
            $field = "capacities.{$id}";
            $warehouseId = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
            if ($warehouseId === false || ! Warehouse::query()->lockForUpdate()->find($warehouseId)?->isActive()) {
                throw ValidationException::withMessages([$field => 'Select an active warehouse.']);
            }

            $maximum = $value === null ? null : $this->normalize($value, $field);
            $this->saveLocked($actor, $product, $warehouseId, $maximum, $field);
        }
    }

    /** @param array<array-key, string|null> $limits */
    public function configureWarehouse(User $actor, Warehouse $warehouse, array $limits): void
    {
        DB::transaction(function () use ($actor, $warehouse, $limits): void {
            Gate::forUser($actor)->authorize(Capability::ManageStockThresholds->value);
            $maximums = [];
            foreach ($limits as $id => $value) {
                $field = "capacities.{$id}";
                $productId = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
                if ($productId === false) {
                    throw ValidationException::withMessages([$field => 'Select an active product.']);
                }

                $maximums[$productId] = $value === null ? null : $this->normalize($value, $field);
            }

            $products = Product::query()->with('unit')->whereKey(array_keys($maximums))
                ->orderBy('id')->lockForUpdate()->get()->keyBy('id');
            if (! Warehouse::query()->lockForUpdate()->findOrFail($warehouse->id)->isActive()) {
                throw ValidationException::withMessages(['warehouse' => 'Select an active warehouse.']);
            }

            foreach ($maximums as $id => $maximum) {
                $product = $products->get($id);
                if (! $product?->isActive()) {
                    throw ValidationException::withMessages(["capacities.{$id}" => 'Select an active product.']);
                }

                $this->saveLocked($actor, $product, $warehouse->id, $maximum, "capacities.{$id}");
            }
        }, attempts: 3);
    }

    public function normalize(string $value, string $field = 'maximum'): string
    {
        try {
            return $this->posting->quantity($value);
        } catch (ValidationException) {
            throw ValidationException::withMessages([$field => 'Enter a positive maximum using up to six decimal places.']);
        }
    }

    /** The caller holds the product and warehouse locks. */
    public function saveLocked(User $actor, Product $product, int $warehouseId, ?string $maximum, string $field = 'maximum'): void
    {
        $keys = ['warehouse_id' => $warehouseId, 'product_id' => $product->id];
        if ($maximum === null) {
            $changed = DB::table('stock_capacities')->where($keys)->delete();
        } else {
            try {
                $this->posting->checkPrecision($product, $maximum);
            } catch (ValidationException) {
                throw ValidationException::withMessages([$field => 'The maximum exceeds the product’s base unit precision.']);
            }

            $changed = DB::affectingStatement(
                'insert into stock_capacities (warehouse_id, product_id, maximum) values (?, ?, ?)
                on conflict (warehouse_id, product_id) do update set maximum = excluded.maximum
                where stock_capacities.maximum <> excluded.maximum',
                [$warehouseId, $product->id, $maximum],
            );
        }

        if ($changed > 0) {
            $this->audit->handle(AuditEvent::StockCapacityUpdated, $product->id, $actor->id, ['warehouse_ids' => [$warehouseId]]);
        }
    }
}
