<?php

namespace App\Modules\Catalog\Http\Controllers;

use App\Modules\Catalog\Actions\ManageCatalog;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\UnitOfMeasure;
use App\Modules\Identity\Capability;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class CatalogReferencesController
{
    public function index(Request $request): Response
    {
        Gate::authorize(Capability::ViewProducts->value);

        return Inertia::render('catalog/references', [
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'units' => UnitOfMeasure::query()->orderBy('code')->get(['id', 'code', 'name', 'precision']),
            'canCreate' => $request->user()->can(Capability::CreateProducts->value),
            'canUpdate' => $request->user()->can(Capability::UpdateProducts->value),
        ]);
    }

    public function storeCategory(Request $request, ManageCatalog $catalog): RedirectResponse
    {
        Gate::authorize(Capability::CreateProducts->value);
        $catalog->saveCategory($request->user(), null, $request->validate(['name' => ['required', 'string', 'max:255']])['name']);

        return back();
    }

    public function updateCategory(Request $request, Category $category, ManageCatalog $catalog): RedirectResponse
    {
        Gate::authorize(Capability::UpdateProducts->value);
        $catalog->saveCategory($request->user(), $category, $request->validate(['name' => ['required', 'string', 'max:255']])['name']);

        return back();
    }

    public function storeUnit(Request $request, ManageCatalog $catalog): RedirectResponse
    {
        Gate::authorize(Capability::CreateProducts->value);
        $catalog->saveUnit($request->user(), null, $this->validateUnit($request));

        return back();
    }

    public function updateUnit(Request $request, UnitOfMeasure $unit, ManageCatalog $catalog): RedirectResponse
    {
        Gate::authorize(Capability::UpdateProducts->value);
        $catalog->saveUnit($request->user(), $unit, $this->validateUnit($request));

        return back();
    }

    /** @return array<string, mixed> */
    private function validateUnit(Request $request): array
    {
        if (is_string($request->input('code'))) {
            $request->merge(['code' => strtoupper(trim($request->input('code')))]);
        }

        return $request->validate([
            'code' => ['required', 'string', 'max:24', 'regex:/^[A-Z0-9][A-Z0-9._-]*$/D'],
            'name' => ['required', 'string', 'max:255'],
            'precision' => ['required', 'integer', 'between:0,6'],
        ]);
    }
}
