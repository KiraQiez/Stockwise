<?php

namespace App\Contracts;

use App\Models\User;
use App\Modules\Catalog\Models\Product;

interface ProductStockCapacity
{
    /** @return list<array{id: int, code: string, name: string, maximum: ?string}> */
    public function warehouses(?Product $product): array;

    public function hasLimits(Product $product): bool;

    /**
     * Called during the authorized product save, within the product transaction.
     *
     * @param  array<array-key, string|null>  $limits
     */
    public function configure(User $actor, Product $product, array $limits): void;
}
