# The API alone, for hosts that run one container and send it HTTP (Render).
# Local Docker keeps using docker/api (PHP-FPM) behind docker/web (nginx); this image puts both in one.

# ---- Composer dependencies ----
FROM composer:2 AS vendor
WORKDIR /app
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction --prefer-dist
COPY backend/ ./
RUN composer dump-autoload --optimize --no-dev --classmap-authoritative

# ---- nginx + PHP-FPM ----
FROM php:8.4-fpm-alpine
RUN apk add --no-cache nginx ca-certificates \
 && docker-php-ext-install pdo_mysql opcache \
 && { echo 'opcache.enable=1'; echo 'opcache.validate_timestamps=0'; echo 'expose_php=Off'; } > /usr/local/etc/php/conf.d/app.ini
WORKDIR /var/www/html
COPY --from=vendor --chown=www-data:www-data /app ./
COPY docker/render/nginx.conf /etc/nginx/http.d/default.conf
COPY docker/render/start.sh /usr/local/bin/start
RUN chmod +x /usr/local/bin/start && rm -rf tests .env
# Render sends traffic to $PORT (10000 unless set).
ENV PORT=10000
EXPOSE 10000
CMD ["start"]
