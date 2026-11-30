<?php

namespace Database\Factories\Modules\Warehouse\Models;

use App\Modules\Warehouse\Models\StorageLocation;
use App\Modules\Warehouse\Models\Warehouse;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StorageLocation>
 */
class StorageLocationFactory extends Factory
{
    protected $model = StorageLocation::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return ['warehouse_id' => Warehouse::factory(), 'code' => strtoupper(fake()->unique()->bothify('BIN-####-??')), 'name' => fake()->words(2, true), 'is_transit' => false];
    }
}
