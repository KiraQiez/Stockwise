<?php

namespace App\Modules\Inventory\Queries;

use App\Contracts\MasterDataUsage;
use Illuminate\Support\Facades\DB;

final class InventoryUsage implements MasterDataUsage
{
    public function productHasHistory(int $productId): bool
    {
        return DB::table('stock_movements')->where('product_id', $productId)->exists()
            || DB::table('stock_transfer_items')->where('product_id', $productId)->exists();
    }

    public function blocksProductArchive(int $productId): bool
    {
        return DB::table('stock_levels')->where('product_id', $productId)->where('on_hand', '>', 0)->exists()
            || DB::table('stock_transfer_items as items')->join('stock_transfers as transfers', 'transfers.id', '=', 'items.stock_transfer_id')
                ->where('items.product_id', $productId)->whereIn('transfers.status', ['draft', 'in_transit'])->exists();
    }

    public function blocksWarehouseArchive(int $warehouseId): bool
    {
        $locations = fn () => DB::table('storage_locations')->where('warehouse_id', $warehouseId)->select('id');

        return DB::table('stock_levels')->whereIn('location_id', $locations())->where('on_hand', '>', 0)->exists()
            || DB::table('stock_transfers')->whereIn('status', ['draft', 'in_transit'])
                ->where(fn ($query) => $query->whereIn('source_location_id', $locations())->orWhereIn('destination_location_id', $locations()))->exists();
    }

    public function blocksLocationArchive(int $locationId): bool
    {
        return DB::table('stock_levels')->where('location_id', $locationId)->where('on_hand', '>', 0)->exists()
            || DB::table('stock_transfers')->whereIn('status', ['draft', 'in_transit'])
                ->where(fn ($query) => $query->where('source_location_id', $locationId)->orWhere('destination_location_id', $locationId))->exists();
    }
}
