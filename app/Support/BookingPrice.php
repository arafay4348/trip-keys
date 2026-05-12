<?php

namespace App\Support;

use App\Models\Car;
use App\Models\Coupon;
use Illuminate\Support\Carbon;

class BookingPrice
{
    public static function inclusiveDays(string $start, string $end): int
    {
        return (int) ((strtotime($end) - strtotime($start)) / 86400) + 1;
    }

    public static function gross(Car $car, string $rentDate, string $returnDate): float
    {
        $days = self::inclusiveDays($rentDate, $returnDate);

        return round($days * (float) $car->price_per_day, 2);
    }

    /**
     * @return array{gross: float, discount: float, total: float, coupon_code: ?string}
     */
    public static function totals(Car $car, string $rentDate, string $returnDate, ?string $couponCode): array
    {
        $gross = self::gross($car, $rentDate, $returnDate);
        $discount = 0.0;
        $applied = null;

        if ($couponCode) {
            $code = strtoupper(trim($couponCode));
            $c = Coupon::where('code', $code)->where('is_active', true)->first();
            if ($c && ($c->expires_at === null || ! Carbon::today()->gt(Carbon::parse($c->expires_at)->startOfDay()))) {
                $days = self::inclusiveDays($rentDate, $returnDate);
                if ($c->min_days === null || $days >= (int) $c->min_days) {
                    if ($c->type === 'percent') {
                        $discount = round($gross * ((float) $c->value / 100), 2);
                    } elseif ($c->type === 'fixed') {
                        $discount = min((float) $c->value, $gross);
                    }
                    $applied = $c->code;
                }
            }
        }

        $total = round(max(0, $gross - $discount), 2);

        return [
            'gross' => $gross,
            'discount' => round($discount, 2),
            'total' => $total,
            'coupon_code' => $applied,
        ];
    }
}
