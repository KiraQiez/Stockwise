<?php

use App\Contracts\MasterDataUsage;
use App\Models\User;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\UnitOfMeasure;
use Database\Seeders\IdentityPermissionsSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed(IdentityPermissionsSeeder::class);
});

test('catalog users can search products and authorized staff can maintain reference data and products', function () {
    $administrator = User::factory()->create()->assignRole('Administrator');
    $reader = User::factory()->create()->assignRole('Warehouse Staff');
    $this->actingAs($administrator)->post(route('catalog.categories.store'), ['name' => 'Packaging'])->assertSessionHasNoErrors();
    $this->post(route('catalog.units.store'), ['code' => ' ea ', 'name' => 'Each', 'precision' => 0])->assertSessionHasNoErrors();
    $category = Category::query()->where('name', 'Packaging')->firstOrFail();
    $unit = UnitOfMeasure::query()->where('code', 'EA')->firstOrFail();
    $input = ['sku' => ' box-1 ', 'name' => 'Shipping box', 'category_id' => $category->id, 'unit_of_measure_id' => $unit->id, 'price' => '12.1234'];

    $this->post(route('catalog.products.store'), $input)->assertSessionHasNoErrors();
    $product = Product::query()->where('sku', 'BOX-1')->firstOrFail();
    expect($product->price)->toBe('12.1234');
    $this->assertDatabaseHas('audit_records', ['action' => 'product.created', 'subject_id' => $product->id, 'actor_id' => $administrator->id]);
    $this->patch(route('catalog.products.update', $product), [...$input, 'name' => 'Large shipping box'])->assertSessionHasNoErrors();
    $this->patch(route('catalog.categories.update', $category), ['name' => 'Cartons'])->assertSessionHasNoErrors();
    $this->patch(route('catalog.units.update', $unit), ['code' => 'EA', 'name' => 'Each item', 'precision' => 1])->assertSessionHasErrors('precision');

    $this->actingAs($reader)->get(route('catalog.products.index', ['search' => 'box-1', 'category' => $category->id, 'status' => 'active']))
        ->assertInertia(fn (Assert $page) => $page->component('catalog/products')->has('products.data', 1)
            ->where('products.data.0.name', 'Large shipping box')->where('canCreate', false));
    $this->post(route('catalog.products.store'), $input)->assertForbidden();
    $this->patch(route('catalog.products.update', $product), $input)->assertForbidden();
    $this->patch(route('catalog.products.archive', $product))->assertForbidden();
});

test('catalog reserves archived SKUs and validates monetary precision', function () {
    $product = Product::factory()->create();
    $input = ['sku' => ' '.strtolower($product->sku).' ', 'name' => 'Duplicate', 'category_id' => $product->category_id, 'unit_of_measure_id' => $product->unit_of_measure_id];

    $this->actingAs(User::factory()->create()->assignRole('Administrator'))
        ->patch(route('catalog.products.archive', $product))->assertSessionHasNoErrors();
    $this->post(route('catalog.products.store'), $input)->assertSessionHasErrors('sku');
    $this->post(route('catalog.products.store'), [...$input, 'sku' => 'FRESH', 'reference_cost' => '10.00001'])->assertSessionHasErrors('reference_cost');
    $this->get(route('catalog.products.show', $product))->assertInertia(fn (Assert $page) => $page
        ->where('product.id', $product->id)->where('canSave', false)->where('canArchive', false));
    $this->assertDatabaseHas('audit_records', ['action' => 'product.archived', 'subject_id' => $product->id]);
});

test('catalog rejects identity changes and archival when operational dependencies block them', function () {
    $product = Product::factory()->create();
    $replacementUnit = UnitOfMeasure::factory()->create();
    $this->mock(MasterDataUsage::class, function ($usage) use ($product): void {
        $usage->shouldReceive('productHasHistory')->with($product->id)->once()->andReturnTrue();
        $usage->shouldReceive('blocksProductArchive')->with($product->id)->once()->andReturnTrue();
    });

    $this->actingAs(User::factory()->create()->assignRole('Administrator'))
        ->patch(route('catalog.products.update', $product), [
            'sku' => $product->sku, 'name' => $product->name, 'category_id' => $product->category_id, 'unit_of_measure_id' => $replacementUnit->id,
        ])->assertSessionHasErrors('sku');
    $this->patch(route('catalog.products.archive', $product))->assertSessionHasErrors('product');
    expect($product->fresh()->unit_of_measure_id)->toBe($product->unit_of_measure_id)
        ->and($product->fresh()->isActive())->toBeTrue();
    $this->assertDatabaseMissing('audit_records', ['action' => 'product.archived', 'subject_id' => $product->id]);
});
