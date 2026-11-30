<?php

namespace App\Support;

use App\Contracts\MasterDataUsage;

final class NoOperationalUsage implements MasterDataUsage
{
    public function productHasHistory(int $productId): bool
    {
        return false;
    }

    public function blocksProductArchive(int $productId): bool
    {
        return false;
    }

    public function blocksWarehouseArchive(int $warehouseId): bool
    {
        return false;
    }

    public function blocksLocationArchive(int $locationId): bool
    {
        return false;
    }
}
