#!/bin/sh
set -e
cd /var/www/html

# Migrate and (re)load the public reference data. Visitor submissions are never touched by the seeder.
php artisan migrate --force
php artisan db:seed --force
php artisan config:cache
php artisan route:cache

exec "$@"
