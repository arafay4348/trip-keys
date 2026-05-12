<?php

namespace App\Http\Controllers;

use App\Models\Rental;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminExportController extends Controller
{
    /**
     * CSV export of rentals (optional date filter on created_at).
     */
    public function rentalsCsv(Request $request): StreamedResponse
    {
        $from = $request->query('from');
        $to = $request->query('to');

        $filename = 'rentals-export-'.now()->format('Y-m-d-His').'.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ];

        return response()->stream(function () use ($from, $to) {
            $out = fopen('php://output', 'w');
            fprintf($out, chr(0xEF).chr(0xBB).chr(0xBF));
            fputcsv($out, [
                'id',
                'user_id',
                'user_name',
                'car_id',
                'car_name',
                'rent_date',
                'return_date',
                'status',
                'payment_method',
                'payment_status',
                'total_amount',
                'discount_amount',
                'coupon_code',
                'created_at',
            ]);

            $q = Rental::with(['car', 'user'])->orderBy('id');
            if ($from) {
                $q->whereDate('created_at', '>=', $from);
            }
            if ($to) {
                $q->whereDate('created_at', '<=', $to);
            }

            foreach ($q->cursor() as $r) {
                fputcsv($out, [
                    $r->id,
                    $r->user_id,
                    $r->user?->name ?? '',
                    $r->car_id,
                    $r->car?->car_name ?? '',
                    $r->rent_date,
                    $r->return_date,
                    $r->status,
                    $r->payment_method ?? '',
                    $r->payment_status ?? '',
                    $r->total_amount,
                    $r->discount_amount ?? 0,
                    $r->coupon_code ?? '',
                    $r->created_at,
                ]);
            }
            fclose($out);
        }, 200, $headers);
    }

    /**
     * Revenue summary by returned rentals (same logic as admin stats, optional date filter).
     */
    public function revenueSummary(Request $request)
    {
        $from = $request->query('from');
        $to = $request->query('to');

        $q = Rental::where('status', 'returned')->with('car');
        if ($from) {
            $q->whereDate('return_date', '>=', $from);
        }
        if ($to) {
            $q->whereDate('return_date', '<=', $to);
        }

        $rows = (clone $q)->get();
        $total = 0.0;
        foreach ($rows as $r) {
            $car = $r->car ?? \App\Models\Car::find($r->car_id);
            if ($car) {
                $days = (strtotime($r->return_date) - strtotime($r->rent_date)) / 86400 + 1;
                $total += $days * (float) $car->price_per_day;
            }
        }

        return response()->json([
            'estimated_revenue_pkr' => round($total, 2),
            'returned_rentals_count' => $rows->count(),
            'note' => 'Estimated from car daily rate × days (not stored totals).',
        ]);
    }
}
