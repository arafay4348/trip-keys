import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AdminLayout } from './layouts/AdminLayout'
import { UserLayout } from './layouts/UserLayout'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { AdminCarsPage } from './pages/admin/AdminCarsPage'
import { AdminUsersPage } from './pages/admin/AdminUsersPage'
import { AdminUserHistoryPage } from './pages/admin/AdminUserHistoryPage'
import { AdminRentalsPage } from './pages/admin/AdminRentalsPage'
import { AdminStatsPage } from './pages/admin/AdminStatsPage'
import { AdminCouponsPage } from './pages/admin/AdminCouponsPage'
import { AdminAvailabilityPage } from './pages/admin/AdminAvailabilityPage'
import { UserCarsPage } from './pages/user/UserCarsPage'
import { UserProfilePage } from './pages/user/UserProfilePage'
import { UserMyRentalsPage } from './pages/user/UserMyRentalsPage'
import { CheckoutPage } from './pages/user/CheckoutPage'
import { ReceiptPage } from './pages/user/ReceiptPage'

function RootRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'admin') return <Navigate to="/admin" replace />
  return <Navigate to="/app/cars" replace />
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute guard="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="cars" element={<AdminCarsPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="users/:id/history" element={<AdminUserHistoryPage />} />
          <Route path="rentals" element={<AdminRentalsPage />} />
          <Route path="stats" element={<AdminStatsPage />} />
          <Route path="coupons" element={<AdminCouponsPage />} />
          <Route path="availability" element={<AdminAvailabilityPage />} />
        </Route>

        <Route
          path="/app"
          element={
            <ProtectedRoute guard="user">
              <UserLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="cars" replace />} />
          <Route path="cars" element={<UserCarsPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="receipts/:id" element={<ReceiptPage />} />
          <Route path="profile" element={<UserProfilePage />} />
          <Route path="rentals" element={<UserMyRentalsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ThemeProvider>
  )
}
