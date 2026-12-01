<?php

use App\Contracts\MasterDataUsage;
use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\UnitOfMeasure;
use App\Modules\Warehouse\Models\Warehouse;
use Database\Seeders\IdentityPermissionsSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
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

    $this->get(route('catalog.products.index'))->assertInertia(fn (Assert $page) => $page
        ->where('canUpdate', true)->where('canArchive', true)->where('products.data.0.imageVersion', null));
    $this->actingAs($reader)->get(route('catalog.products.index', ['search' => 'box-1', 'category' => $category->id, 'status' => 'active']))
        ->assertInertia(fn (Assert $page) => $page->component('catalog/products')->has('products.data', 1)
            ->where('products.data.0.name', 'Large shipping box')->where('canCreate', false)
            ->where('canUpdate', false)->where('canArchive', false));
    $this->post(route('catalog.products.store'), $input)->assertForbidden();
    $this->patch(route('catalog.products.update', $product), $input)->assertForbidden();
    $this->patch(route('catalog.products.archive', $product))->assertForbidden();
});

test('catalog reference filters search names and unit codes and preserve the selected section', function () {
    $archived = now();
    $category = Category::factory()->create(['name' => 'Shipping labels', 'archived_at' => $archived]);
    Category::factory()->create(['name' => 'Label supplies']);
    $unit = UnitOfMeasure::factory()->create(['code' => 'LBL-RL', 'name' => 'Roll', 'archived_at' => $archived]);
    UnitOfMeasure::factory()->create(['code' => 'LBL-PK', 'name' => 'Pack']);

    $this->actingAs(User::factory()->create()->assignRole('Warehouse Staff'))
        ->get(route('catalog.references.index', ['search' => 'label', 'status' => 'archived']))
        ->assertInertia(fn (Assert $page) => $page->has('categories', 1)->where('categories.0.id', $category->id));
    $this->get(route('catalog.references.index', ['section' => 'units', 'search' => 'lbl', 'status' => 'archived']))
        ->assertInertia(fn (Assert $page) => $page->where('filters.section', 'units')
            ->has('units', 1)->where('units.0.id', $unit->id));
});

test('catalog archives references while keeping existing product assignments', function () {
    $archived = Product::factory()->create();
    $active = Product::factory()->create();
    $category = $archived->category;
    $unit = $archived->unit;
    $admin = User::factory()->create()->assignRole('Administrator');
    $reader = User::factory()->create()->assignRole('Warehouse Staff');

    $this->actingAs($reader)->patch(route('catalog.categories.archive', $category))->assertForbidden();
    $this->patch(route('catalog.units.archive', $unit))->assertForbidden();

    $this->actingAs($admin)->patch(route('catalog.categories.archive', $category))->assertSessionHasNoErrors();
    $this->patch(route('catalog.units.archive', $unit))->assertSessionHasNoErrors();
    $this->patch(route('catalog.units.archive', $unit))->assertSessionHasNoErrors();
    expect($category->refresh()->archived_at)->not->toBeNull()
        ->and($unit->refresh()->archived_at)->not->toBeNull();
    $this->assertDatabaseHas('audit_records', ['action' => 'category.archived', 'subject_id' => $category->id, 'actor_id' => $admin->id]);
    expect(DB::table('audit_records')->where(['action' => 'unit_of_measure.archived', 'subject_id' => $unit->id])->count())->toBe(1);

    $this->patch(route('catalog.categories.update', $category), ['name' => 'Renamed category'])->assertSessionHasErrors('name');
    $this->patch(route('catalog.units.update', $unit), ['code' => $unit->code, 'name' => 'Renamed unit', 'precision' => $unit->precision])
        ->assertSessionHasErrors('code');

    $references = ['category_id' => $category->id, 'unit_of_measure_id' => $unit->id];
    $this->post(route('catalog.products.store'), ['sku' => 'ARCHIVED-REF', 'name' => 'New product', ...$references])
        ->assertSessionHasErrors(['category_id', 'unit_of_measure_id']);
    $this->patch(route('catalog.products.update', $active), ['sku' => $active->sku, 'name' => $active->name, ...$references])
        ->assertSessionHasErrors(['category_id', 'unit_of_measure_id']);
    $this->patch(route('catalog.products.update', $archived), ['sku' => $archived->sku, 'name' => 'Still editable', ...$references])
        ->assertSessionHasNoErrors();

    $this->get(route('catalog.products.create'))->assertInertia(fn (Assert $page) => $page->has('categories', 1)
        ->where('categories.0.id', $active->category_id)->has('units', 1)->where('units.0.id', $active->unit_of_measure_id));
    $this->get(route('catalog.products.show', $archived))->assertInertia(fn (Assert $page) => $page
        ->where('product.category_id', $category->id)->where('product.unit_of_measure_id', $unit->id)
        ->has('categories', 2)->has('units', 2));
});

test('catalog restores archived references only for authorized users and audits once', function () {
    $category = Category::factory()->create(['archived_at' => now()]);
    $unit = UnitOfMeasure::factory()->create(['archived_at' => now()]);
    $reader = User::factory()->create()->assignRole('Warehouse Staff');
    $admin = User::factory()->create()->assignRole('Administrator');

    $this->actingAs($reader)->patch(route('catalog.categories.unarchive', $category))->assertForbidden();
    $this->patch(route('catalog.units.unarchive', $unit))->assertForbidden();

    $this->actingAs($admin)->patch(route('catalog.categories.unarchive', $category))->assertSessionHasNoErrors();
    $this->patch(route('catalog.units.unarchive', $unit))->assertSessionHasNoErrors();
    $this->patch(route('catalog.units.unarchive', $unit))->assertSessionHasNoErrors();

    expect($category->refresh()->archived_at)->toBeNull()
        ->and($unit->refresh()->archived_at)->toBeNull();
    $this->assertDatabaseHas('audit_records', ['action' => 'category.unarchived', 'subject_id' => $category->id, 'actor_id' => $admin->id]);
    expect(DB::table('audit_records')->where(['action' => 'unit_of_measure.unarchived', 'subject_id' => $unit->id])->count())->toBe(1);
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

test('product registration and editing save optional warehouse maximums using the base unit precision', function () {
    $admin = User::factory()->create()->assignRole('Administrator');
    $warehouse = Warehouse::factory()->create();
    $category = Category::factory()->create();
    $unit = UnitOfMeasure::factory()->create(['precision' => 0]);
    $input = ['sku' => 'CAPACITY-SKU', 'name' => 'Stock with a maximum', 'category_id' => $category->id, 'unit_of_measure_id' => $unit->id];
    $this->actingAs($admin)->post(route('catalog.products.store'), [...$input, 'capacities' => [$warehouse->id => '2.5']])
        ->assertSessionHasErrors('capacities.'.$warehouse->id);
    $this->assertDatabaseMissing('products', ['sku' => 'CAPACITY-SKU']);

    $this->post(route('catalog.products.store'), [...$input, 'capacities' => [$warehouse->id => '25']])->assertSessionHasNoErrors();
    $product = Product::query()->where('sku', 'CAPACITY-SKU')->sole();
    $keys = ['product_id' => $product->id, 'warehouse_id' => $warehouse->id];
    $this->get(route('catalog.products.show', $product))->assertInertia(fn (Assert $page) => $page
        ->missing('warehouseLimits'));
    $this->patch(route('catalog.products.update', $product), $input)->assertSessionHasNoErrors();
    $this->assertDatabaseHas('stock_capacities', $keys + ['maximum' => '25']);
    $this->patch(route('catalog.products.update', $product), [...$input, 'capacities' => [$warehouse->id => null]])
        ->assertSessionHasNoErrors();
    $this->assertDatabaseMissing('stock_capacities', $keys);
});

test('catalog products can store and replace a private image on the configured disk', function () {
    config(['filesystems.product_images' => 's3']);
    Storage::fake('s3');
    $administrator = User::factory()->create()->assignRole('Administrator');
    $category = Category::factory()->create();
    $unit = UnitOfMeasure::factory()->create();
    $productInput = ['sku' => 'IMAGE-1', 'name' => 'Carton', 'category_id' => $category->id, 'unit_of_measure_id' => $unit->id];
    $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aDPsAAAAASUVORK5CYII=', true);

    $this->actingAs($administrator)->post(route('catalog.products.store'), [
        ...$productInput, 'image' => UploadedFile::fake()->createWithContent('carton.png', $png),
    ])->assertSessionHasNoErrors();

    $product = Product::query()->where('sku', 'IMAGE-1')->firstOrFail();
    $originalPath = $product->image_path;
    expect($product->image_disk)->toBe('s3');
    Storage::disk('s3')->assertExists($originalPath);
    $this->get(route('catalog.products.show', $product))->assertInertia(fn (Assert $page) => $page
        ->where('product.imageVersion', $product->imageVersion())->missing('product.image_path')->missing('product.image_disk'));
    $this->get(route('catalog.products.index'))->assertInertia(fn (Assert $page) => $page
        ->where('products.data.0.imageVersion', $product->imageVersion())
        ->missing('products.data.0.image_path')->missing('products.data.0.image_disk'));
    $this->get(route('catalog.products.image', $product))->assertOk()->assertHeader('Content-Type', 'image/png');

    $this->post(route('catalog.products.update', $product), [
        ...$productInput, '_method' => 'PATCH',
        'image' => UploadedFile::fake()->createWithContent('replacement.png', $png),
    ])->assertSessionHasNoErrors();
    $replacement = $product->fresh()->image_path;
    expect($replacement)->not->toBe($originalPath);
    Storage::disk('s3')->assertExists($replacement);
    Storage::disk('s3')->assertMissing($originalPath);
    $this->assertDatabaseHas('audit_records', ['action' => 'product.updated', 'subject_id' => $product->id]);

    $this->actingAs(User::factory()->create()->assignRole('Analyst'))
        ->get(route('catalog.products.image', $product))->assertForbidden();
});

test('invalid product images are rejected and failed saves clean up uploaded objects', function () {
    Storage::fake('local');
    $product = Product::factory()->create();
    $input = ['sku' => $product->sku, 'name' => $product->name, 'category_id' => $product->category_id, 'unit_of_measure_id' => $product->unit_of_measure_id];
    $this->actingAs(User::factory()->create()->assignRole('Administrator'));

    $this->post(route('catalog.products.store'), [
        ...$input, 'sku' => 'BAD-IMAGE',
        'image' => UploadedFile::fake()->createWithContent('bad.png', 'not an image'),
    ])->assertSessionHasErrors('image');

    $this->mock(RecordAudit::class, function ($audit): void {
        $audit->shouldReceive('handle')->once()->andThrow(new RuntimeException('Audit unavailable.'));
    });
    $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aDPsAAAAASUVORK5CYII=', true);
    $this->post(route('catalog.products.update', $product), [
        ...$input, '_method' => 'PATCH', 'image' => UploadedFile::fake()->createWithContent('carton.png', $png),
    ])->assertServerError();

    expect($product->fresh()->image_path)->toBeNull()
        ->and(Storage::disk('local')->allFiles('products'))->toBeEmpty();
});
