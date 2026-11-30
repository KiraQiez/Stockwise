<?php

namespace App\Modules\Inventory\Queries;

use App\Modules\Catalog\Models\Product;
use App\Modules\Warehouse\Models\StorageLocation;
use App\Modules\Warehouse\Models\Warehouse;

final class InventoryOptions
{
    /** @return array<string, mixed> */
    public function posting(): array
    {
        return [
            'products' => Product::query()->with('unit:id,code')->whereNull('archived_at')->orderBy('sku')->get(['id', 'sku', 'name', 'unit_of_measure_id']),
            'locations' => StorageLocation::query()->forPhysicalWork()->with('warehouse:id,code')->orderBy('warehouse_id')->orderBy('code')
                ->get(['id', 'warehouse_id', 'code', 'name']),
        ];
    }

    /** @return array<string, mixed> */
    public function thresholds(): array
    {
        return [
            'products' => Product::query()->whereNull('archived_at')->orderBy('sku')->get(['id', 'sku', 'name']),
            'warehouses' => Warehouse::query()->whereNull('archived_at')->orderBy('code')->get(['id', 'code', 'name']),
        ];
    }
}
