<?php

namespace App\Modules\Catalog\Models;

use Database\Factories\Modules\Catalog\Models\CategoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Category extends Model
{
    /** @use HasFactory<CategoryFactory> */
    use HasFactory;

    protected $fillable = ['name'];

    protected function casts(): array
    {
        return ['archived_at' => 'immutable_datetime'];
    }
}
