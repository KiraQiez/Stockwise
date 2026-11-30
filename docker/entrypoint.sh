#!/bin/sh
set -eu

if [ "$1" = web ]; then
    if [ ! -f .env ]; then
        umask 077
        cp .env.example storage/docker.env
    fi

    if grep -qx 'APP_KEY=' .env; then
        php artisan key:generate --no-interaction
    fi

    php artisan migrate --no-interaction
    php artisan db:seed --class=DemoUsersSeeder --no-interaction

    exec php artisan serve --host=0.0.0.0 --port=8000 --no-reload
fi

if [ "${APP_ENV:-local}" = testing ]; then
    php artisan key:generate --env=testing --no-interaction
fi

exec "$@"
