# Trip Keys API — Docker for Render, Fly.io, Railway, etc.
# Dashboard env: APP_KEY, APP_URL, DB_*, STRIPE_SECRET, ...
# First boot: run `php artisan migrate --force` once (release command or SSH).
FROM php:8.2-cli-bookworm

RUN apt-get update && apt-get install -y --no-install-recommends \
    git unzip libzip-dev libpng-dev libicu-dev libonig-dev \
  && docker-php-ext-configure intl \
  && docker-php-ext-install -j$(nproc) intl pdo_mysql pdo_sqlite mbstring zip opcache gd \
  && curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer \
  && apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/html

COPY . .

RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader \
  && mkdir -p storage/framework/{sessions,views,cache} storage/logs bootstrap/cache \
  && chmod -R 775 storage bootstrap/cache

EXPOSE 8080
ENV PORT=8080

CMD ["sh", "-c", "php artisan storage:link 2>/dev/null || true; exec php artisan serve --host=0.0.0.0 --port=${PORT:-8080}"]
