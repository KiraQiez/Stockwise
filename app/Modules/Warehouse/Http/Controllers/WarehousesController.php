<?php

namespace App\Modules\Warehouse\Http\Controllers;

use App\Concerns\ResolvesPerPage;
use App\Http\TableQuery;
use App\Modules\Identity\Capability;
use App\Modules\Warehouse\Actions\ManageWarehouses;
use App\Modules\Warehouse\Models\Warehouse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class WarehousesController
{
    use ResolvesPerPage;

    public function index(Request $request): Response
    {
        Gate::authorize(Capability::ViewWarehouses->value);
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(['active', 'archived'])],
            ...TableQuery::rules(['code', 'name', 'archived_at']),
        ]);
        $table = new TableQuery($filters, 'code');

        return Inertia::render('warehouses/index', [
            'warehouses' => Warehouse::query()
                ->withCount(['locations' => fn ($query) => $query->where('is_transit', false)])
                ->when($filters['search'] ?? null, fn ($query, $term) => $query->whereAny(['code', 'name'], 'ilike', '%'.$term.'%'))
                ->when(($filters['status'] ?? null) === 'active', fn ($query) => $query->whereNull('archived_at'))
                ->when(($filters['status'] ?? null) === 'archived', fn ($query) => $query->whereNotNull('archived_at'))
                ->orderBy($table->sort, $table->direction)->orderBy('id')->paginate($this->perPage($request))->withQueryString(),
            'filters' => $filters,
            'sorting' => $table->sorting(),
            'canManage' => $request->user()->can(Capability::ManageWarehouses->value),
        ]);
    }

    public function create(): Response
    {
        Gate::authorize(Capability::ViewWarehouses->value);
        Gate::authorize(Capability::ManageWarehouses->value);

        return Inertia::render('warehouses/warehouse', ['warehouse' => null, 'locations' => null, 'canManage' => true]);
    }

    public function show(Request $request, Warehouse $warehouse): Response
    {
        Gate::authorize(Capability::ViewWarehouses->value);

        return Inertia::render('warehouses/warehouse', [
            'warehouse' => $warehouse,
            'locations' => $warehouse->locations()->orderByDesc('is_transit')->orderBy('code')
                ->paginate($this->perPage($request))->withQueryString(),
            'canManage' => $warehouse->isActive() && $request->user()->can(Capability::ManageWarehouses->value),
        ]);
    }

    public function store(Request $request, ManageWarehouses $warehouses): RedirectResponse
    {
        Gate::authorize(Capability::ManageWarehouses->value);
        $warehouse = $warehouses->saveWarehouse($request->user(), null, $this->validateDetails($request));

        return to_route('warehouses.show', $warehouse);
    }

    public function update(Request $request, Warehouse $warehouse, ManageWarehouses $warehouses): RedirectResponse
    {
        Gate::authorize(Capability::ManageWarehouses->value);
        $warehouses->saveWarehouse($request->user(), $warehouse, $this->validateDetails($request));

        return back();
    }

    public function archive(Request $request, Warehouse $warehouse, ManageWarehouses $warehouses): RedirectResponse
    {
        $warehouses->archiveWarehouse($request->user(), $warehouse);

        return back();
    }

    /** @return array{code: string, name: string} */
    private function validateDetails(Request $request): array
    {
        if (is_string($request->input('code'))) {
            $request->merge(['code' => strtoupper(trim($request->input('code')))]);
        }

        return $request->validate([
            'code' => ['required', 'string', 'max:64', 'regex:/^[A-Z0-9][A-Z0-9._-]*$/D'],
            'name' => ['required', 'string', 'max:255'],
        ]);
    }
}
