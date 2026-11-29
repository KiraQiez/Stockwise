<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('users')->where('status', 'pending')->update(['status' => 'inactive']);
        DB::statement("ALTER TABLE users ALTER COLUMN status SET DEFAULT 'inactive'");
        DB::statement('ALTER TABLE users DROP CONSTRAINT users_status_check');
        DB::statement("ALTER TABLE users ADD CONSTRAINT users_status_check CHECK (status IN ('active', 'inactive'))");
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE users DROP CONSTRAINT users_status_check');
        DB::statement("ALTER TABLE users ADD CONSTRAINT users_status_check CHECK (status IN ('pending', 'active', 'inactive'))");
        DB::statement("ALTER TABLE users ALTER COLUMN status SET DEFAULT 'pending'");
    }
};
