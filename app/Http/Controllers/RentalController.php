<?php

namespace App\Http\Controllers;

use App\Models\AdminNotification;
use App\Models\Car;
use App\Models\Rental;
use App\Support\BookingPrice;
use Illuminate\Http\Request;
use Stripe\PaymentIntent;
use Stripe\Stripe;

class RentalController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'user_id' => 'required|integer',
            'car_id' => 'required|integer',
            'rent_date' => 'required|date',
            'return_date' => 'required|date|after_or_equal:rent_date',
            'payment_method' => 'required|string|in:cash_on_delivery,card',
            'stripe_payment_intent_id' => 'nullable|string|required_if:payment_method,card',
            'coupon_code' => 'nullable|string|max:64',
        ]);

        $car = Car::findOrFail($request->car_id);
        if ($car->in_maintenance) {
            return response()->json(['message' => 'This car is off fleet for maintenance.'], 422);
        }

        if ($this->overlapsBooked((int) $request->car_id, $request->rent_date, $request->return_date, null)) {
            return response()->json(['message' => 'This car is already booked for part of those dates.'], 422);
        }

        $pricing = BookingPrice::totals($car, $request->rent_date, $request->return_date, $request->coupon_code);
        $total = $pricing['total'];
        $discountAmount = $pricing['discount'];
        $appliedCoupon = $pricing['coupon_code'];

        $paymentStatus = 'pending_cod';
        $stripeId = null;

        if ($request->payment_method === 'card') {
            $secret = config('services.stripe.secret');
            if (!$secret) {
                return response()->json(['message' => 'Stripe is not configured.'], 503);
            }
            Stripe::setApiKey($secret);
            $intent = PaymentIntent::retrieve($request->stripe_payment_intent_id);
            if ($intent->status !== 'succeeded') {
                return response()->json(['message' => 'Payment has not completed yet.'], 422);
            }
            $meta = $intent->metadata;
            if (
                (string) $meta->car_id !== (string) $request->car_id
                || (string) $meta->user_id !== (string) $request->user_id
                || (string) $meta->rent_date !== (string) $request->rent_date
                || (string) $meta->return_date !== (string) $request->return_date
            ) {
                return response()->json(['message' => 'Payment does not match this booking.'], 422);
            }
            $expectedMinor = (int) round($total * 100);
            if ((int) $intent->amount !== $expectedMinor && abs((int) $intent->amount - $expectedMinor) > 1) {
                return response()->json(['message' => 'Payment amount does not match rental total.'], 422);
            }
            $metaTotal = isset($meta->total_pkr) ? (float) $meta->total_pkr : null;
            if ($metaTotal !== null && abs($metaTotal - $total) > 0.02) {
                return response()->json(['message' => 'Payment total mismatch.'], 422);
            }
            if (Rental::where('stripe_payment_intent_id', $intent->id)->exists()) {
                return response()->json(['message' => 'This payment was already used for a booking.'], 422);
            }
            $paymentStatus = 'paid';
            $stripeId = $intent->id;
        }

        $rental = Rental::create([
            'user_id' => $request->user_id,
            'car_id' => $request->car_id,
            'rent_date' => $request->rent_date,
            'return_date' => $request->return_date,
            'status' => 'rented',
            'payment_method' => $request->payment_method,
            'payment_status' => $paymentStatus,
            'total_amount' => $total,
            'stripe_payment_intent_id' => $stripeId,
            'coupon_code' => $appliedCoupon,
            'discount_amount' => $discountAmount,
        ]);

        $rental->load(['car', 'user']);
        $this->notifyRentalCreated($rental);

        return response()->json($rental);
    }

    public function show($id)
    {
        $r = Rental::with(['car', 'user'])->find($id);
        if (!$r) {
            return response()->json(['message' => 'Not found'], 404);
        }

        return response()->json($r);
    }

    public function bookedRanges($carId)
    {
        $rows = Rental::where('car_id', $carId)
            ->where('status', 'rented')
            ->orderBy('rent_date')
            ->get(['id', 'rent_date', 'return_date']);

        return response()->json([
            'ranges' => $rows->map(fn ($r) => [
                'id' => $r->id,
                'rent_date' => $r->rent_date,
                'return_date' => $r->return_date,
            ]),
        ]);
    }

    public function index()
    {
        return Rental::with(['car', 'user'])->orderByDesc('id')->get();
    }

    public function returnCar($id)
    {
        $rental = Rental::with(['car', 'user'])->find($id);

        if (!$rental) {
            return response()->json(['message' => 'Not found'], 404);
        }

        $rental->status = 'returned';
        $rental->save();

        $this->notify('rental_returned', 'Rental returned', sprintf(
            '%s returned %s (%s – %s).',
            $rental->user?->name ?? 'User',
            $rental->car?->car_name ?? 'Car',
            $rental->rent_date,
            $rental->return_date
        ), ['rental_id' => $rental->id, 'user_id' => $rental->user_id]);

        return response()->json(['message' => 'Returned']);
    }

    public function cancel($id)
    {
        $rental = Rental::with(['car', 'user'])->find($id);

        if (!$rental) {
            return response()->json(['message' => 'Not found'], 404);
        }

        $rental->status = 'cancelled';
        $rental->save();

        $this->notify('rental_cancelled', 'Booking cancelled', sprintf(
            '%s cancelled %s (%s – %s).',
            $rental->user?->name ?? 'User',
            $rental->car?->car_name ?? 'Car',
            $rental->rent_date,
            $rental->return_date
        ), ['rental_id' => $rental->id, 'user_id' => $rental->user_id]);

        return response()->json(['message' => 'Cancelled']);
    }

    public function markCodPaid($id)
    {
        $rental = Rental::with(['car', 'user'])->findOrFail($id);
        if ($rental->payment_method !== 'cash_on_delivery') {
            return response()->json(['message' => 'Only cash on delivery bookings can be marked paid here.'], 422);
        }
        if ($rental->payment_status === 'paid') {
            return response()->json(['message' => 'Already recorded as paid.'], 422);
        }
        $rental->payment_status = 'paid';
        $rental->save();
        $this->notify('cod_marked_paid', 'COD payment received', sprintf(
            '%s — PKR %s marked paid for rental #%d (%s).',
            $rental->user?->name ?? 'User',
            $rental->total_amount ?? '—',
            $rental->id,
            $rental->car?->car_name ?? 'Car'
        ), ['rental_id' => $rental->id]);

        return response()->json($rental->fresh(['car', 'user']));
    }

    public function availabilityOverview()
    {
        $cars = Car::query()
            ->orderBy('car_name')
            ->orderBy('brand')
            ->get(['id', 'car_name', 'brand', 'in_maintenance', 'price_per_day']);

        $out = [];
        foreach ($cars as $car) {
            $bookings = Rental::where('car_id', $car->id)
                ->whereIn('status', ['rented', 'returned'])
                ->with('user:id,name')
                ->orderBy('rent_date')
                ->get(['id', 'user_id', 'status', 'rent_date', 'return_date']);
            $out[] = [
                'car' => $car,
                'bookings' => $bookings,
            ];
        }

        return response()->json($out);
    }

    public function totalSpending($userId)
    {
        $rentals = Rental::where('user_id', $userId)
            ->where('status', 'returned')
            ->get();

        $total = 0;

        foreach ($rentals as $r) {
            $car = Car::find($r->car_id);

            if ($car) {
                $days = (strtotime($r->return_date) - strtotime($r->rent_date)) / 86400 + 1;
                $total += $days * $car->price_per_day;
            }
        }

        return response()->json([
            'total_spending' => $total,
        ]);
    }

    private function overlapsBooked(int $carId, string $rentDate, string $returnDate, ?int $exceptRentalId): bool
    {
        $rs = strtotime($rentDate);
        $re = strtotime($returnDate);
        $q = Rental::where('car_id', $carId)->where('status', 'rented');
        if ($exceptRentalId) {
            $q->where('id', '!=', $exceptRentalId);
        }
        foreach ($q->get(['rent_date', 'return_date']) as $r) {
            $bs = strtotime($r->rent_date);
            $be = strtotime($r->return_date);
            if ($rs <= $be && $bs <= $re) {
                return true;
            }
        }

        return false;
    }

    private function inclusiveDays(string $start, string $end): int
    {
        return (int) ((strtotime($end) - strtotime($start)) / 86400) + 1;
    }

    private function notifyRentalCreated(Rental $rental): void
    {
        $u = $rental->user?->name ?? 'User';
        $c = $rental->car?->car_name ?? 'Car';
        $pay = $rental->payment_method === 'card' ? 'Paid online' : 'Cash on delivery (to be paid)';
        $this->notify('rental_created', 'New rental', sprintf(
            '%s booked %s from %s to %s. %s · PKR %s',
            $u,
            $c,
            $rental->rent_date,
            $rental->return_date,
            $pay,
            $rental->total_amount ?? '—'
        ), ['rental_id' => $rental->id, 'user_id' => $rental->user_id, 'car_id' => $rental->car_id]);
    }

    private function notify(string $type, string $title, string $body, array $data): void
    {
        AdminNotification::create([
            'type' => $type,
            'title' => $title,
            'body' => $body,
            'data' => $data,
        ]);
    }
}
