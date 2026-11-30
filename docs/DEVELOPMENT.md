# Development

## Run with Docker

Start Docker Desktop or Docker Engine with Compose. From the project directory, run `just up` (with [Just](https://just.systems/) installed), or run `docker compose up --build --detach --wait`.

Open `http://localhost:8080` and choose a [demo account](#demo-accounts). The first start builds the frontend, generates an application key, applies migrations, and seeds the demo accounts. Set `STOCKWISE_PORT` before starting to use a different port.

Run `just up` again after editing code to rebuild the image. Use `just logs` to follow the application and queue worker, and `just down` to stop the containers while keeping the local database and application storage.

Use `just test` for Pest or `just check` for the full CI checks. Both use a separate PostgreSQL instance with disposable test data. Run one test suite at a time.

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

Enable PHP's `pcntl` extension to run the test that exercises concurrent Super Admin changes using two PostgreSQL connections.

## Demo accounts

The Docker startup seeds the demo workspace. To seed it again, run `just seed`. For a local setup without Docker, run `php artisan db:seed --class=DemoSeeder --no-interaction` after migrating. Existing demo accounts keep their passwords, roles, and status.

| Email                            | Role                |
| -------------------------------- | ------------------- |
| `superadmin@example.com`         | Super Admin         |
| `admin@example.com`              | Administrator       |
| `warehousemanager@example.com`   | Warehouse Manager   |
| `warehousestaff1@example.com`    | Warehouse Staff     |
| `warehousestaff2@example.com`    | Warehouse Staff     |
| `procurementofficer@example.com` | Procurement Officer |
| `analyst@example.com`            | Analyst             |

Each demo account starts with the password `password`. Visiting `/` redirects guests to the login page and signed-in users to the dashboard. Sign in with the email and password form, or pick an account from the demo list below the Log in button. The demo Super Admin and Administrator can open Access & Permission after sign-in and use their password to confirm sensitive changes. Submitting Register, Create user, or Forgot password shows a demo-mode error. The status migration converts any legacy pending account to inactive and preserves its history.

## Demo catalog, warehouses, and inventory

The sample workspace includes 32 products, four Malaysian warehouses, 12 physical locations, and dated stock movements, reservations, transfers, and low-stock thresholds. Seeding upgrades unchanged legacy fixture labels in place. Existing edits and posted stock are preserved on rerun. To seed only the catalog and warehouses, run `just artisan db:seed --class=DemoMasterDataSeeder --no-interaction`.

## Product image storage

Product images use the private local disk by default. To use a private S3 bucket, set `PRODUCT_IMAGE_DISK=s3`, `AWS_BUCKET`, and `AWS_DEFAULT_REGION` in the environment. Use the workload’s AWS credentials or set `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` locally. Docker Compose reads these from the project environment when you run `just up`. For S3-compatible development services, set `AWS_ENDPOINT` and enable `AWS_USE_PATH_STYLE_ENDPOINT` if required by the service. StockWise reads, writes, and deletes objects under the `products/` prefix and serves images through the authenticated Catalog route.

## Troubleshooting

| Symptom                               | Check                                                                                                                                                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Database connection or missing tables | Review only the non-secret connection details, database identity, PHP extensions, and migration status. Check whether cached configuration is overriding local settings.             |
| Missing Vite manifest or stale UI     | Start the Vite dev process or build assets using `npm run build`. Check recent browser logs through Boost.                                                                           |
| Missing generated routes              | Run `php artisan wayfinder:generate --with-form --no-interaction` or let the Vite plugin generate them. Import from the established aliases.                                         |
| Missing local mail                    | The starter uses the log mailer. Inspect only the relevant local notification output and keep tokens private.                                                                        |
| Unavailable Boost search              | Confirm the local MCP server is running and the documentation service is reachable. Use installed source and official version-matched documentation where needed and report the gap. |

Use the [engineering standards](../.ai/reference/ENGINEERING_STANDARDS.md) and [agent entry point](../AGENTS.md) for contribution workflow.
