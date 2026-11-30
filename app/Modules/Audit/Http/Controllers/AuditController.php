<?php

namespace App\Modules\Audit\Http\Controllers;

use App\Concerns\ResolvesPerPage;
use App\Http\TableQuery;
use App\Modules\Audit\AuditEvent;
use App\Modules\Identity\Capability;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AuditController
{
    use ResolvesPerPage;

    public function __invoke(Request $request): Response
    {
        Gate::authorize(Capability::ViewAudit->value);
        $filters = $request->validate([
            'actor' => ['nullable', 'integer', 'min:1'],
            'action' => ['nullable', Rule::enum(AuditEvent::class)],
            'subject_type' => ['nullable', Rule::in(['user', 'role'])],
            'subject' => ['nullable', 'integer', 'min:1'],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'through' => ['nullable', 'date_format:Y-m-d'],
            ...TableQuery::rules(['occurred_at', 'action', 'actor_id', 'subject_id']),
        ]);

        $table = new TableQuery($filters, 'occurred_at', 'desc');

        $records = DB::table('audit_records')
            ->leftJoin('users as actors', 'actors.id', '=', 'audit_records.actor_id')
            ->select('audit_records.*', 'actors.name as actor_name')
            ->when($filters['actor'] ?? null, fn ($query, $actor) => $query->where('actor_id', $actor))
            ->when($filters['action'] ?? null, fn ($query, $action) => $query->where('action', $action))
            ->when($filters['subject_type'] ?? null, fn ($query, $type) => $query->where('subject_type', $type))
            ->when($filters['subject'] ?? null, fn ($query, $subject) => $query->where('subject_id', $subject))
            ->when($filters['from'] ?? null, fn ($query, $from) => $query->whereDate('occurred_at', '>=', $from))
            ->when($filters['through'] ?? null, fn ($query, $through) => $query->whereDate('occurred_at', '<=', $through))
            ->orderBy('audit_records.'.$table->sort, $table->direction)->orderByDesc('audit_records.id')
            ->paginate($this->perPage($request))->onEachSide(1)->withQueryString()
            ->through(function ($record) {
                $record->details = json_decode($record->details, true, flags: JSON_THROW_ON_ERROR);
                $record->occurred_at = Carbon::parse($record->occurred_at)->toIso8601String();

                return $record;
            });

        return Inertia::render('admin/audit', [
            'records' => $records,
            'filters' => $filters,
            'sorting' => $table->sorting(),
            'actions' => array_column(AuditEvent::cases(), 'value'),
        ]);
    }
}
