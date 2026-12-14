#!/bin/sh
set -e
cd /var/www/html

# Migrate, then reload the public reference data if salary-data.json changed. Visitor submissions are never touched.
php artisan migrate --force
php artisan data:sync
php artisan config:cache
php artisan route:cache

exec "$@"
