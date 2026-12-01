<?php

namespace App\Providers;

use App\Contracts\MasterDataUsage;
use App\Contracts\ProductStockCapacity;
use App\Models\User;
use App\Modules\Identity\Capability;
use App\Modules\Inventory\Actions\ManageStockCapacity;
use App\Modules\Inventory\Queries\InventoryUsage;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(MasterDataUsage::class, InventoryUsage::class);
        $this->app->bind(ProductStockCapacity::class, ManageStockCapacity::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();

        foreach (Capability::cases() as $capability) {
            Gate::define($capability->value, fn (User $user): bool => $user->hasCapability($capability));
        }
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
