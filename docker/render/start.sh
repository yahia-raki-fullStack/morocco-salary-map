#!/bin/sh
set -e
cd /var/www/html

# Render can generate a random secret but not in Laravel's "base64:" format, so turn it into a 32-byte key.
case "$APP_KEY" in
  base64:*) ;;
  "") echo "APP_KEY is not set" >&2; exit 1 ;;
  *) APP_KEY="base64:$(php -r 'echo base64_encode(hash("sha256", getenv("APP_KEY"), true));')"; export APP_KEY ;;
esac

php artisan config:cache
php artisan route:cache
php artisan migrate --force
# Reloads the published figures only when salary-data.json changed, so a wake-up after idling stays quick.
php artisan data:sync

sed -i "s/PORT_PLACEHOLDER/${PORT:-10000}/" /etc/nginx/http.d/default.conf
php-fpm -D
exec nginx -g 'daemon off;'
