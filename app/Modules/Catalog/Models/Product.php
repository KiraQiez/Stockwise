<?php

namespace App\Modules\Catalog\Models;

use Database\Factories\Modules\Catalog\Models\ProductFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory;

    protected $fillable = ['sku', 'name', 'description', 'category_id', 'unit_of_measure_id', 'reference_cost', 'price'];

    protected $hidden = ['image_disk', 'image_path'];

    protected function casts(): array
    {
        return ['archived_at' => 'immutable_datetime', 'reference_cost' => 'decimal:4', 'price' => 'decimal:4'];
    }

    public function imageVersion(): ?string
    {
        return $this->image_path === null ? null : hash('sha256', $this->image_path);
    }

    public function isActive(): bool
    {
        return $this->archived_at === null;
    }

    /** @return BelongsTo<Category, $this> */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /** @return BelongsTo<UnitOfMeasure, $this> */
    public function unit(): BelongsTo
    {
        return $this->belongsTo(UnitOfMeasure::class, 'unit_of_measure_id');
    }
}
