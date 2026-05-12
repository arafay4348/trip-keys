<?php

namespace App\Http\Controllers;

use App\Models\Car;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;

class CarController extends Controller
{
    ////////////////////////////////// GET ALL CARS //////////////////////////////////
    public function index()
    {
        $cars = Car::withCount('reviews')
            ->withAvg('reviews', 'rating')
            ->orderBy('car_name')
            ->orderBy('brand')
            ->get();

        return response()->json($cars->map(function (Car $car) {
            $out = $car->toArray();
            $out['reviews_count'] = (int) ($car->reviews_count ?? 0);
            $out['average_rating'] = $car->reviews_avg_rating !== null
                ? round((float) $car->reviews_avg_rating, 1)
                : null;
            unset($out['reviews_avg_rating']);

            return $out;
        }));
    }

    ////////////////////////////////// ADD CAR //////////////////////////////////
    public function store(Request $request)
    {
        ////////////////////////////////// VALIDATION //////////////////////////////////
        $validator = Validator::make($request->all(), [
            'car_name' => 'required|string|max:255',
            'brand' => 'required|string|max:255',
            'price_per_day' => 'required|numeric',
            'image' => 'nullable|image|mimes:jpg,jpeg,png|max:2048',
            'in_maintenance' => 'sometimes|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        ////////////////////////////////// IMAGE UPLOAD //////////////////////////////////
        $imagePath = null;

        if ($request->hasFile('image')) {
            // store inside storage/app/public/cars
            $imagePath = $request->file('image')->store('cars', 'public');
        }

        ////////////////////////////////// CREATE CAR //////////////////////////////////
        $car = Car::create([
            'car_name' => $request->car_name,
            'brand' => $request->brand,
            'price_per_day' => $request->price_per_day,
            'image' => $imagePath,
            'in_maintenance' => $request->boolean('in_maintenance', false),
        ]);

        return response()->json([
            'message' => 'Car added successfully',
            'car' => $car
        ]);
    }

    ////////////////////////////////// UPDATE CAR //////////////////////////////////
    public function update(Request $request, $id)
    {
        $car = Car::find($id);

        if (!$car) {
            return response()->json(['message' => 'Not found'], 404);
        }

        ////////////////////////////////// VALIDATION //////////////////////////////////
        $validator = Validator::make($request->all(), [
            'car_name' => 'required|string|max:255',
            'brand' => 'required|string|max:255',
            'price_per_day' => 'required|numeric',
            'image' => 'nullable|image|mimes:jpg,jpeg,png|max:2048',
            'in_maintenance' => 'sometimes|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        ////////////////////////////////// IMAGE UPDATE //////////////////////////////////
        if ($request->hasFile('image')) {

            // delete old image (important)
            if ($car->image && Storage::disk('public')->exists($car->image)) {
                Storage::disk('public')->delete($car->image);
            }

            // upload new image
            $car->image = $request->file('image')->store('cars', 'public');
        }

        ////////////////////////////////// UPDATE DATA //////////////////////////////////
        $car->car_name = $request->car_name;
        $car->brand = $request->brand;
        $car->price_per_day = $request->price_per_day;
        $car->in_maintenance = $request->boolean('in_maintenance', $car->in_maintenance);

        $car->save();

        return response()->json([
            'message' => 'Car updated successfully',
            'car' => $car
        ]);
    }

    ////////////////////////////////// DELETE CAR //////////////////////////////////
    public function destroy($id)
    {
        $car = Car::find($id);

        if (!$car) {
            return response()->json(['message' => 'Not found'], 404);
        }

        ////////////////////////////////// DELETE IMAGE //////////////////////////////////
        if ($car->image && Storage::disk('public')->exists($car->image)) {
            Storage::disk('public')->delete($car->image);
        }

        ////////////////////////////////// DELETE CAR //////////////////////////////////
        $car->delete();

        return response()->json([
            'message' => 'Car deleted successfully'
        ]);
    }
}