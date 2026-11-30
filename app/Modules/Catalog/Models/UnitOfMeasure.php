<?php

namespace App\Modules\Catalog\Models;

use Database\Factories\Modules\Catalog\Models\UnitOfMeasureFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UnitOfMeasure extends Model
{
    /** @use HasFactory<UnitOfMeasureFactory> */
    use HasFactory;

    protected $table = 'units_of_measure';

    protected $fillable = ['code', 'name', 'precision'];

    protected function casts(): array
    {
        return ['archived_at' => 'immutable_datetime'];
    }
}
