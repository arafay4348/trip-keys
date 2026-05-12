<?php

namespace App\Console\Commands;

use App\Models\Car;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Attaches photos to cars by model name: optional local files in database/car_stock_images/,
 * then Wikimedia Commons (CC-licensed), then a simple GD placeholder if downloads are rate-limited.
 */
class DownloadCarModelImages extends Command
{
    protected $signature = 'cars:download-images
                            {--dry-run : Show matches without writing files}
                            {--sleep=12 : Seconds to wait between network downloads (Wikimedia rate limits)}';

    protected $description = 'Attach car photos from local stock files, Wikimedia Commons, or GD placeholders';

    /** @var array<int, array{slug: string, match: callable(string): bool, url: string, label: string}> */
    private array $rules;

    public function __construct()
    {
        parent::__construct();

        $u = static fn (string $pathWithQuery): string => explode('?', $pathWithQuery, 2)[0];

        $this->rules = [
            [
                'slug' => 'fortuner',
                'match' => fn (string $h) => str_contains($h, 'fortuner'),
                'url' => $u('https://upload.wikimedia.org/wikipedia/commons/c/cf/2020_Toyota_Fortuner_2.4V.jpg'),
                'label' => 'Fortuner',
            ],
            [
                'slug' => 'sportage',
                'match' => fn (string $h) => str_contains($h, 'sportage'),
                'url' => $u('https://upload.wikimedia.org/wikipedia/commons/5/51/Kia_Sportage_%28NQ5%29_1X7A0319.jpg'),
                'label' => 'Sportage',
            ],
            [
                'slug' => 'yaris',
                'match' => fn (string $h) => str_contains($h, 'yaris'),
                'url' => $u('https://upload.wikimedia.org/wikipedia/commons/3/36/Toyota_GR_Yaris_RZ_1X7A0252.jpg'),
                'label' => 'Yaris',
            ],
            [
                'slug' => 'sonata',
                'match' => fn (string $h) => str_contains($h, 'sonata'),
                'url' => $u('https://upload.wikimedia.org/wikipedia/commons/7/71/2020_Hyundai_Sonata_SEL_%28Quartz_White%29%2C_front_right.jpg'),
                'label' => 'Sonata',
            ],
            [
                'slug' => 'grande',
                'match' => fn (string $h) => str_contains($h, 'grande') || str_contains($h, 'altis grande') || str_contains($h, 'altis'),
                'url' => $u('https://upload.wikimedia.org/wikipedia/commons/f/f3/2015_Altis_Grande.jpg'),
                'label' => 'Grande / Altis',
            ],
            [
                'slug' => 'alto',
                'match' => fn (string $h) => str_contains($h, 'alto') && ! str_contains($h, 'altis'),
                'url' => $u('https://upload.wikimedia.org/wikipedia/commons/e/e8/OSAKA_AUTO_MESSE_2015_%28119%29_-_Navic_ALTO_HA36.JPG'),
                'label' => 'Alto',
            ],
            [
                'slug' => 'cultus',
                'match' => fn (string $h) => str_contains($h, 'cultus'),
                'url' => $u('https://upload.wikimedia.org/wikipedia/commons/c/c3/Suzuki_Cultus_002_%28cropped%29.JPG'),
                'label' => 'Cultus',
            ],
            [
                'slug' => 'mehran',
                'match' => fn (string $h) => str_contains($h, 'mehran'),
                'url' => $u('https://upload.wikimedia.org/wikipedia/commons/7/70/Mehran_Model_2001_Right_Side_View_At_Lowari_Pass%2CChitral%2CKPK.jpg'),
                'label' => 'Mehran',
            ],
            [
                'slug' => 'honda-city',
                'match' => fn (string $h) => str_contains($h, 'honda') && str_contains($h, 'city'),
                'url' => $u('https://upload.wikimedia.org/wikipedia/commons/e/ee/2009_Honda_City_%28GM2_MY09%29_VTi-L_sedan_%282011-01-13%29.jpg'),
                'label' => 'Honda City',
            ],
            [
                'slug' => 'lancer',
                'match' => fn (string $h) => str_contains($h, 'lancer'),
                'url' => $u('https://upload.wikimedia.org/wikipedia/commons/e/e0/2008_Mitsubishi_Lancer_ES.jpg'),
                'label' => 'Lancer',
            ],
        ];
    }

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $sleepBetween = max(0, (int) $this->option('sleep'));

        $spaceBeforeNext = false;

        foreach (Car::query()->orderBy('id')->get() as $car) {
            $haystack = Str::lower(trim($car->car_name.' '.$car->brand));

            $rule = null;
            foreach ($this->rules as $r) {
                if ($r['match']($haystack)) {
                    $rule = $r;
                    break;
                }
            }

            if ($rule === null) {
                $this->line("Skip #{$car->id} {$car->car_name} — no keyword match");

                continue;
            }

            $this->info("Match #{$car->id} {$car->car_name} → {$rule['label']}");

            if ($dry) {
                continue;
            }

            if ($spaceBeforeNext && $sleepBetween > 0) {
                sleep($sleepBetween);
            }
            $spaceBeforeNext = true;

            try {
                $binary = null;
                $ext = 'jpg';
                $source = 'none';

                $slug = $rule['slug'];
                foreach ([database_path("car_stock_images/{$slug}.jpg"), database_path("car_stock_images/{$slug}.jpeg"), database_path("car_stock_images/{$slug}.png")] as $localPath) {
                    if (is_file($localPath) && filesize($localPath) > 500) {
                        $binary = file_get_contents($localPath) ?: null;
                        $ext = Str::lower(pathinfo($localPath, PATHINFO_EXTENSION)) ?: 'jpg';
                        $source = 'local:'.basename($localPath);
                        break;
                    }
                }

                if ($binary === null) {
                    $binary = $this->downloadFromWikimedia($rule['url']);
                    $source = 'wikimedia';
                    $ext = Str::lower(pathinfo(parse_url($rule['url'], PHP_URL_PATH) ?? '', PATHINFO_EXTENSION)) ?: 'jpg';
                }

                if (($binary === null || strlen($binary) < 500) && function_exists('imagecreatetruecolor')) {
                    $binary = $this->renderPlaceholderJpeg($car, $rule['label']);
                    $ext = 'jpg';
                    $source = 'gd-placeholder';
                    $this->warn('  Using GD placeholder (Wikimedia rate-limited or offline). Drop a file at database/car_stock_images/'.$slug.'.jpg to replace.');
                }

                if ($binary === null || strlen($binary) < 500) {
                    $this->error('  Could not obtain image (enable PHP GD or add a local stock file).');

                    continue;
                }

                if (! in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
                    $ext = 'jpg';
                }

                $relative = 'cars/import-'.$car->id.'-'.Str::random(6).'.'.$ext;

                if ($car->image && Storage::disk('public')->exists($car->image)) {
                    Storage::disk('public')->delete($car->image);
                }

                Storage::disk('public')->put($relative, $binary);

                $car->image = $relative;
                $car->save();

                $this->info("  Saved ({$source}) → storage/app/public/{$relative}");
            } catch (\Throwable $e) {
                $this->error('  '.$e->getMessage());
            }
        }

        if ($dry) {
            $this->warn('Dry run only — no files written.');
        }

        return self::SUCCESS;
    }

    private function downloadFromWikimedia(string $url): ?string
    {
        $attempts = 2;
        $delayMs = 2000;

        for ($i = 0; $i < $attempts; $i++) {
            if ($i > 0) {
                usleep($delayMs * 1000);
            }

            $response = Http::withHeaders([
                'User-Agent' => 'CarRentalApi/1.0 (educational; one-time import from Wikimedia Commons)',
            ])
                ->timeout(120)
                ->connectTimeout(30)
                ->get($url);

            if ($response->status() === 429) {
                $this->warn('  Wikimedia rate limit (429) — skipping further retries (use local files or run from another network).');
                sleep(2);

                return null;
            }

            if ($response->successful()) {
                $body = $response->body();
                if (strlen($body) > 500) {
                    return $body;
                }
            }
        }

        return null;
    }

    private function renderPlaceholderJpeg(Car $car, string $label): string
    {
        $w = 800;
        $h = 500;
        $im = imagecreatetruecolor($w, $h);
        $bg = imagecolorallocate($im, 37, 99, 235);
        $fg = imagecolorallocate($im, 255, 255, 255);
        $muted = imagecolorallocate($im, 200, 210, 245);
        imagefill($im, 0, 0, $bg);

        $line1 = $this->asciiLabel(Str::limit($label, 28, ''));
        imagestring($im, 5, 28, 36, $line1, $fg);
        $line2 = $this->asciiLabel(Str::limit(trim($car->car_name.' · '.$car->brand), 36, ''));
        imagestring($im, 4, 28, 72, $line2, $muted);
        imagestring($im, 3, 28, 240, 'Replace via Admin > Cars or database/car_stock_images/*.jpg', $muted);

        ob_start();
        imagejpeg($im, null, 90);
        $data = ob_get_clean();
        imagedestroy($im);

        return $data !== false ? $data : '';
    }

    private function asciiLabel(string $value): string
    {
        $ascii = @iconv('UTF-8', 'ASCII//TRANSLIT', $value);

        return $ascii !== false ? $ascii : $value;
    }
}
