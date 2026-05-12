import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import type { User } from '../types'
import { TripKeysBrandLogo } from '../components/TripKeysBrandLogo'
import {
  authCard,
  btnPrimary,
  errorBox,
  input,
  label,
  linkAccent,
  themeToggleOnHero,
} from '../ui/styles'

export function LoginPage() {
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { login: saveUser } = useAuth()
  const navigate = useNavigate()
  const { theme, toggle } = useTheme()

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const { data } = await api.post<{ user: User; role?: string }>('/login', {
        login: login.trim(),
        password: password.trim(),
      })
      if (data.user) {
        saveUser(data.user)
        if (data.user.role === 'admin') navigate('/admin', { replace: true })
        else navigate('/app/cars', { replace: true })
      } else {
        setError('Login failed')
      }
    } catch {
      setError('Invalid credentials or server error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-950 px-4 py-12">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        aria-hidden
        style={{
          backgroundImage:
            'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(45, 212, 191, 0.35), transparent), radial-gradient(ellipse 60% 40% at 100% 0%, rgba(16, 185, 129, 0.2), transparent)',
        }}
      />
      <button type="button" onClick={toggle} className={`absolute right-4 top-4 z-10 ${themeToggleOnHero}`}>
        {theme === 'dark' ? 'Light mode' : 'Dark mode'}
      </button>

      <div className={`relative z-[1] ${authCard}`}>
        <div className="mb-8 text-center">
          <div className="mx-auto flex justify-center px-2 py-1">
            <TripKeysBrandLogo variant="hero" decorative className="max-w-[min(100%,22rem)]" />
          </div>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Car rental</p>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Sign in to manage bookings and your fleet.</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <label htmlFor="login-email" className={label}>
              Email or username
            </label>
            <input
              id="login-email"
              className={input}
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoComplete="username"
              required
            />
          </div>
          <div>
            <label htmlFor="login-password" className={label}>
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className={input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {error && <p className={errorBox}>{error}</p>}

          <button type="submit" disabled={loading} className={btnPrimary}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-neutral-600 dark:text-neutral-400">
          No account?{' '}
          <Link to="/register" className={linkAccent}>
            Create one
          </Link>
        </p>
      </div>
    </div>
  )
}
