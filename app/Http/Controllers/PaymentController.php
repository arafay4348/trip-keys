<?php

namespace App\Http\Controllers;

use App\Models\Car;
use App\Models\Rental;
use App\Support\BookingPrice;
use Illuminate\Http\Request;
use Stripe\PaymentIntent;
use Stripe\Stripe;

class PaymentController extends Controller
{
    public function rentalIntent(Request $request)
    {
        $secret = config('services.stripe.secret');
        if (!$secret) {
            return response()->json(['message' => 'Stripe is not configured (set STRIPE_SECRET in .env).'], 503);
        }

        $request->validate([
            'user_id' => 'required|integer',
            'car_id' => 'required|integer',
            'rent_date' => 'required|date',
            'return_date' => 'required|date|after_or_equal:rent_date',
            'coupon_code' => 'nullable|string|max:64',
        ]);

        if ($this->overlapsBooked((int) $request->car_id, $request->rent_date, $request->return_date)) {
            return response()->json(['message' => 'Those dates overlap an active booking for this car.'], 422);
        }

        $car = Car::findOrFail($request->car_id);
        if ($car->in_maintenance) {
            return response()->json(['message' => 'This car is off fleet for maintenance.'], 422);
        }

        $pricing = BookingPrice::totals($car, $request->rent_date, $request->return_date, $request->coupon_code);
        $total = $pricing['total'];
        $amountMinor = (int) round($total * 100);

        Stripe::setApiKey($secret);

        $intent = PaymentIntent::create([
            'amount' => max($amountMinor, 100),
            'currency' => 'pkr',
            'metadata' => [
                'user_id' => (string) $request->user_id,
                'car_id' => (string) $request->car_id,
                'rent_date' => $request->rent_date,
                'return_date' => $request->return_date,
                'total_pkr' => (string) $total,
                'gross_pkr' => (string) $pricing['gross'],
                'discount_pkr' => (string) $pricing['discount'],
                'coupon_code' => $pricing['coupon_code'] ?? '',
            ],
            'automatic_payment_methods' => ['enabled' => true],
        ]);

        return response()->json([
            'clientSecret' => $intent->client_secret,
            'amount' => $total,
            'gross' => $pricing['gross'],
            'discount' => $pricing['discount'],
            'currency' => 'pkr',
            'paymentIntentId' => $intent->id,
        ]);
    }

    private function inclusiveDays(string $start, string $end): int
    {
        $s = strtotime($start);
        $e = strtotime($end);

        return (int) (($e - $s) / 86400) + 1;
    }

    private function overlapsBooked(int $carId, string $rentDate, string $returnDate): bool
    {
        $rs = strtotime($rentDate);
        $re = strtotime($returnDate);
        $rows = Rental::where('car_id', $carId)->where('status', 'rented')->get(['rent_date', 'return_date']);
        foreach ($rows as $r) {
            $bs = strtotime($r->rent_date);
            $be = strtotime($r->return_date);
            if ($rs <= $be && $bs <= $re) {
                return true;
            }
        }

        return false;
    }
}
