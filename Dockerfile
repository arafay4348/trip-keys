# Trip Keys API — Railway / Render / Fly.io
# Runtime env: APP_KEY, APP_URL, DB_*, STRIPE_SECRET, …
FROM php:8.2-cli-bookworm

# Deps + PHP extensions (split: GD configure must not mix with other ext configure)
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl git unzip \
    libicu-dev libonig-dev libzip-dev \
    libpng-dev libjpeg62-turbo-dev libfreetype6-dev \
  && docker-php-ext-configure gd --with-freetype --with-jpeg \
  && docker-php-ext-install -j"$(nproc)" gd \
  && docker-php-ext-install -j"$(nproc)" intl mbstring opcache pdo_mysql pdo_sqlite zip \
  && curl -fsSL https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer \
  && apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/html

ENV COMPOSER_ALLOW_SUPERUSER=1 \
    COMPOSER_MEMORY_LIMIT=-1

COPY . .

# No composer scripts during build (avoids artisan before APP_KEY exists)
RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader --no-scripts \
  && composer dump-autoload --optimize --classmap-authoritative --no-scripts \
  && mkdir -p storage/framework/sessions storage/framework/views storage/framework/cache storage/logs bootstrap/cache \
  && chmod -R ug+rwx storage bootstrap/cache

EXPOSE 8080
ENV PORT=8080

CMD ["sh", "-c", "php artisan storage:link 2>/dev/null || true; exec php artisan serve --host=0.0.0.0 --port=${PORT:-8080}"]
