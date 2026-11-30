<?php

namespace App\Modules\Warehouse\Http\Controllers;

use App\Concerns\ResolvesPerPage;
use App\Http\TableQuery;
use App\Models\User;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\Capability;
use App\Modules\Warehouse\Actions\ManageWarehouses;
use App\Modules\Warehouse\Models\StorageLocation;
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
            'warehouses' => Warehouse::query()->with('manager:id,name')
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

        return Inertia::render('warehouses/warehouse', ['warehouse' => null, 'locations' => null, 'canManage' => true, 'managers' => $this->managerOptions()]);
    }

    public function show(Request $request, Warehouse $warehouse): Response
    {
        Gate::authorize(Capability::ViewWarehouses->value);

        $canManage = $warehouse->isActive() && $request->user()->can(Capability::ManageWarehouses->value);

        return Inertia::render('warehouses/warehouse', [
            'warehouse' => $warehouse->load('manager:id,name'),
            'locations' => $warehouse->locations()->orderByDesc('is_transit')->orderBy('code')
                ->paginate($this->perPage($request))->withQueryString(),
            'canManage' => $canManage,
            'managers' => $canManage ? $this->managerOptions() : [],
        ]);
    }

    public function store(Request $request, ManageWarehouses $warehouses): RedirectResponse
    {
        Gate::authorize(Capability::ManageWarehouses->value);
        $details = $this->validateDetails($request);
        $locations = $request->input('locations');
        if (is_array($locations)) {
            foreach ($locations as &$location) {
                if (is_array($location) && is_string($location['code'] ?? null)) {
                    $location['code'] = strtoupper(trim($location['code']));
                }
            }
            unset($location);
            $request->merge(['locations' => $locations]);
        }
        $initialLocations = $request->validate([
            'locations' => ['sometimes', 'array', 'list', 'max:25'],
            'locations.*' => ['required', 'array:code,name'],
            'locations.*.code' => ['required', 'string', 'max:64', 'regex:/^[A-Z0-9][A-Z0-9._-]*$/D', 'distinct', Rule::notIn([StorageLocation::TRANSIT_CODE])],
            'locations.*.name' => ['required', 'string', 'max:255'],
        ], [
            'locations.*.code.distinct' => 'Use a different code for each storage location.',
            'locations.*.code.not_in' => 'The transit code is reserved for the system location.',
        ]);
        $warehouse = $warehouses->saveWarehouse($request->user(), null, $details, $initialLocations['locations'] ?? []);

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

    /** @return list<array{id: int, name: string}> */
    private function managerOptions(): array
    {
        return array_values(User::query()
            ->where('status', AccountStatus::Active)
            ->whereHas('roles.permissions', fn ($query) => $query->where('name', Capability::ManageWarehouses->value))
            ->orderBy('name')->orderBy('id')->get(['id', 'name'])
            ->map(fn (User $user): array => ['id' => $user->id, 'name' => $user->name])->all());
    }

    /** @return array{code: string, name: string, manager_id?: int|null} */
    private function validateDetails(Request $request): array
    {
        if (is_string($request->input('code'))) {
            $request->merge(['code' => strtoupper(trim($request->input('code')))]);
        }

        if ($request->input('manager_id') === 'unassigned') {
            $request->merge(['manager_id' => null]);
        }

        $details = $request->validate([
            'manager_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'code' => ['required', 'string', 'max:64', 'regex:/^[A-Z0-9][A-Z0-9._-]*$/D'],
            'name' => ['required', 'string', 'max:255'],
        ]);

        if (isset($details['manager_id'])) {
            $details['manager_id'] = (int) $details['manager_id'];
        }

        return $details;
    }
}
