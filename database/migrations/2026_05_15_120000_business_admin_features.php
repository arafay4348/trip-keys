<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cars', function (Blueprint $table) {
            $table->boolean('in_maintenance')->default(false)->after('image');
        });

        Schema::create('coupons', function (Blueprint $table) {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('type', 16); // percent | fixed
            $table->decimal('value', 12, 2);
            $table->unsignedSmallInteger('min_days')->nullable();
            $table->boolean('is_active')->default(true);
            $table->date('expires_at')->nullable();
            $table->timestamps();
        });

        Schema::table('rentals', function (Blueprint $table) {
            $table->string('coupon_code', 64)->nullable()->after('stripe_payment_intent_id');
            $table->decimal('discount_amount', 12, 2)->default(0)->after('coupon_code');
        });
    }

    public function down(): void
    {
        Schema::table('rentals', function (Blueprint $table) {
            $table->dropColumn(['coupon_code', 'discount_amount']);
        });
        Schema::dropIfExists('coupons');
        Schema::table('cars', function (Blueprint $table) {
            $table->dropColumn('in_maintenance');
        });
    }
};
