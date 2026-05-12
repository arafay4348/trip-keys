<?php

namespace App\Http\Controllers;

use App\Models\Car;
use App\Models\Coupon;
use App\Support\BookingPrice;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class CouponController extends Controller
{
    public function index()
    {
        return Coupon::orderByDesc('id')->get();
    }

    public function store(Request $request)
    {
        $v = Validator::make($request->all(), [
            'code' => 'required|string|max:64',
            'type' => 'required|string|in:percent,fixed',
            'value' => 'required|numeric|min:0',
            'min_days' => 'nullable|integer|min:1',
            'is_active' => 'sometimes|boolean',
            'expires_at' => 'nullable|date',
        ]);

        if ($v->fails()) {
            return response()->json(['message' => 'Validation failed', 'errors' => $v->errors()], 422);
        }

        $code = strtoupper(trim($request->code));
        if (Coupon::where('code', $code)->exists()) {
            return response()->json(['message' => 'Code already exists'], 422);
        }

        $c = Coupon::create([
            'code' => $code,
            'type' => $request->type,
            'value' => $request->value,
            'min_days' => $request->min_days,
            'is_active' => $request->boolean('is_active', true),
            'expires_at' => $request->filled('expires_at') ? $request->expires_at : null,
        ]);

        return response()->json($c, 201);
    }

    public function destroy($id)
    {
        $c = Coupon::findOrFail($id);
        $c->delete();

        return response()->json(['message' => 'Deleted']);
    }

    /**
     * Preview discount for checkout (no auth in current API).
     */
    public function validateForBooking(Request $request)
    {
        $request->validate([
            'code' => 'required|string',
            'car_id' => 'required|integer|exists:cars,id',
            'rent_date' => 'required|date',
            'return_date' => 'required|date|after_or_equal:rent_date',
        ]);

        $car = Car::findOrFail($request->car_id);
        if ($car->in_maintenance) {
            return response()->json(['valid' => false, 'message' => 'This car is not available for booking.'], 422);
        }

        $t = BookingPrice::totals($car, $request->rent_date, $request->return_date, $request->code);

        if ($t['coupon_code'] === null) {
            return response()->json([
                'valid' => false,
                'message' => 'Invalid or inapplicable coupon code.',
            ]);
        }

        return response()->json([
            'valid' => true,
            'gross' => $t['gross'],
            'discount' => $t['discount'],
            'total' => $t['total'],
            'coupon_code' => $t['coupon_code'],
        ]);
    }
}
