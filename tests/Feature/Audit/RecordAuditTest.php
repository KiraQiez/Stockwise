<?php

use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

test('audit history keeps the actor and operation and excludes unrelated fields', function () {
    $actor = User::factory()->create();
    $subject = User::factory()->create();
    $operationId = Str::uuid()->toString();

    DB::transaction(fn () => app(RecordAudit::class)->handle(AuditEvent::UserUpdated, $subject->id, $actor->id, [
        'email_changed' => true,
        'token_present' => true,
    ], $operationId));

    $record = DB::table('audit_records')->where('operation_id', $operationId)->firstOrFail();

    expect($record->actor_id)->toBe($actor->id)
        ->and($record->subject_id)->toBe($subject->id)
        ->and($record->action)->toBe('user.updated')
        ->and(json_decode($record->details, true, flags: JSON_THROW_ON_ERROR))->toBe(['email_changed' => true]);
});

test('audit history rolls back with the originating transaction', function () {
    $user = User::factory()->create();
    $operationId = Str::uuid()->toString();

    expect(fn () => DB::transaction(function () use ($user, $operationId): void {
        $user->update(['name' => 'Rolled back']);
        app(RecordAudit::class)->handle(AuditEvent::UserUpdated, $user->id, $user->id, ['name_changed' => true], $operationId);

        throw new RuntimeException('The operation failed.');
    }))->toThrow(RuntimeException::class, 'The operation failed.');

    $this->assertDatabaseMissing('audit_records', ['operation_id' => $operationId]);
    expect($user->refresh()->name)->not->toBe('Rolled back');
});
