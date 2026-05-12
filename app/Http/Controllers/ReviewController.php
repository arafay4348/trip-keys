<?php

namespace App\Http\Controllers;

use App\Models\AdminNotification;
use App\Models\Car;
use App\Models\Rental;
use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ReviewController extends Controller
{
    /**
     * List reviews for a car (newest first) + aggregate stats.
     */
    public function forCar($carId)
    {
        if (! Car::where('id', $carId)->exists()) {
            return response()->json(['message' => 'Car not found'], 404);
        }

        $reviews = Review::where('car_id', $carId)
            ->with('user:id,name')
            ->orderByDesc('id')
            ->limit(50)
            ->get();

        $avg = Review::where('car_id', $carId)->avg('rating');
        $count = Review::where('car_id', $carId)->count();

        return response()->json([
            'reviews' => $reviews,
            'average_rating' => $avg !== null ? round((float) $avg, 1) : null,
            'reviews_count' => $count,
        ]);
    }

    /**
     * Rental IDs the user has already submitted a review for.
     */
    public function reviewedRentalIds($userId)
    {
        $ids = Review::where('user_id', $userId)->pluck('rental_id');

        return response()->json(['rental_ids' => $ids]);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'user_id' => 'required|integer|exists:users,id',
            'rental_id' => 'required|integer|exists:rentals,id',
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'nullable|string|max:2000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $rental = Rental::with(['car', 'user'])->findOrFail($request->rental_id);

        if ((int) $rental->user_id !== (int) $request->user_id) {
            return response()->json(['message' => 'You can only review your own rentals.'], 403);
        }

        if ($rental->status !== 'returned') {
            return response()->json(['message' => 'You can only review trips that have been returned.'], 422);
        }

        if (Review::where('rental_id', $rental->id)->exists()) {
            return response()->json(['message' => 'This trip has already been reviewed.'], 422);
        }

        $review = Review::create([
            'rental_id' => $rental->id,
            'user_id' => $rental->user_id,
            'car_id' => $rental->car_id,
            'rating' => (int) $request->rating,
            'comment' => $request->comment,
        ]);

        $review->load('user:id,name');

        $carName = $rental->car?->car_name ?? 'A car';
        $userName = $rental->user?->name ?? 'A customer';
        AdminNotification::create([
            'type' => 'review_created',
            'title' => 'New car review',
            'body' => sprintf('%s left %d★ for %s.', $userName, $review->rating, $carName),
            'data' => [
                'review_id' => $review->id,
                'car_id' => $rental->car_id,
                'rental_id' => $rental->id,
                'rating' => $review->rating,
            ],
        ]);

        return response()->json($review, 201);
    }
}
