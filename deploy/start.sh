#!/bin/sh
set -eu
: "${DB_URL:?Set DB_URL to the direct Neon connection URI}"
: "${APP_KEY_SEED:?Missing persistent Render secret}"
export APP_URL="${APP_URL:-${RENDER_EXTERNAL_URL:?Missing Render URL}}"
# Render supplies a random string. Laravel AES-256 needs exactly 32 bytes.
APP_KEY=$(php -r 'echo "base64:", base64_encode(hash("sha256", getenv("APP_KEY_SEED"), true));')
export APP_KEY
unset APP_KEY_SEED
port="${PORT:-10000}"
sed -i "s/^Listen 80$/Listen $port/" /etc/apache2/ports.conf
sed -i "s/<VirtualHost \*:80>/<VirtualHost *:$port>/" /etc/apache2/sites-available/000-default.conf
php artisan migrate --force --no-interaction
exec apache2-foreground
