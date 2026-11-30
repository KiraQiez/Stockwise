<?php

namespace App\Http;

use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\In;

final readonly class TableQuery
{
    /** @param array<string, mixed> $input */
    public function __construct(
        array $input,
        string $defaultSort,
        string $defaultDirection = 'asc',
    ) {
        $this->sort = $input['sort'] ?? $defaultSort;
        $this->direction = ($input['direction'] ?? $defaultDirection) === 'desc' ? 'desc' : 'asc';
    }

    public string $sort;

    /** @var 'asc'|'desc' */
    public string $direction;

    /** @param list<string> $sortKeys
     * @return array<string, list<string|In>>
     */
    public static function rules(array $sortKeys): array
    {
        return [
            'sort' => ['nullable', 'string', Rule::in($sortKeys)],
            'direction' => ['nullable', 'string', Rule::in(['asc', 'desc'])],
        ];
    }

    /** @return array{sort: string, direction: string} */
    public function sorting(): array
    {
        return ['sort' => $this->sort, 'direction' => $this->direction];
    }
}
