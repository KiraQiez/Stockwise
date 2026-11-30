<?php

namespace App\Modules\Warehouse\Http\Controllers;

use App\Modules\Identity\Capability;
use App\Modules\Warehouse\Actions\ManageWarehouses;
use App\Modules\Warehouse\Models\StorageLocation;
use App\Modules\Warehouse\Models\Warehouse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class LocationsController
{
    public function store(Request $request, Warehouse $warehouse, ManageWarehouses $warehouses): RedirectResponse
    {
        Gate::authorize(Capability::ManageWarehouses->value);
        $warehouses->saveLocation($request->user(), $warehouse, null, $this->validateDetails($request));

        return back();
    }

    public function update(Request $request, Warehouse $warehouse, StorageLocation $location, ManageWarehouses $warehouses): RedirectResponse
    {
        Gate::authorize(Capability::ManageWarehouses->value);
        $warehouses->saveLocation($request->user(), $warehouse, $location, $this->validateDetails($request));

        return back();
    }

    public function archive(Request $request, Warehouse $warehouse, StorageLocation $location, ManageWarehouses $warehouses): RedirectResponse
    {
        $warehouses->archiveLocation($request->user(), $warehouse, $location);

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
