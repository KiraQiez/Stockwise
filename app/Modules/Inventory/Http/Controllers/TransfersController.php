<?php

namespace App\Modules\Inventory\Http\Controllers;

use App\Concerns\ResolvesPerPage;
use App\Modules\Identity\Capability;
use App\Modules\Inventory\Actions\ManageTransfers;
use App\Modules\Inventory\Queries\InventoryOptions;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TransfersController
{
    use ResolvesPerPage;

    public function index(Request $request): Response
    {
        Gate::authorize(Capability::ViewInventory->value);

        return Inertia::render('inventory/transfers/index', [
            'transfers' => $this->transfers()->orderByDesc('transfers.id')->paginate($this->perPage($request))->withQueryString(),
            'canCreate' => $request->user()->can(Capability::TransferStock->value),
        ]);
    }

    public function create(InventoryOptions $options): Response
    {
        Gate::authorize(Capability::ViewInventory->value);
        Gate::authorize(Capability::TransferStock->value);

        return Inertia::render('inventory/transfers/create', $options->posting());
    }

    public function store(Request $request, ManageTransfers $transfers): RedirectResponse
    {
        $data = $request->validate([
            'operation_key' => ['required', 'uuid'],
            'source' => ['required', 'integer', 'min:1'],
            'destination' => ['required', 'integer', 'min:1', 'different:source'],
            'items' => ['required', 'array', 'list', 'min:1', 'max:50'],
            'items.*' => ['array:product_id,quantity'],
            'items.*.product_id' => ['required', 'integer', 'min:1', 'distinct'],
            'items.*.quantity' => ['required', 'string', 'max:22'],
        ]);
        $items = array_values(array_map(fn (array $item): array => [
            'product_id' => (int) $item['product_id'], 'quantity' => (string) $item['quantity'],
        ], $data['items']));

        $id = $transfers->draft($request->user(), $data['operation_key'], (int) $data['source'], (int) $data['destination'], $items);

        return to_route('inventory.transfers.show', $id);
    }

    public function show(Request $request, int $transfer): Response
    {
        Gate::authorize(Capability::ViewInventory->value);

        return Inertia::render('inventory/transfers/show', [
            'transfer' => $this->transfers()->where('transfers.id', $transfer)->firstOrFail(),
            'items' => DB::table('stock_transfer_items as items')->join('products', 'products.id', '=', 'items.product_id')
                ->where('stock_transfer_id', $transfer)
                ->selectRaw('items.*, products.sku, products.name, (quantity - received - returned - lost)::text as outstanding')
                ->orderBy('products.sku')->get(),
            'canTransfer' => $request->user()->can(Capability::TransferStock->value),
            'canReceive' => $request->user()->can(Capability::ReceiveTransfers->value),
            'canWriteOff' => $request->user()->can([Capability::TransferStock->value, Capability::AdjustStock->value]),
        ]);
    }

    public function post(Request $request, int $transfer, ManageTransfers $transfers): RedirectResponse
    {
        $data = $request->validate([
            'operation_key' => ['required', 'uuid'],
            'kind' => ['required', Rule::in(['dispatch', 'cancel', 'receive', 'return', 'loss'])],
            'reason' => ['required_if:kind,cancel,return,loss', 'nullable', 'string', 'max:500'],
            'product_id' => ['required_if:kind,receive,return,loss', 'integer', 'min:1'],
            'quantity' => ['required_if:kind,receive,return,loss', 'string', 'max:22'],
        ]);
        $actor = $request->user();
        $key = $data['operation_key'];

        match ($data['kind']) {
            'dispatch' => $transfers->dispatch($actor, $key, $transfer),
            'cancel' => $transfers->cancel($actor, $key, $transfer, $data['reason']),
            'receive' => $transfers->receive($actor, $key, $transfer, (int) $data['product_id'], $data['quantity']),
            'return' => $transfers->returnToSource($actor, $key, $transfer, (int) $data['product_id'], $data['quantity'], $data['reason']),
            'loss' => $transfers->writeOff($actor, $key, $transfer, (int) $data['product_id'], $data['quantity'], $data['reason']),
            default => abort(422),
        };

        return back();
    }

    private function transfers(): Builder
    {
        return DB::table('stock_transfers as transfers')
            ->join('storage_locations as source', 'source.id', '=', 'transfers.source_location_id')
            ->join('storage_locations as destination', 'destination.id', '=', 'transfers.destination_location_id')
            ->join('warehouses as sending', 'sending.id', '=', 'source.warehouse_id')
            ->join('warehouses as receiving', 'receiving.id', '=', 'destination.warehouse_id')
            ->select('transfers.*', 'source.code as source_code', 'destination.code as destination_code', 'sending.code as source_warehouse', 'receiving.code as destination_warehouse');
    }
}
