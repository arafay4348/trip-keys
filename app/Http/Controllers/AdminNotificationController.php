<?php

namespace App\Http\Controllers;

use App\Models\AdminNotification;
use Illuminate\Http\Request;

class AdminNotificationController extends Controller
{
    public function index()
    {
        return AdminNotification::orderByDesc('id')->limit(100)->get();
    }

    public function unreadCount()
    {
        $n = AdminNotification::whereNull('read_at')->count();

        return response()->json(['count' => $n]);
    }

    public function markRead($id)
    {
        $n = AdminNotification::findOrFail($id);
        $n->read_at = now();
        $n->save();

        return response()->json(['message' => 'ok']);
    }

    public function markAllRead()
    {
        AdminNotification::whereNull('read_at')->update(['read_at' => now()]);

        return response()->json(['message' => 'ok']);
    }
}
