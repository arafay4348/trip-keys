<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('rentals', function (Blueprint $table) {
            $table->string('payment_method', 32)->nullable()->after('status');
            $table->string('payment_status', 32)->default('paid')->after('payment_method');
            $table->decimal('total_amount', 12, 2)->nullable()->after('payment_status');
            $table->string('stripe_payment_intent_id', 191)->nullable()->unique()->after('total_amount');
        });
    }

    public function down(): void
    {
        Schema::table('rentals', function (Blueprint $table) {
            $table->dropColumn([
                'payment_method',
                'payment_status',
                'total_amount',
                'stripe_payment_intent_id',
            ]);
        });
    }
};
