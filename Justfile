set positional-arguments

default:
    @just --list

# Build and start the local demo.
up:
    docker compose up --build --detach --wait

# Stop the containers and keep the local data.
down:
    docker compose --profile test down

# Wipe all local data, then rebuild, migrate, reseed, and start the demo.
reset:
    docker compose --profile test down --volumes --remove-orphans
    just up

# Follow the application and worker logs.
logs:
    docker compose logs --follow app worker

# Show container status.
status:
    docker compose ps

# Run an Artisan command inside the application container.
artisan +args:
    docker compose exec app php artisan "$@"

# Apply pending migrations.
migrate:
    docker compose exec app php artisan migrate --no-interaction

# Seed the demo workspace.
seed:
    docker compose exec app php artisan db:seed --class=DemoSeeder --no-interaction

# Run Pest with an isolated PostgreSQL database.
test *args:
    docker compose run --build --rm test vendor/bin/pest --compact "$@"

# Run the repository's full CI checks in Docker.
check:
    docker compose run --build --rm test composer ci:check
