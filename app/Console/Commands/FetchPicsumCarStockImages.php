<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Fills database/car_stock_images/*.jpg using picsum.photos (generic photos).
 * Replace those files with real car photos when you have them.
 */
class FetchPicsumCarStockImages extends Command
{
    protected $signature = 'cars:fetch-picsum-stock {--sleep=2 : Seconds between downloads}';

    protected $description = 'Download placeholder JPEGs into database/car_stock_images/ for cars:download-images';

    /** @var array<string, string> slug => picsum seed */
    private array $slugs = [
        'fortuner' => 'carrental-fortuner',
        'sportage' => 'carrental-sportage',
        'yaris' => 'carrental-yaris',
        'sonata' => 'carrental-sonata',
        'grande' => 'carrental-grande',
        'alto' => 'carrental-alto',
        'cultus' => 'carrental-cultus',
        'mehran' => 'carrental-mehran',
        'honda-city' => 'carrental-honda-city',
        'lancer' => 'carrental-lancer',
    ];

    public function handle(): int
    {
        $dir = database_path('car_stock_images');
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $sleep = max(0, (int) $this->option('sleep'));
        $first = true;

        foreach ($this->slugs as $slug => $seed) {
            if (! $first && $sleep > 0) {
                sleep($sleep);
            }
            $first = false;

            $url = 'https://picsum.photos/seed/'.rawurlencode($seed).'/800/500';
            $path = $dir.DIRECTORY_SEPARATOR.$slug.'.jpg';

            $this->info("Fetching {$slug}.jpg …");

            $response = Http::withHeaders([
                'User-Agent' => 'CarRentalApi/1.0 (placeholder stock images)',
            ])
                ->timeout(60)
                ->get($url);

            if (! $response->successful()) {
                $this->error("  HTTP {$response->status()}");

                continue;
            }

            $body = $response->body();
            if (strlen($body) < 1000) {
                $this->error('  Response too small');

                continue;
            }

            file_put_contents($path, $body);
            $this->info('  Wrote '.Str::after($path, 'car_stock_images'));
        }

        $this->warn('These are generic placeholder photos. Run cars:download-images to attach them to cars, or replace JPGs with real photos.');

        return self::SUCCESS;
    }
}
