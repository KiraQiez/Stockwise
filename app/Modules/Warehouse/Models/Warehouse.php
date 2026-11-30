<?php

namespace App\Modules\Warehouse\Models;

use App\Models\User;
use Database\Factories\Modules\Warehouse\Models\WarehouseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Warehouse extends Model
{
    /** @use HasFactory<WarehouseFactory> */
    use HasFactory;

    protected $fillable = ['code', 'name', 'manager_id'];

    protected function casts(): array
    {
        return ['archived_at' => 'immutable_datetime'];
    }

    public function isActive(): bool
    {
        return $this->archived_at === null;
    }

    /** @return BelongsTo<User, $this> */
    public function manager(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    /** @return HasMany<StorageLocation, $this> */
    public function locations(): HasMany
    {
        return $this->hasMany(StorageLocation::class);
    }
}
