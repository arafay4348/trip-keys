<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Rental extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'car_id',
        'rent_date',
        'return_date',
        'status',
        'payment_method',
        'payment_status',
        'total_amount',
        'stripe_payment_intent_id',
        'coupon_code',
        'discount_amount',
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
        'discount_amount' => 'decimal:2',
    ];

    ////////////////////////////////// RELATIONSHIP: USER //////////////////////////////////
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    ////////////////////////////////// RELATIONSHIP: CAR //////////////////////////////////
    public function car()
    {
        return $this->belongsTo(Car::class);
    }

    public function review()
    {
        return $this->hasOne(Review::class);
    }
}