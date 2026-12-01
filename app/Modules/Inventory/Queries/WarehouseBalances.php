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
    public function details(Warehouse $warehouse, ?string $search, int $perPage): LengthAwarePaginator
    {
        return DB::table('stock_levels as levels')
            ->join('products', 'products.id', '=', 'levels.product_id')
            ->join('units_of_measure as units', 'units.id', '=', 'products.unit_of_measure_id')
            ->join('storage_locations as locations', 'locations.id', '=', 'levels.location_id')
            ->where('locations.warehouse_id', $warehouse->id)
            ->where('locations.is_transit', false)
            ->leftJoinSub($this->capacityUsage($warehouse->id), 'usage', 'usage.product_id', '=', 'levels.product_id')
            ->when($search !== null, fn (Builder $query) => $query->whereAny(['products.sku', 'products.name', 'locations.code'], 'ilike', '%'.$search.'%'))
            ->selectRaw('levels.*, products.sku, products.name as product_name, units.code as unit_code,
                locations.code as location_code, usage.maximum, usage.warehouse_on_hand,
                round(usage.percentage, 1) as capacity_percentage')
            ->selectRaw('(levels.on_hand - levels.reserved)::text as available')
            ->selectRaw('(products.archived_at is null and locations.archived_at is null and ?) as countable', [$warehouse->isActive()])
            ->orderBy('products.sku')->orderBy('locations.code')->orderBy('levels.id')->paginate($perPage)->withQueryString();
    }

    private function capacityUsage(?int $warehouseId = null): Builder
    {
        $onHand = DB::table('stock_levels as levels')
            ->join('storage_locations as locations', 'locations.id', '=', 'levels.location_id')
            ->where('locations.is_transit', false)->whereNull('locations.archived_at')
            ->when($warehouseId !== null, fn (Builder $query) => $query->where('locations.warehouse_id', $warehouseId))
            ->selectRaw('locations.warehouse_id, levels.product_id, sum(levels.on_hand) as on_hand')
            ->groupBy('locations.warehouse_id', 'levels.product_id');

        return DB::table('stock_capacities as limits')
            ->join('warehouses', 'warehouses.id', '=', 'limits.warehouse_id')
            ->join('products', 'products.id', '=', 'limits.product_id')
            ->leftJoinSub($onHand, 'stock', fn (JoinClause $join) => $join
                ->on('stock.warehouse_id', '=', 'limits.warehouse_id')->on('stock.product_id', '=', 'limits.product_id'))
            ->whereNull('warehouses.archived_at')->whereNull('products.archived_at')
            ->when($warehouseId !== null, fn (Builder $query) => $query->where('limits.warehouse_id', $warehouseId))
            ->selectRaw('limits.warehouse_id, limits.product_id, limits.maximum,
                coalesce(stock.on_hand, 0) as warehouse_on_hand,
                coalesce(stock.on_hand, 0) * 100 / limits.maximum as percentage');
    }
}
