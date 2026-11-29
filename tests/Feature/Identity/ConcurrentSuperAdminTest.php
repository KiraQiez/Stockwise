<?php

namespace Tests\Feature\Identity;

use App\Models\User;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\Actions\IdentityChanges;
use App\Modules\Identity\Models\Role;
use Database\Seeders\IdentityPermissionsSeeder;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Tests\TestCase;

final class ConcurrentSuperAdminTest extends TestCase
{
    use DatabaseMigrations;

    public function test_two_independent_connections_cannot_remove_both_eligible_super_admins(): void
    {
        $this->seed(IdentityPermissionsSeeder::class);
        $first = $this->eligibleSuperAdmin();
        $second = $this->eligibleSuperAdmin();

        if (! function_exists('pcntl_fork')) {
            $this->markTestSkipped('The process control extension is required for concurrent PostgreSQL requests.');
        }

        DB::purge();
        [$parent, $child] = stream_socket_pair(STREAM_PF_UNIX, STREAM_SOCK_STREAM, STREAM_IPPROTO_IP);
        stream_set_timeout($parent, 10);
        stream_set_timeout($child, 10);
        $worker = pcntl_fork();
        self::assertGreaterThanOrEqual(0, $worker);

        if ($worker === 0) {
            fclose($parent);
            $session = DB::selectOne('select pg_backend_pid() as pid')->pid;
            fwrite($child, $session.PHP_EOL);

            try {
                if (trim((string) fgets($child)) !== 'start') {
                    throw new RuntimeException('The first transaction did not start.');
                }

                $this->deactivate($second);
                fwrite($child, 'deactivated'.PHP_EOL);
            } catch (ValidationException $exception) {
                fwrite($child, (isset($exception->errors()['account']) ? 'protected' : 'unexpected error').PHP_EOL);
            } finally {
                DB::disconnect();
                fclose($child);
            }

            exit(0);
        }

        fclose($child);
        try {
            $otherSession = (int) fgets($parent);
            self::assertGreaterThan(0, $otherSession);

            app(IdentityChanges::class)->run(function () use ($first, $parent, $otherSession): void {
                $this->deactivate($first);
                fwrite($parent, 'start'.PHP_EOL);

                $until = microtime(true) + 5;
                do {
                    $blocked = DB::selectOne('select cardinality(pg_blocking_pids(cast(? as integer))) > 0 as waiting', [$otherSession])->waiting;
                    if ($blocked) {
                        return;
                    }

                    usleep(10_000);
                } while (microtime(true) < $until);

                self::fail('The second connection never waited for the protected role lock.');
            });

            self::assertSame('protected', trim((string) fgets($parent)));
            self::assertSame(AccountStatus::Inactive, $first->refresh()->status);
            self::assertSame(AccountStatus::Active, $second->refresh()->status);
        } finally {
            fclose($parent);
            pcntl_waitpid($worker, $status);
        }
    }

    private function deactivate(User $user): void
    {
        $changes = app(IdentityChanges::class);
        $changes->run(function () use ($changes, $user): void {
            $user->refresh();
            $changes->protectLastSuperAdmin($user);
            $user->forceFill(['status' => AccountStatus::Inactive])->save();
        });
    }

    private function eligibleSuperAdmin(): User
    {
        return User::factory()->create([
            'two_factor_secret' => encrypt('test enrollment'),
            'two_factor_confirmed_at' => now(),
        ])->assignRole(Role::SUPER_ADMIN);
    }
}
