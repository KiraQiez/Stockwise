<?php

namespace App\Modules\Inventory\Actions;

use App\Models\User;
use App\Modules\Identity\Capability;
use App\Modules\Warehouse\Models\StorageLocation;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use stdClass;

final class ManageTransfers
{
    public function __construct(private StockPosting $posting) {}

    /** @param list<array{product_id: int, quantity: string}> $lines */
    public function draft(User $actor, string $key, int $source, int $destination, array $lines, ?string $reason = null, ?string $effectiveDate = null): int
    {
        if ($source === $destination || $lines === []) {
            throw ValidationException::withMessages(['destination' => 'Choose different locations and add at least one product.']);
        }

        $items = [];
        foreach ($lines as $line) {
            if (isset($items[$line['product_id']])) {
                throw ValidationException::withMessages(['items' => 'List each product once per transfer.']);
            }

            $items[$line['product_id']] = $this->posting->quantity($line['quantity']);
        }
        ksort($items);

        $operation = $this->posting->run($actor, [Capability::TransferStock], $key, 'transfer_draft', 'transfer', null, $reason, compact('source', 'destination', 'items'), function (int $operation) use ($source, $destination, $items): array {
            [$catalog, $storage] = $this->posting->lockMasters(array_keys($items), [$source, $destination]);
            $this->posting->requirePhysical($storage->get($source));
            $this->posting->requirePhysical($storage->get($destination));
            $transfer = DB::table('stock_transfers')->insertGetId([
                'source_location_id' => $source, 'destination_location_id' => $destination,
                'created_at' => now(), 'updated_at' => now(),
            ]);

            foreach ($items as $product => $quantity) {
                $this->posting->checkPrecision($catalog->get($product), $quantity);
                DB::table('stock_transfer_items')->insert(['stock_transfer_id' => $transfer, 'product_id' => $product, 'quantity' => $quantity]);
            }

            DB::table('stock_operations')->where('id', $operation)->update(['origin_id' => $transfer]);

            return [];
        }, effectiveDate: $effectiveDate);

        return DB::table('stock_operations')->where('id', $operation)->value('origin_id');
    }

    public function dispatch(User $actor, string $key, int $id): int
    {
        return $this->posting->run($actor, [Capability::TransferStock], $key, 'transfer_dispatch', 'transfer', $id, null, [], function (int $operation) use ($id): array {
            $transfer = $this->lockedTransfer($id, 'draft');
            $items = DB::table('stock_transfer_items')->where('stock_transfer_id', $id)->orderBy('product_id')->get();
            $transit = $this->transitLocation($transfer);
            [$catalog, $storage] = $this->posting->lockMasters(array_values($items->map(fn (stdClass $item): int => (int) $item->product_id)->all()), [$transfer->source_location_id, $transfer->destination_location_id, $transit]);

            $this->posting->requirePhysical($storage->get($transfer->source_location_id));
            $this->posting->requirePhysical($storage->get($transfer->destination_location_id));
            $affected = [];
            foreach ($items as $item) {
                $this->posting->checkPrecision($catalog->get($item->product_id), $this->posting->quantity($item->quantity));
                $sourceLevel = $this->posting->level($item->product_id, $transfer->source_location_id);
                $transitLevel = $this->posting->level($item->product_id, $transit);
                $affected[] = $this->posting->move($operation, $sourceLevel, '-'.$item->quantity);
                $affected[] = $this->posting->move($operation, $transitLevel, $item->quantity);
            }

            $this->status($id, 'in_transit');

            return $affected;
        });
    }

    public function cancel(User $actor, string $key, int $id, string $reason): int
    {
        return $this->posting->run($actor, [Capability::TransferStock], $key, 'transfer_cancel', 'transfer', $id, $reason, [], function () use ($id): array {
            $this->lockedTransfer($id, 'draft');
            $this->status($id, 'cancelled');

            return [];
        });
    }

    public function receive(User $actor, string $key, int $id, int $product, string $quantity): int
    {
        return $this->resolve($actor, $key, $id, $product, $quantity, 'received', [Capability::ReceiveTransfers], null);
    }

    public function returnToSource(User $actor, string $key, int $id, int $product, string $quantity, string $reason): int
    {
        return $this->resolve($actor, $key, $id, $product, $quantity, 'returned', [Capability::TransferStock], $reason);
    }

    public function writeOff(User $actor, string $key, int $id, int $product, string $quantity, string $reason): int
    {
        return $this->resolve($actor, $key, $id, $product, $quantity, 'lost', [Capability::TransferStock, Capability::AdjustStock], $reason);
    }

    /** @param list<Capability> $capabilities */
    private function resolve(User $actor, string $key, int $id, int $product, string $quantity, string $outcome, array $capabilities, ?string $reason): int
    {
        $quantity = $this->posting->quantity($quantity);

        return $this->posting->run($actor, $capabilities, $key, 'transfer_'.$outcome, 'transfer', $id, $reason, compact('product', 'quantity'), function (int $operation) use ($id, $product, $quantity, $outcome): array {
            $transfer = $this->lockedTransfer($id, 'in_transit');
            $item = DB::table('stock_transfer_items')->where(['stock_transfer_id' => $id, 'product_id' => $product])
                ->selectRaw('id, quantity - received - returned - lost as remaining')->lockForUpdate()->first();
            if (! $item || str_starts_with($this->posting->subtract($item->remaining, $quantity), '-')) {
                throw ValidationException::withMessages(['quantity' => 'The quantity exceeds the outstanding amount for this transfer line.']);
            }

            $transit = $this->transitLocation($transfer);
            $target = match ($outcome) {
                'received' => $transfer->destination_location_id,
                'returned' => $transfer->source_location_id,
                default => null,
            };
            [$catalog, $storage] = $this->posting->lockMasters([$product], $target === null ? [$transit] : [$transit, $target]);
            $this->posting->checkPrecision($catalog->get($product), $quantity);
            $affected = [$this->posting->move($operation, $this->posting->level($product, $transit), '-'.$quantity)];
            if ($target !== null) {
                $this->posting->requirePhysical($storage->get($target));
                $affected[] = $this->posting->move($operation, $this->posting->level($product, $target), $quantity);
            }

            DB::update("update stock_transfer_items set {$outcome} = {$outcome} + ?::numeric where id = ?", [$quantity, $item->id]);

            if (! DB::table('stock_transfer_items')->where('stock_transfer_id', $id)->whereRaw('received + returned + lost < quantity')->exists()) {
                $this->status($id, 'closed');
            }

            return $affected;
        });
    }

    private function lockedTransfer(int $id, string $status): stdClass
    {
        $transfer = DB::table('stock_transfers')->where('id', $id)->lockForUpdate()->firstOrFail();
        if ($transfer->status !== $status) {
            throw ValidationException::withMessages(['transfer' => 'This action is unavailable in the transfer’s current status.']);
        }

        return $transfer;
    }

    private function transitLocation(stdClass $transfer): int
    {
        $warehouseId = StorageLocation::query()->whereKey($transfer->source_location_id)->firstOrFail()->warehouse_id;
        $location = StorageLocation::query()->where('warehouse_id', $warehouseId)->where('is_transit', true)->first();
        if (! $location) {
            throw ValidationException::withMessages(['location_id' => 'The source warehouse has no system transit location.']);
        }

        return $location->id;
    }

    private function status(int $id, string $status): void
    {
        DB::table('stock_transfers')->where('id', $id)->update(['status' => $status, 'updated_at' => now()]);
    }
}
