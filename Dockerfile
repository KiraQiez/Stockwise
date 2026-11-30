FROM node:22-bookworm-slim AS node
FROM composer:2 AS composer

FROM php:8.5-cli-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates git libpq-dev unzip \
    && docker-php-ext-install -j"$(nproc)" pdo_pgsql pcntl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer /usr/bin/composer /usr/local/bin/composer
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/npm
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm

WORKDIR /app

COPY composer.json composer.lock ./
RUN COMPOSER_ALLOW_SUPERUSER=1 composer install --no-interaction --prefer-dist --no-scripts --no-autoloader

COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .
RUN mkdir -p storage/app/private storage/app/public storage/framework/cache/data \
        storage/framework/cache/locks storage/framework/sessions storage/framework/testing \
        storage/framework/views storage/logs bootstrap/cache \
    && COMPOSER_ALLOW_SUPERUSER=1 composer dump-autoload --optimize --no-interaction \
    && npm run build \
    && ln -s storage/docker.env .env \
    && cp .env.testing.example .env.testing \
    && mkdir -p node_modules/.vite-temp .phpunit.cache \
        vendor/pestphp/pest/.temp vendor/pestphp/pest-plugin-mutate/.temp \
    && printf 'memory_limit=512M\n' > /usr/local/etc/php/conf.d/stockwise-local.ini \
    && chown -R www-data:www-data storage bootstrap/cache .env.testing \
        node_modules/.vite-temp .phpunit.cache vendor/pestphp/pest/.temp vendor/pestphp/pest-plugin-mutate/.temp

COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/stockwise-entrypoint

USER www-data

EXPOSE 8000

ENTRYPOINT ["stockwise-entrypoint"]
CMD ["web"]
