<?php

namespace App\Modules\Catalog\Http\Controllers;

use App\Concerns\ResolvesPerPage;
use App\Contracts\ProductStockCapacity;
use App\Http\TableQuery;
use App\Modules\Catalog\Actions\ManageCatalog;
use App\Modules\Catalog\Actions\ProductImages;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\UnitOfMeasure;
use App\Modules\Identity\Capability;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProductsController
{
    use ResolvesPerPage;

    public function __construct(private ProductStockCapacity $capacity) {}

    public function index(Request $request): Response
    {
        Gate::authorize(Capability::ViewProducts->value);
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'integer', 'min:1'],
            'status' => ['nullable', Rule::in(['active', 'archived'])],
            ...TableQuery::rules(['sku', 'name', 'archived_at']),
        ]);
        $table = new TableQuery($filters, 'sku');

        return Inertia::render('catalog/products', [
            'products' => Product::query()->with('category:id,name', 'unit:id,code')
                ->when($filters['search'] ?? null, fn ($query, $term) => $query->whereAny(['sku', 'name'], 'ilike', '%'.$term.'%'))
                ->when($filters['category'] ?? null, fn ($query, $category) => $query->where('category_id', $category))
                ->when(($filters['status'] ?? null) === 'active', fn ($query) => $query->whereNull('archived_at'))
                ->when(($filters['status'] ?? null) === 'archived', fn ($query) => $query->whereNotNull('archived_at'))
                ->orderBy($table->sort, $table->direction)->orderBy('id')
                ->paginate($this->perPage($request))->withQueryString()
                ->through(fn (Product $product): array => [...$product->toArray(), 'imageVersion' => $product->imageVersion()]),
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'filters' => $filters,
            'sorting' => $table->sorting(),
            'canCreate' => $request->user()->can(Capability::CreateProducts->value),
            'canUpdate' => $request->user()->can(Capability::UpdateProducts->value),
            'canArchive' => $request->user()->can(Capability::ArchiveProducts->value),
        ]);
    }

    public function create(Request $request): Response
    {
        Gate::authorize(Capability::ViewProducts->value);
        Gate::authorize(Capability::CreateProducts->value);

        return $this->form($request);
    }

    public function show(Request $request, Product $product): Response
    {
        Gate::authorize(Capability::ViewProducts->value);

        return $this->form($request, $product);
    }

    public function store(Request $request, ManageCatalog $catalog): RedirectResponse
    {
        Gate::authorize(Capability::CreateProducts->value);
        $product = $catalog->saveProduct($request->user(), null, $this->validatedProduct($request), $request->file('image'), $this->validatedLimits($request));

        return to_route('catalog.products.show', $product);
    }

    public function update(Request $request, Product $product, ManageCatalog $catalog): RedirectResponse
    {
        Gate::authorize(Capability::UpdateProducts->value);
        $catalog->saveProduct($request->user(), $product, $this->validatedProduct($request, $product), $request->file('image'), $this->validatedLimits($request));

        return back();
    }

    public function image(Product $product, ProductImages $images): StreamedResponse
    {
        Gate::authorize(Capability::ViewProducts->value);

        return $images->response($product);
    }

    public function archive(Request $request, Product $product, ManageCatalog $catalog): RedirectResponse
    {
        $catalog->archiveProduct($request->user(), $product);

        return back();
    }

    private function form(Request $request, ?Product $product = null): Response
    {
        $canSave = ! $product || ($product->isActive() && $request->user()->can(Capability::UpdateProducts->value));

        return Inertia::render('catalog/product', [
            'product' => $product ? [...$product->toArray(), 'imageVersion' => $product->imageVersion()] : null,
            'categories' => Category::query()
                ->where(fn ($query) => $query->whereNull('archived_at')->orWhere('id', $product?->category_id))
                ->orderBy('name')->get(['id', 'name', 'archived_at']),
            'units' => UnitOfMeasure::query()
                ->where(fn ($query) => $query->whereNull('archived_at')->orWhere('id', $product?->unit_of_measure_id))
                ->orderBy('code')->get(['id', 'code', 'name', 'precision', 'archived_at']),
            'canSave' => $canSave,
            'warehouseLimits' => $canSave && $request->user()->can(Capability::ViewWarehouses->value)
                ? $this->capacity->warehouses($product)
                : [],
            'canArchive' => $product?->isActive() && $request->user()->can(Capability::ArchiveProducts->value),
        ]);
    }

    /** @return array<array-key, string|null> */
    private function validatedLimits(Request $request): array
    {
        return $request->validate([
            'capacities' => ['sometimes', 'array'],
            'capacities.*' => ['nullable', 'string', 'max:22'],
        ])['capacities'] ?? [];
    }

    /** @return array<string, mixed> */
    private function validatedProduct(Request $request, ?Product $product = null): array
    {
        if (is_string($request->input('sku'))) {
            $request->merge(['sku' => strtoupper(trim($request->input('sku')))]);
        }

        $sku = Rule::unique('products', 'sku');
        if ($product) {
            $sku->ignore($product->id);
        }

        $request->validate(['image' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048', 'dimensions:max_width=4096,max_height=4096']]);

        return $request->validate([
            'sku' => ['required', 'string', 'max:64', 'regex:/^[A-Z0-9][A-Z0-9._-]*$/D', $sku],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')],
            'unit_of_measure_id' => ['required', 'integer', Rule::exists('units_of_measure', 'id')],
            'reference_cost' => ['nullable', 'string', 'regex:/^\d{1,16}(\.\d{1,4})?$/D'],
            'price' => ['nullable', 'string', 'regex:/^\d{1,16}(\.\d{1,4})?$/D'],
        ]);
    }
}
