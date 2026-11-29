<?php

namespace Tests;

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Laravel\Fortify\Features;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    public function createApplication(): Application
    {
        $app = parent::createApplication();
        $config = $app['config'];
        $connection = $config->get('database.connections.pgsql');

        if (! $app->environment('testing')
            || $app->environmentFile() !== '.env.testing'
            || $config->get('database.default') !== 'pgsql'
            || $connection['driver'] !== 'pgsql'
            || ! in_array($connection['host'], ['127.0.0.1', '::1'], true)
            || $connection['database'] !== 'stockwise_test'
            || $connection['username'] !== 'stockwise_test'
            || filled($connection['url'])
        ) {
            throw new RuntimeException('Configure .env.testing with the dedicated local stockwise_test PostgreSQL database and role. See docs/DEVELOPMENT.md.');
        }

        return $app;
    }

    protected function skipUnlessFortifyHas(string $feature, ?string $message = null): void
    {
        if (! Features::enabled($feature)) {
            $this->markTestSkipped($message ?? "Fortify feature [{$feature}] is not enabled.");
        }
    }
}
