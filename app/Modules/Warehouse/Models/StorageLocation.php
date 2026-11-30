<?php

namespace App\Modules\Warehouse\Models;

use Database\Factories\Modules\Warehouse\Models\StorageLocationFactory;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StorageLocation extends Model
{
    /** @use HasFactory<StorageLocationFactory> */
    use HasFactory;

    public const string TRANSIT_CODE = 'TRANSIT';

    protected $fillable = ['code', 'name'];

    protected function casts(): array
    {
        return ['archived_at' => 'immutable_datetime', 'is_transit' => 'boolean'];
    }

    public function isActive(): bool
    {
        return $this->archived_at === null;
    }

    /** @return BelongsTo<Warehouse, $this> */
    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function acceptsPhysicalWork(): bool
    {
        return ! $this->is_transit && $this->isActive() && $this->warehouse->isActive();
    }

    /** @param Builder<StorageLocation> $query */
    #[Scope]
    protected function forPhysicalWork(Builder $query): void
    {
        $query->where('is_transit', false)->whereNull('archived_at')
            ->whereHas('warehouse', fn (Builder $warehouse) => $warehouse->whereNull('archived_at'));
    }
}
