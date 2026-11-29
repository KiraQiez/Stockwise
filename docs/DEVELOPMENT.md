# Development

## Local setup

For a fresh checkout, use PHP 8.5, Composer 2, Node 22.18+ on the Node 22 line, and npm. Provision a disposable local PostgreSQL 18 development database if working against the target setup. Keep its credentials in the local environment and select a distinct database for tests. Follow the setup commands below only for a fresh environment or where the named step is needed.

```bash
composer install
cp -n .env.example .env
php artisan key:generate --no-interaction
php artisan migrate --no-interaction
npm ci
npm run build
```

Before generating a key, confirm the environment has no established application key. Before migrating, configure `DB_CONNECTION=pgsql` and the local database connection for PostgreSQL, or prepare the local SQLite database file for the starter defaults. Verify that the database is the intended local target. The starter's `composer setup` also installs dependencies, generates a key, migrates with `--force`, and builds assets. Use individual steps when continuing an existing setup.

Run `composer run dev` for the registered local processes and inspect them with `php artisan dev list --no-interaction`. Resolve the project URL with Boost before sharing it. Review the [test and CI commands](../.ai/reference/TESTING.md#quality-gate) and run the narrowest relevant tests before broader checks.

## Troubleshooting

| Symptom                               | Check                                                                                                                                                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Database connection or missing tables | Review only the non-secret connection details, database identity, PHP extensions, and migration status. Check whether cached configuration is overriding local settings.             |
| Missing Vite manifest or stale UI     | Start the Vite dev process or build assets using `npm run build`. Check recent browser logs through Boost.                                                                           |
| Missing generated routes              | Run `php artisan wayfinder:generate --with-form --no-interaction` or let the Vite plugin generate them. Import from the established aliases.                                         |
| Missing local mail                    | The starter uses the log mailer. Inspect only the relevant local notification output and keep tokens private.                                                                        |
| Unavailable Boost search              | Confirm the local MCP server is running and the documentation service is reachable. Use installed source and official version-matched documentation where needed and report the gap. |

Use the [engineering standards](../.ai/reference/ENGINEERING_STANDARDS.md) and [agent entry point](../AGENTS.md) for contribution workflow.
