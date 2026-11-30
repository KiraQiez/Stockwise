<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Inventory\Actions\ManageReservations;
use App\Modules\Inventory\Actions\ManageStock;
use App\Modules\Warehouse\Models\StorageLocation;
use Database\Seeders\IdentityPermissionsSeeder;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Tests\TestCase;
use Throwable;

final class ConcurrentInventoryPostingTest extends TestCase
{
    use DatabaseMigrations;

    /** @return array<string, array{string, string, string, string, int}> */
    public static function postingCases(): array
    {
        return [
            'first receipts share one balance row' => ['receive', 'posted', '14.000000', '0.000000', 2],
            'two dispatches cannot oversell' => ['dispatch', 'rejected', '3.000000', '0.000000', 2],
            'two reservations cannot overallocate' => ['reserve', 'rejected', '10.000000', '7.000000', 2],
        ];
    }

    #[DataProvider('postingCases')]
    public function test_two_connections_serialize_stock_changes(string $kind, string $outcome, string $onHand, string $reserved, int $postings): void
    {
        if (! function_exists('pcntl_fork')) {
            $this->markTestSkipped('The process control extension is required for concurrent PostgreSQL requests.');
        }

        $this->seed(IdentityPermissionsSeeder::class);
        $actor = User::factory()->create()->assignRole('Warehouse Manager');
        $product = Product::factory()->create();
        $location = StorageLocation::factory()->create();
        if ($kind !== 'receive') {
            app(ManageStock::class)->receive($actor, Str::uuid()->toString(), $product->id, $location->id, '10', 'Initial stock');
        }

        DB::purge();
        [$parent, $child] = stream_socket_pair(STREAM_PF_UNIX, STREAM_SOCK_STREAM, STREAM_IPPROTO_IP);
        stream_set_timeout($parent, 10);
        stream_set_timeout($child, 10);
        $worker = pcntl_fork();
        self::assertGreaterThanOrEqual(0, $worker);

        if ($worker === 0) {
            fclose($parent);
            fwrite($child, DB::selectOne('select pg_backend_pid() as pid')->pid.PHP_EOL);
            try {
                if (trim((string) fgets($child)) !== 'start') {
                    throw new RuntimeException('The first posting did not start.');
                }

                $this->postStock($kind, $actor, $product, $location);
                fwrite($child, 'posted'.PHP_EOL);
            } catch (ValidationException $exception) {
                fwrite($child, (isset($exception->errors()['quantity']) ? 'rejected' : 'unexpected validation error').PHP_EOL);
            } catch (Throwable $exception) {
                fwrite($child, get_class($exception).PHP_EOL);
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
            DB::transaction(function () use ($kind, $actor, $product, $location, $parent, $otherSession): void {
                $this->postStock($kind, $actor, $product, $location);
                fwrite($parent, 'start'.PHP_EOL);
                $until = microtime(true) + 5;

                do {
                    if (DB::selectOne('select cardinality(pg_blocking_pids(?::integer)) > 0 as waiting', [$otherSession])->waiting) {
                        return;
                    }

                    usleep(10_000);
                } while (microtime(true) < $until);

                self::fail('The competing posting never waited for the first transaction.');
            });

            self::assertSame($outcome, trim((string) fgets($parent)));
            $level = DB::table('stock_levels')->sole();
            self::assertSame($onHand, $level->on_hand);
            self::assertSame($reserved, $level->reserved);
            $this->assertDatabaseCount('stock_movements', $postings);
            $this->assertDatabaseCount('stock_operations', $postings);
            self::assertSame($postings, DB::table('audit_records')->where('action', 'stock.posted')->count());
        } finally {
            fclose($parent);
            pcntl_waitpid($worker, $status);
        }
    }

    private function postStock(string $kind, User $actor, Product $product, StorageLocation $location): void
    {
        $key = Str::uuid()->toString();

        match ($kind) {
            'receive' => app(ManageStock::class)->receive($actor, $key, $product->id, $location->id, '7', 'Receipt'),
            'dispatch' => app(ManageStock::class)->dispatch($actor, $key, $product->id, $location->id, '7', 'Dispatch'),
            'reserve' => app(ManageReservations::class)->reserve($actor, $key, $product->id, $location->id, '7', 'Reservation'),
            default => throw new RuntimeException('Unknown test posting.'),
        };
    }
}
