<?php

namespace App\Concerns;

use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

trait ResolvesPerPage
{
    /** @var list<int> */
    protected array $perPageOptions = [10, 25, 50, 100];

    /**
     * Resolve the validated page size for a paginated listing.
     */
    protected function perPage(Request $request): int
    {
        $input = $request->validate([
            'per_page' => ['nullable', 'integer', Rule::in($this->perPageOptions)],
        ]);

        return (int) ($input['per_page'] ?? $this->perPageOptions[0]);
    }
}
