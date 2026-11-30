<?php

namespace Database\Factories\Modules\Catalog\Models;

use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\UnitOfMeasure;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    protected $model = Product::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return ['sku' => strtoupper(fake()->unique()->bothify('SKU-####-??')), 'name' => fake()->words(3, true), 'category_id' => Category::factory(), 'unit_of_measure_id' => UnitOfMeasure::factory()];
    }
}
