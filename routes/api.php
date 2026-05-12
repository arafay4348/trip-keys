<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AdminExportController;
use App\Http\Controllers\AdminNotificationController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CarController;
use App\Http\Controllers\CouponController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\RentalController;
use App\Http\Controllers\ReviewController;
use App\Models\User;

// AUTH
Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);
Route::match(['put', 'post'], '/user/{id}', [AuthController::class, 'updateProfile']);

// CARS
Route::get('/cars', [CarController::class, 'index']);
Route::get('/cars/{carId}/booked-ranges', [RentalController::class, 'bookedRanges']);
Route::get('/cars/{carId}/reviews', [ReviewController::class, 'forCar']);
Route::post('/cars', [CarController::class, 'store']);
Route::post('/cars/{id}', [CarController::class, 'update']);
Route::delete('/cars/{id}', [CarController::class, 'destroy']);

// PAYMENTS (Stripe)
Route::post('/payments/rental-intent', [PaymentController::class, 'rentalIntent']);

// RENTALS
Route::post('/rentals', [RentalController::class, 'store']);
Route::get('/rentals', [RentalController::class, 'index']);
Route::get('/rentals/{id}', [RentalController::class, 'show']);
Route::put('/rentals/{id}/return', [RentalController::class, 'returnCar']);
Route::put('/rentals/{id}/mark-cod-paid', [RentalController::class, 'markCodPaid']);
Route::delete('/rentals/{id}/cancel', [RentalController::class, 'cancel']);

Route::post('/reviews', [ReviewController::class, 'store']);

// ADMIN NOTIFICATIONS
Route::get('/admin/notifications', [AdminNotificationController::class, 'index']);
Route::get('/admin/notifications/unread-count', [AdminNotificationController::class, 'unreadCount']);
Route::put('/admin/notifications/{id}/read', [AdminNotificationController::class, 'markRead']);
Route::post('/admin/notifications/read-all', [AdminNotificationController::class, 'markAllRead']);

Route::get('/admin/availability', [RentalController::class, 'availabilityOverview']);
Route::get('/admin/export/rentals', [AdminExportController::class, 'rentalsCsv']);
Route::get('/admin/export/revenue-summary', [AdminExportController::class, 'revenueSummary']);

Route::get('/coupons', [CouponController::class, 'index']);
Route::post('/coupons', [CouponController::class, 'store']);
Route::delete('/coupons/{id}', [CouponController::class, 'destroy']);
Route::post('/coupons/validate', [CouponController::class, 'validateForBooking']);

// SPENDING
Route::get('/spending/{userId}', [RentalController::class, 'totalSpending']);

Route::get('/cars/{id}', function ($id) {
    return \App\Models\Car::find($id);
});

Route::get('/users', function () {
    return User::all();
});

Route::delete('/users/{id}', function ($id) {
    $user = User::find($id);
    if (!$user) {
        return response()->json(['message' => 'Not found'], 404);
    }

    $user->delete();

    return response()->json(['message' => 'Deleted']);
});

Route::put('/users/{id}/role', function ($id) {
    $user = User::find($id);
    if (!$user) {
        return response()->json(['message' => 'Not found'], 404);
    }

    $user->role = request('role');
    $user->save();

    return response()->json(['message' => 'Role updated']);
});

Route::get('/users/{id}/history', function ($id) {
    return \App\Models\Rental::with('car')
        ->where('user_id', $id)
        ->get();
});

Route::get('/users/{userId}/reviewed-rental-ids', [ReviewController::class, 'reviewedRentalIds']);

Route::get('/admin/stats', function () {

    $totalUsers = \App\Models\User::count();
    $totalCars = \App\Models\Car::count();
    $activeRentals = \App\Models\Rental::where('status', 'rented')->count();

    $rentals = \App\Models\Rental::where('status', 'returned')->get();

    $revenue = 0;

    foreach ($rentals as $r) {
        $car = \App\Models\Car::find($r->car_id);

        if ($car) {
            $days = (strtotime($r->return_date) - strtotime($r->rent_date)) / 86400 + 1;
            $revenue += $days * $car->price_per_day;
        }
    }

    return response()->json([
        'total_users' => $totalUsers,
        'total_cars' => $totalCars,
        'active_rentals' => $activeRentals,
        'revenue' => $revenue,
    ]);
});
