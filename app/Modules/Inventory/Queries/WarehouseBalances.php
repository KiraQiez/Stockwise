<?php

namespace App\Modules\Inventory\Queries;

use App\Modules\Warehouse\Models\Warehouse;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Facades\DB;
use stdClass;

final class WarehouseBalances
{
    /** @return LengthAwarePaginator<int, stdClass> */
    public function overview(?string $search, int $perPage): LengthAwarePaginator
    {
        $usage = DB::query()->fromSub($this->capacityUsage(), 'usage')
            ->selectRaw('warehouse_id, count(*) as products_with_maximum, round(avg(percentage), 1) as capacity_percentage')
            ->groupBy('warehouse_id');

        return DB::table('warehouses')
            ->leftJoinSub($usage, 'usage', 'usage.warehouse_id', '=', 'warehouses.id')
            ->when($search !== null, fn (Builder $query) => $query->whereAny(['warehouses.code', 'warehouses.name'], 'ilike', '%'.$search.'%'))
            ->selectRaw('warehouses.id, warehouses.code, warehouses.name, warehouses.archived_at,
                usage.capacity_percentage, coalesce(usage.products_with_maximum, 0) as products_with_maximum')
            ->orderBy('warehouses.code')->orderBy('warehouses.id')->paginate($perPage)->withQueryString();
    }

    /** @return LengthAwarePaginator<int, stdClass> */
    public function products(Warehouse $warehouse, ?string $search, int $perPage, bool $editing = false): LengthAwarePaginator
    {
        $products = DB::table('products')
            ->join('units_of_measure as units', 'units.id', '=', 'products.unit_of_measure_id')
            ->leftJoinSub($this->physicalTotals($warehouse->id), 'stock', 'stock.product_id', '=', 'products.id')
            ->leftJoin('stock_capacities as limits', fn (JoinClause $join) => $join
                ->on('limits.product_id', '=', 'products.id')->where('limits.warehouse_id', $warehouse->id))
            ->whereNull('products.archived_at')
            ->when(! $editing, fn (Builder $query) => $query->where(fn (Builder $query) => $query
                ->whereNotNull('stock.product_id')->orWhereNotNull('limits.maximum')))
            ->when($search !== null, function (Builder $query) use ($warehouse, $search, $editing): void {
                $term = '%'.$search.'%';
                $query->where(function (Builder $matches) use ($warehouse, $term, $editing): void {
                    $matches->whereAny(['products.sku', 'products.name'], 'ilike', $term);
                    if (! $editing) {
                        $matches->orWhereExists(fn (Builder $locations) => $locations
                            ->selectRaw('1')->from('stock_levels as levels')
                            ->join('storage_locations as locations', 'locations.id', '=', 'levels.location_id')
                            ->whereColumn('levels.product_id', 'products.id')
                            ->where('locations.warehouse_id', $warehouse->id)
                            ->where('locations.is_transit', false)->whereNull('locations.archived_at')
                            ->where('locations.code', 'ilike', $term));
                    }
                });
            })
            ->selectRaw('products.id, products.sku, products.name, units.code as unit_code, units.precision,
                coalesce(stock.on_hand, 0)::text as on_hand, coalesce(stock.reserved, 0)::text as reserved,
                (coalesce(stock.on_hand, 0) - coalesce(stock.reserved, 0))::text as available, limits.maximum,
                round(coalesce(stock.on_hand, 0) * 100 / limits.maximum, 1) as capacity_percentage')
            ->orderBy('products.sku')->orderBy('products.id')->paginate($perPage)->withQueryString();

        if ($editing || $products->isEmpty()) {
            return $products;
        }

        $locations = DB::table('stock_levels as levels')
            ->join('storage_locations as locations', 'locations.id', '=', 'levels.location_id')
            ->where('locations.warehouse_id', $warehouse->id)->where('locations.is_transit', false)
            ->whereNull('locations.archived_at')
            ->whereIn('levels.product_id', $products->getCollection()->pluck('id'))
            ->selectRaw('levels.id, levels.product_id, levels.location_id, locations.code,
                levels.on_hand, levels.reserved, (levels.on_hand - levels.reserved)::text as available')
            ->orderBy('locations.code')->get()->groupBy('product_id');

        return $products->through(function (stdClass $product) use ($locations): stdClass {
            $product->locations = $locations->get($product->id, collect())->values();

            return $product;
        });
    }

    private function physicalTotals(?int $warehouseId = null): Builder
    {
        return DB::table('stock_levels as levels')
            ->join('storage_locations as locations', 'locations.id', '=', 'levels.location_id')
            ->where('locations.is_transit', false)->whereNull('locations.archived_at')
            ->when($warehouseId !== null, fn (Builder $query) => $query->where('locations.warehouse_id', $warehouseId))
            ->selectRaw('locations.warehouse_id, levels.product_id, sum(levels.on_hand) as on_hand, sum(levels.reserved) as reserved')
            ->groupBy('locations.warehouse_id', 'levels.product_id');
    }

    private function capacityUsage(?int $warehouseId = null): Builder
    {
        return DB::table('stock_capacities as limits')
            ->join('warehouses', 'warehouses.id', '=', 'limits.warehouse_id')
            ->join('products', 'products.id', '=', 'limits.product_id')
            ->leftJoinSub($this->physicalTotals($warehouseId), 'stock', fn (JoinClause $join) => $join
                ->on('stock.warehouse_id', '=', 'limits.warehouse_id')->on('stock.product_id', '=', 'limits.product_id'))
            ->whereNull('warehouses.archived_at')->whereNull('products.archived_at')
            ->when($warehouseId !== null, fn (Builder $query) => $query->where('limits.warehouse_id', $warehouseId))
            ->selectRaw('limits.warehouse_id, limits.product_id, limits.maximum,
                coalesce(stock.on_hand, 0) as warehouse_on_hand,
                coalesce(stock.on_hand, 0) * 100 / limits.maximum as percentage');
    }
}
