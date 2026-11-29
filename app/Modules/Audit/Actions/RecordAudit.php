<?php

namespace App\Modules\Audit\Actions;

use App\Modules\Audit\AuditEvent;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use LogicException;

class RecordAudit
{
    /**
     * @param  array<string, bool|list<int>>  $details
     */
    public function handle(AuditEvent $event, int $subjectId, ?int $actorId = null, array $details = [], ?string $operationId = null): void
    {
        if (DB::transactionLevel() < 1) {
            throw new LogicException('Audit records require the originating transaction.');
        }

        DB::table('audit_records')->insert([
            'actor_id' => $actorId,
            'action' => $event->value,
            'subject_type' => $event->subjectType(),
            'subject_id' => $subjectId,
            'operation_id' => $operationId ?? Str::uuid()->toString(),
            'details' => json_encode((object) Arr::only($details, $event->detailKeys()), JSON_THROW_ON_ERROR),
            'occurred_at' => now(),
        ]);
    }
}
