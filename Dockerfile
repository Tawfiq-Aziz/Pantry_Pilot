FROM php:8.5-apache-bookworm AS base
RUN apt-get update && apt-get install -y --no-install-recommends libpq-dev \
    && docker-php-ext-install pdo_pgsql \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /var/www/html

FROM base AS backend
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
RUN apt-get update && apt-get install -y --no-install-recommends unzip
COPY composer.json composer.lock ./
RUN composer install --no-dev --prefer-dist --no-interaction --no-scripts --no-autoloader
COPY . .
RUN mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache && composer dump-autoload --no-dev --optimize --no-scripts && php artisan package:discover

FROM node:22-bookworm-slim AS frontend
WORKDIR /build
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit
COPY . .
COPY --from=backend /var/www/html/vendor/tightenco/ziggy ./vendor/tightenco/ziggy
RUN VITE_APP_NAME=PantryPilot npm run build

FROM base
COPY --from=backend /var/www/html/ ./
COPY --from=frontend /build/public/build ./public/build
RUN a2enmod rewrite headers \
    && sed -i 's|DocumentRoot /var/www/html|DocumentRoot /var/www/html/public|' /etc/apache2/sites-available/000-default.conf \
    && printf '%s\n' '<Directory /var/www/html/public>' 'AllowOverride All' 'Options -Indexes' '</Directory>' 'SetEnvIf X-Forwarded-Proto "^https$" HTTPS=on' > /etc/apache2/conf-enabled/pantry.conf \
    && chown -R www-data:www-data storage bootstrap/cache
CMD ["sh", "deploy/start.sh"]
