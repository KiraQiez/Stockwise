<?php

namespace App\Modules\Inventory\Http\Controllers;

use App\Concerns\ResolvesPerPage;
use App\Modules\Identity\Capability;
use App\Modules\Inventory\Actions\ManageReservations;
use App\Modules\Inventory\Actions\ManageStock;
use App\Modules\Inventory\Actions\ManageStockCapacity;
use App\Modules\Inventory\Queries\InventoryOptions;
use App\Modules\Inventory\Queries\ReconcileInventory;
use App\Modules\Inventory\Queries\WarehouseBalances;
use App\Modules\Warehouse\Models\Warehouse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class InventoryController
{
    use ResolvesPerPage;

    public function index(Request $request, WarehouseBalances $stock): Response
    {
        Gate::authorize(Capability::ViewInventory->value);
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'warehouse' => ['nullable', 'integer', 'min:1'],
        ]);

        $warehouse = isset($filters['warehouse']) ? Warehouse::query()->findOrFail((int) $filters['warehouse']) : null;
        $search = $filters['search'] ?? null;
        $perPage = $this->perPage($request);

        return Inertia::render('inventory/index', [
            'warehouse' => $warehouse?->only(['id', 'code', 'name', 'archived_at']),
            'warehouses' => $warehouse ? null : $stock->overview($search, $perPage),
            'balances' => $warehouse ? $stock->products($warehouse, $search, $perPage) : null,
            'filters' => $filters,
            'canPost' => $request->user()->canAny([Capability::ReceiveStock->value, Capability::DispatchStock->value, Capability::AdjustStock->value]),
            'canReceive' => $request->user()->can(Capability::ReceiveStock->value),
            'canDispatch' => $request->user()->can(Capability::DispatchStock->value),
            'canAdjust' => $request->user()->can(Capability::AdjustStock->value),
            'canEditCapacity' => $request->user()->can(Capability::ManageStockThresholds->value),
            'canCount' => $request->user()->can(Capability::ReconcileStock->value),
        ]);
    }

    public function editCapacities(Request $request, Warehouse $warehouse, WarehouseBalances $stock): Response
    {
        Gate::authorize(Capability::ViewInventory->value);
        Gate::authorize(Capability::ManageStockThresholds->value);
        abort_unless($warehouse->isActive(), 404);
        $filters = $request->validate(['search' => ['nullable', 'string', 'max:100']]);

        return Inertia::render('inventory/capacities', [
            'warehouse' => $warehouse->only(['id', 'code', 'name']),
            'products' => $stock->products($warehouse, $filters['search'] ?? null, $this->perPage($request), editing: true),
            'filters' => $filters,
        ]);
    }

    public function updateCapacities(Request $request, Warehouse $warehouse, ManageStockCapacity $capacity): RedirectResponse
    {
        Gate::authorize(Capability::ViewInventory->value);
        Gate::authorize(Capability::ManageStockThresholds->value);
        $data = $request->validate([
            'capacities' => ['required', 'array', 'max:100'],
            'capacities.*' => ['nullable', 'string', 'max:22'],
        ]);
        $capacity->configureWarehouse($request->user(), $warehouse, $data['capacities']);

        return back();
    }

    public function posting(Request $request, InventoryOptions $options): Response
    {
        Gate::authorize(Capability::ViewInventory->value);
        $data = $request->validate([
            'level' => ['nullable', 'integer', 'min:1'],
            'kind' => ['nullable', Rule::in(['receive', 'dispatch', 'adjust', 'reserve'])],
        ]);
        $count = null;
        if (isset($data['level'])) {
            Gate::authorize(Capability::ReconcileStock->value);
            $count = DB::table('stock_levels as levels')->join('products', 'products.id', '=', 'levels.product_id')
                ->join('storage_locations as locations', 'locations.id', '=', 'levels.location_id')
                ->join('warehouses', 'warehouses.id', '=', 'locations.warehouse_id')
                ->join('units_of_measure as units', 'units.id', '=', 'products.unit_of_measure_id')
                ->leftJoin('stock_capacities as limits', fn ($join) => $join
                    ->on('limits.warehouse_id', '=', 'warehouses.id')->on('limits.product_id', '=', 'levels.product_id'))
                ->where('levels.id', $data['level'])->where('locations.is_transit', false)
                ->whereNull('products.archived_at')->whereNull('locations.archived_at')->whereNull('warehouses.archived_at')
                ->firstOrFail(['levels.*', 'products.sku', 'locations.code as location_code', 'warehouses.code as warehouse_code', 'warehouses.id as warehouse_id', 'units.code as unit_code', 'limits.maximum']);
        }

        $actions = collect([
            'receive' => Capability::ReceiveStock,
            'dispatch' => Capability::DispatchStock,
            'adjust' => Capability::AdjustStock,
            'reserve' => Capability::DispatchStock,
        ])->filter(fn (Capability $capability): bool => $request->user()->can($capability->value))->keys()->all();
        $kind = $data['kind'] ?? null;
        abort_if($count === null && ($actions === [] || ($kind !== null && ! in_array($kind, $actions, true))), 403);

        return Inertia::render('inventory/posting', [
            ...$options->posting(), 'actions' => $actions, 'kind' => $kind, 'count' => $count,
            'today' => now(config()->string('app.business_timezone'))->toDateString(),
        ]);
    }

    public function store(Request $request, ManageStock $stock, ManageReservations $reservations): RedirectResponse
    {
        $data = $request->validate([
            'kind' => ['required', Rule::in(['receive', 'dispatch', 'adjust', 'reserve', 'count'])],
            'operation_key' => ['required', 'uuid'],
            'product_id' => ['required', 'integer', 'min:1'],
            'location_id' => ['required', 'integer', 'min:1'],
            'quantity' => ['required', 'string', 'max:22'],
            'reason' => ['required', 'string', 'max:500'],
            'effective_date' => ['nullable', 'date_format:Y-m-d'],
            'maximum' => ['exclude_unless:kind,count', 'nullable', 'string', 'max:22'],
            'revision' => ['required_if:kind,count', 'integer', 'min:0'],
        ]);
        $actor = $request->user();
        $key = $data['operation_key'];
        $product = (int) $data['product_id'];
        $location = (int) $data['location_id'];
        $quantity = $data['quantity'];
        $reason = $data['reason'];
        $effectiveDate = $data['effective_date'] ?? null;

        match ($data['kind']) {
            'receive' => $stock->receive($actor, $key, $product, $location, $quantity, $reason, $effectiveDate),
            'dispatch' => $stock->dispatch($actor, $key, $product, $location, $quantity, $reason, $effectiveDate),
            'adjust' => $stock->adjust($actor, $key, $product, $location, $quantity, $reason, $effectiveDate),
            'reserve' => $reservations->reserve($actor, $key, $product, $location, $quantity, $reason, $effectiveDate),
            'count' => $stock->count($actor, $key, $product, $location, (int) $data['revision'], $quantity, $reason, $effectiveDate, $data['maximum'] ?? null),
            default => abort(422),
        };

        if ($data['kind'] === 'count') {
            return to_route('inventory.index', ['warehouse' => DB::table('storage_locations')->where('id', $location)->value('warehouse_id')]);
        }

        return to_route($data['kind'] === 'reserve' ? 'inventory.reservations' : 'inventory.index');
    }

    public function history(Request $request): Response
    {
        Gate::authorize(Capability::ViewInventory->value);
        $filters = $request->validate([
            'product' => ['nullable', 'integer', 'min:1'],
            'location' => ['nullable', 'integer', 'min:1'],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'through' => ['nullable', 'date_format:Y-m-d', ...($request->filled('from') ? ['after_or_equal:from'] : [])],
        ]);

        return Inertia::render('inventory/history', [
            'movements' => DB::table('stock_movements as movement')
                ->join('stock_operations as operation', 'operation.id', '=', 'movement.stock_operation_id')
                ->join('products', 'products.id', '=', 'movement.product_id')
                ->join('storage_locations as locations', 'locations.id', '=', 'movement.location_id')
                ->join('warehouses', 'warehouses.id', '=', 'locations.warehouse_id')
                ->join('users', 'users.id', '=', 'operation.actor_id')
                ->leftJoin('stock_movements as correction', 'correction.corrects_movement_id', '=', 'movement.id')
                ->when($filters['product'] ?? null, fn ($query, $id) => $query->where('movement.product_id', $id))
                ->when($filters['location'] ?? null, fn ($query, $id) => $query->where('movement.location_id', $id))
                ->when($filters['from'] ?? null, fn ($query, $date) => $query->where('operation.effective_date', '>=', $date))
                ->when($filters['through'] ?? null, fn ($query, $date) => $query->where('operation.effective_date', '<=', $date))
                ->select('movement.*', 'correction.id as correction_id', 'operation.kind', 'operation.origin_type', 'operation.origin_id', 'operation.reason', 'operation.posted_at', 'operation.effective_date', 'products.sku', 'locations.code as location_code', 'warehouses.code as warehouse_code', 'users.name as actor_name')
                ->selectRaw('(products.archived_at is null and locations.archived_at is null and warehouses.archived_at is null and not locations.is_transit) as correctable')
                ->orderByDesc('operation.effective_date')->orderByDesc('operation.posted_at')->orderByDesc('movement.id')
                ->paginate($this->perPage($request))->withQueryString(),
            'filters' => $filters,
            'canCorrect' => $request->user()->can([Capability::ReconcileStock->value, Capability::AdjustStock->value]),
        ]);
    }

    public function correct(Request $request, int $movement, ManageStock $stock): RedirectResponse
    {
        $data = $request->validate(['operation_key' => ['required', 'uuid'], 'reason' => ['required', 'string', 'max:500']]);
        $stock->correct($request->user(), $data['operation_key'], $movement, $data['reason']);

        return back();
    }

    public function reservations(Request $request): Response
    {
        Gate::authorize(Capability::ViewInventory->value);

        return Inertia::render('inventory/reservations', [
            'reservations' => DB::table('stock_reservations as reservations')
                ->join('products', 'products.id', '=', 'reservations.product_id')
                ->join('storage_locations as locations', 'locations.id', '=', 'reservations.location_id')
                ->join('warehouses', 'warehouses.id', '=', 'locations.warehouse_id')
                ->join('stock_operations as origin', 'origin.id', '=', 'reservations.stock_operation_id')
                ->orderByDesc('reservations.id')->paginate($this->perPage($request), [
                    'reservations.id', 'reservations.remaining', 'products.sku', 'locations.code as location_code', 'warehouses.code as warehouse_code', 'origin.reason',
                ])->withQueryString(),
            'canManage' => $request->user()->can(Capability::DispatchStock->value),
        ]);
    }

    public function resolveReservation(Request $request, int $reservation, ManageReservations $reservations): RedirectResponse
    {
        $data = $request->validate([
            'operation_key' => ['required', 'uuid'],
            'kind' => ['required', Rule::in(['release', 'dispatch'])],
            'quantity' => ['required', 'string', 'max:22'],
            'reason' => ['required', 'string', 'max:500'],
        ]);

        if ($data['kind'] === 'release') {
            $reservations->release($request->user(), $data['operation_key'], $reservation, $data['quantity'], $data['reason']);
        } else {
            $reservations->dispatch($request->user(), $data['operation_key'], $reservation, $data['quantity'], $data['reason']);
        }

        return back();
    }

    public function reconciliation(Request $request, ReconcileInventory $reconciliation, InventoryOptions $options): Response
    {
        Gate::authorize(Capability::ViewInventory->value);
        $canThreshold = $request->user()->can(Capability::ManageStockThresholds->value);

        $thresholds = DB::table('stock_thresholds as thresholds')->join('products', 'products.id', '=', 'thresholds.product_id')
            ->leftJoin('warehouses', 'warehouses.id', '=', 'thresholds.warehouse_id')
            ->select('thresholds.*', 'products.sku', 'warehouses.code as warehouse_code')
            ->selectRaw('coalesce((select sum(levels.on_hand - levels.reserved) from stock_levels levels
                    join storage_locations locations on locations.id = levels.location_id
                    join warehouses parent on parent.id = locations.warehouse_id
                    where levels.product_id = thresholds.product_id and not locations.is_transit
                    and locations.archived_at is null and parent.archived_at is null
                    and (thresholds.warehouse_id is null or thresholds.warehouse_id = parent.id)), 0) as available');

        return Inertia::render('inventory/reconciliation', [
            'discrepancies' => $reconciliation->discrepancies(),
            'thresholds' => DB::query()->fromSub($thresholds, 'balances')->selectRaw('balances.*, available < minimum as is_low')
                ->orderBy('sku')->orderBy('id')->paginate($this->perPage($request))->withQueryString(),
            'canThreshold' => $canThreshold,
            ...($canThreshold ? $options->thresholds() : ['products' => [], 'warehouses' => []]),
        ]);
    }

    public function threshold(Request $request, ManageStock $stock): RedirectResponse
    {
        if ($request->input('warehouse_id') === 'all') {
            $request->merge(['warehouse_id' => null]);
        }
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'min:1'],
            'warehouse_id' => ['nullable', 'integer', 'min:1'],
            'minimum' => ['required', 'string', 'max:22'],
        ]);
        $stock->threshold($request->user(), (int) $data['product_id'], isset($data['warehouse_id']) ? (int) $data['warehouse_id'] : null, $data['minimum']);

        return back();
    }
}
