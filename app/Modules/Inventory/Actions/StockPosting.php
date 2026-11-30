<?php

namespace App\Modules\Inventory\Actions;

use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Catalog\Models\Product;
use App\Modules\Identity\Capability;
use App\Modules\Inventory\Events\StockChanged;
use App\Modules\Warehouse\Models\StorageLocation;
use App\Modules\Warehouse\Models\Warehouse;
use Closure;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use stdClass;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

final class StockPosting
{
    public function __construct(private RecordAudit $audit) {}

    /**
     * @param  list<Capability>  $capabilities
     * @param  array<string, mixed>  $payload
     * @param  Closure(int): list<int>  $post
     */
    public function run(User $actor, array $capabilities, string $key, string $kind, string $origin, ?int $originId, ?string $reason, array $payload, Closure $post, ?string $effectiveDate = null): int
    {
        return DB::transaction(function () use ($actor, $capabilities, $key, $kind, $origin, $originId, $reason, $payload, $post, $effectiveDate): int {
            $current = User::query()->findOrFail($actor->id);
            foreach ($capabilities as $capability) {
                Gate::forUser($current)->authorize($capability->value);
            }

            $today = now(config()->string('app.business_timezone'))->toDateString();
            if ($effectiveDate !== null) {
                Validator::validate(
                    ['effective_date' => $effectiveDate],
                    ['effective_date' => ['date_format:Y-m-d', 'before_or_equal:'.$today]],
                );
            }

            $identity = [$current->id, $kind, $origin, $originId, $reason, $payload];
            if ($effectiveDate !== null) {
                $identity[] = $effectiveDate;
            }

            $fingerprint = hash('sha256', json_encode($identity, JSON_THROW_ON_ERROR));
            $inserted = DB::table('stock_operations')->insertOrIgnore([
                'operation_key' => $key,
                'kind' => $kind,
                'fingerprint' => $fingerprint,
                'actor_id' => $current->id,
                'origin_type' => $origin,
                'origin_id' => $originId,
                'reason' => $reason,
                'effective_date' => $effectiveDate ?? $today,
            ]);
            $operation = DB::table('stock_operations')->where('operation_key', $key)->lockForUpdate()->firstOrFail();

            if (! hash_equals($operation->fingerprint, $fingerprint)) {
                throw new ConflictHttpException('This operation key was already used with different details.');
            }

            if (! $inserted) {
                return $operation->id;
            }

            $affected = array_values(array_unique($post($operation->id)));
            $this->audit->handle(AuditEvent::StockPosted, $operation->id, $current->id, operationId: $key);
            if ($affected !== []) {
                event(new StockChanged($operation->id, $affected));
            }

            return $operation->id;
        }, attempts: 3);
    }

    /**
     * @param  list<int>  $products
     * @param  list<int>  $locations
     * @return array{Collection<int, Product>, Collection<int, StorageLocation>}
     */
    public function lockMasters(array $products, array $locations): array
    {
        $catalog = Product::query()->with('unit')->whereKey(array_unique($products))->orderBy('id')->lockForUpdate()->get()->keyBy('id');
        if ($catalog->count() !== count(array_unique($products)) || $catalog->contains(fn (Product $product): bool => ! $product->isActive())) {
            throw ValidationException::withMessages(['product_id' => 'Select an active product.']);
        }

        $warehouses = StorageLocation::query()->whereKey(array_unique($locations))->pluck('warehouse_id')->unique();
        $parents = Warehouse::query()->whereKey($warehouses->all())->orderBy('id')->lockForUpdate()->get()->keyBy('id');
        $storage = StorageLocation::query()->whereKey(array_unique($locations))->orderBy('id')->lockForUpdate()->get()->keyBy('id');

        if ($storage->count() !== count(array_unique($locations))) {
            throw ValidationException::withMessages(['location_id' => 'Select an existing location.']);
        }

        foreach ($storage as $location) {
            $parent = $parents->get($location->warehouse_id);
            if (! $location->isActive() || ! $parent?->isActive()) {
                throw ValidationException::withMessages(['location_id' => 'The warehouse and location must be active.']);
            }
        }

        return [$catalog, $storage];
    }

    public function requirePhysical(StorageLocation $location): void
    {
        if ($location->is_transit) {
            throw ValidationException::withMessages(['location_id' => 'Select a physical storage location.']);
        }
    }

    public function quantity(string $input, bool $allowZero = false, bool $allowNegative = false): string
    {
        if (! preg_match('/^([+-]?)([0-9]{1,14})(?:\.([0-9]{1,6}))?$/D', $input, $parts)
            || (! $allowNegative && $parts[1] !== '')) {
            throw ValidationException::withMessages(['quantity' => 'Enter a valid quantity with up to six decimal places.']);
        }

        $whole = ltrim($parts[2], '0') ?: '0';
        $fraction = rtrim($parts[3] ?? '', '0');
        if ($whole === '0' && $fraction === '') {
            if ($allowZero) {
                return '0';
            }

            throw ValidationException::withMessages(['quantity' => 'Enter a nonzero quantity.']);
        }

        return ($parts[1] === '-' ? '-' : '').$whole.($fraction === '' ? '' : '.'.$fraction);
    }

    public function checkPrecision(Product $product, string $quantity): void
    {
        if (strlen(explode('.', $quantity, 2)[1] ?? '') > $product->unit->precision) {
            throw ValidationException::withMessages(['quantity' => 'The quantity exceeds the product’s base unit precision.']);
        }
    }

    public function level(int $productId, int $locationId): stdClass
    {
        DB::table('stock_levels')->insertOrIgnore(['product_id' => $productId, 'location_id' => $locationId]);

        return DB::table('stock_levels')->where(['product_id' => $productId, 'location_id' => $locationId])->lockForUpdate()->firstOrFail();
    }

    public function move(int $operationId, stdClass $level, string $onHand, string $reserved = '0', ?int $corrects = null): int
    {
        if ($onHand === '0' && $reserved === '0') {
            return $level->id;
        }

        $after = DB::selectOne(
            'select (?::numeric + ?::numeric)::text as on_hand, (?::numeric + ?::numeric)::text as reserved',
            [$level->on_hand, $onHand, $level->reserved, $reserved],
        );
        $valid = DB::selectOne(
            'select (?::numeric >= ?::numeric and ?::numeric >= 0 and ?::numeric < 100000000000000) as ok',
            [$after->on_hand, $after->reserved, $after->reserved, $after->on_hand],
        )->ok;
        if (! $valid) {
            throw ValidationException::withMessages(['quantity' => 'The posting exceeds available stock or the supported balance range.']);
        }

        DB::table('stock_levels')->where('id', $level->id)->update([
            'on_hand' => $after->on_hand,
            'reserved' => $after->reserved,
            'revision' => $level->revision + 1,
        ]);
        DB::table('stock_movements')->insert([
            'stock_operation_id' => $operationId,
            'product_id' => $level->product_id,
            'location_id' => $level->location_id,
            'on_hand_delta' => $onHand,
            'reserved_delta' => $reserved,
            'corrects_movement_id' => $corrects,
        ]);

        return $level->id;
    }

    public function subtract(string $left, string $right): string
    {
        $result = DB::selectOne('select (?::numeric - ?::numeric)::text as amount', [$left, $right])->amount;

        return $this->quantity($result, allowZero: true, allowNegative: true);
    }
}
