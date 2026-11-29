<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('audit_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('actor_id')->nullable()->constrained('users')->restrictOnDelete();
            $table->string('action', 80);
            $table->string('subject_type', 40);
            $table->unsignedBigInteger('subject_id');
            $table->uuid('operation_id');
            $table->jsonb('details');
            $table->timestampTz('occurred_at');

            $table->index(['occurred_at', 'id']);
            $table->index(['actor_id', 'occurred_at', 'id']);
            $table->index(['action', 'occurred_at', 'id']);
            $table->index(['subject_type', 'subject_id', 'occurred_at', 'id']);
            $table->index('operation_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('audit_records');
    }
};
