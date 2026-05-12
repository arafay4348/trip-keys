<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Car extends Model
{
    use HasFactory;

    protected $fillable = [
        'car_name',
        'brand',
        'price_per_day',
        'image',
        'in_maintenance',
    ];

    protected $casts = [
        'in_maintenance' => 'boolean',
    ];

    public function reviews()
    {
        return $this->hasMany(Review::class);
    }
}