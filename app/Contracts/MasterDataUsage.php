<?php

namespace App\Contracts;

/**
 * Called inside the transaction holding the affected master record lock.
 * Operational writers must take the same locks before accepting new work.
 */
interface MasterDataUsage
{
    public function productHasHistory(int $productId): bool;

    public function blocksProductArchive(int $productId): bool;

    public function blocksWarehouseArchive(int $warehouseId): bool;

    public function blocksLocationArchive(int $locationId): bool;
}
