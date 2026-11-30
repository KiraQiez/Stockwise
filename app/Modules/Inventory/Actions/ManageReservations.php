<?php

namespace App\Modules\Inventory\Actions;

use App\Models\User;
use App\Modules\Identity\Capability;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class ManageReservations
{
    public function __construct(private StockPosting $posting) {}

    public function reserve(User $actor, string $key, int $product, int $location, string $quantity, string $reason, ?string $effectiveDate = null): int
    {
        $quantity = $this->posting->quantity($quantity);

        return $this->posting->run($actor, [Capability::DispatchStock], $key, 'reserve', 'reservation', null, $reason, compact('product', 'location', 'quantity'), function (int $operation) use ($product, $location, $quantity): array {
            [$catalog, $storage] = $this->posting->lockMasters([$product], [$location]);
            $this->posting->requirePhysical($storage->get($location));
            $this->posting->checkPrecision($catalog->get($product), $quantity);
            $level = $this->posting->level($product, $location);
            $id = DB::table('stock_reservations')->insertGetId([
                'product_id' => $product, 'location_id' => $location, 'remaining' => $quantity, 'stock_operation_id' => $operation,
            ]);
            DB::table('stock_operations')->where('id', $operation)->update(['origin_id' => $id]);

            return [$this->posting->move($operation, $level, '0', $quantity)];
        }, effectiveDate: $effectiveDate);
    }

    public function release(User $actor, string $key, int $id, string $quantity, string $reason): int
    {
        return $this->consume($actor, $key, $id, $quantity, $reason, false);
    }

    public function dispatch(User $actor, string $key, int $id, string $quantity, string $reason): int
    {
        return $this->consume($actor, $key, $id, $quantity, $reason, true);
    }

    private function consume(User $actor, string $key, int $id, string $quantity, string $reason, bool $dispatch): int
    {
        $quantity = $this->posting->quantity($quantity);

        return $this->posting->run($actor, [Capability::DispatchStock], $key, $dispatch ? 'reserved_dispatch' : 'release', 'reservation', $id, $reason, compact('quantity'), function (int $operation) use ($id, $quantity, $dispatch): array {
            $reservation = DB::table('stock_reservations')->where('id', $id)->lockForUpdate()->firstOrFail();
            $remaining = $this->posting->subtract($reservation->remaining, $quantity);
            if (str_starts_with($remaining, '-')) {
                throw ValidationException::withMessages(['quantity' => 'The quantity exceeds this reservation’s remaining amount.']);
            }

            [$catalog, $storage] = $this->posting->lockMasters([$reservation->product_id], [$reservation->location_id]);
            $this->posting->requirePhysical($storage->get($reservation->location_id));
            $this->posting->checkPrecision($catalog->get($reservation->product_id), $quantity);
            $level = $this->posting->level($reservation->product_id, $reservation->location_id);
            DB::table('stock_reservations')->where('id', $id)->update(['remaining' => $remaining]);

            return [$this->posting->move($operation, $level, $dispatch ? '-'.$quantity : '0', '-'.$quantity)];
        });
    }
}
