<?php

namespace App\Modules\Inventory\Events;

use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;

final readonly class StockChanged implements ShouldDispatchAfterCommit
{
    /** @param list<int> $stockLevelIds */
    public function __construct(public int $operationId, public array $stockLevelIds) {}
}
