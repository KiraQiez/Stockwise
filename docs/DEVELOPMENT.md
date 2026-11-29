# Development

## Local setup

Use PHP 8.5 with `pdo_pgsql`, Composer 2, Node 22.18+ on the Node 22 line, and npm. Start your local PostgreSQL 18 installation, such as Flock, and create a `stockwise` development database. Adjust the host, port, and credentials in `.env` to match your installation. Run only the steps needed for your checkout.

```bash
composer install
cp -n .env.example .env
php artisan key:generate --no-interaction
php artisan migrate --no-interaction
npm ci
npm run build
```

Generate a key only when the environment has no established application key. Verify the intended local database before migrating. Use the individual steps when continuing an existing setup.

Run `composer run dev` for the registered local processes and inspect them with `php artisan dev list --no-interaction`. Resolve the project URL with Boost before sharing it. Review the [test and CI commands](../.ai/reference/TESTING.md#quality-gate) and run the narrowest relevant tests before broader checks.

## Test database

Using a local PostgreSQL administrator, create a dedicated login role and disposable database. For a local installation that requires password authentication, set the role password interactively with `\password stockwise_test` in `psql` and put it in your ignored `.env.testing`.

```sql
CREATE ROLE stockwise_test LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE DATABASE stockwise_test OWNER stockwise_test;
```

```bash
cp -n .env.testing.example .env.testing
php artisan key:generate --env=testing --no-interaction
php artisan config:clear --no-interaction
vendor/bin/pest --compact
```

Set the test server's loopback host and port in `.env.testing`. Generate the test key on first setup. Keep `DB_URL` empty so it cannot override the dedicated database target. Run one suite at a time against this database. Feature tests refresh its schema.

## Troubleshooting

| Symptom                               | Check                                                                                                                                                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Database connection or missing tables | Review only the non-secret connection details, database identity, PHP extensions, and migration status. Check whether cached configuration is overriding local settings.             |
| Missing Vite manifest or stale UI     | Start the Vite dev process or build assets using `npm run build`. Check recent browser logs through Boost.                                                                           |
| Missing generated routes              | Run `php artisan wayfinder:generate --with-form --no-interaction` or let the Vite plugin generate them. Import from the established aliases.                                         |
| Missing local mail                    | The starter uses the log mailer. Inspect only the relevant local notification output and keep tokens private.                                                                        |
| Unavailable Boost search              | Confirm the local MCP server is running and the documentation service is reachable. Use installed source and official version-matched documentation where needed and report the gap. |

Use the [engineering standards](../.ai/reference/ENGINEERING_STANDARDS.md) and [agent entry point](../AGENTS.md) for contribution workflow.
