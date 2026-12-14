# ---- Composer dependencies ----
FROM composer:2 AS vendor
WORKDIR /app
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction --prefer-dist
COPY backend/ ./
RUN composer dump-autoload --optimize --no-dev --classmap-authoritative

# ---- PHP-FPM runtime ----
FROM php:8.4-fpm-alpine
RUN docker-php-ext-install pdo_mysql opcache \
 && { echo 'opcache.enable=1'; echo 'opcache.validate_timestamps=0'; echo 'expose_php=Off'; } > /usr/local/etc/php/conf.d/app.ini
WORKDIR /var/www/html
COPY --from=vendor --chown=www-data:www-data /app ./
COPY docker/api/entrypoint.sh /usr/local/bin/entrypoint
RUN chmod +x /usr/local/bin/entrypoint && rm -rf tests .env
ENTRYPOINT ["entrypoint"]
CMD ["php-fpm"]
