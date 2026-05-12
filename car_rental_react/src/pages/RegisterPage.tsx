import { useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useTheme } from '../context/ThemeContext'
import { TripKeysBrandLogo } from '../components/TripKeysBrandLogo'
import {
  authCard,
  btnPrimary,
  errorBox,
  input,
  linkAccent,
  themeToggleOnHero,
} from '../ui/styles'

export function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  const { theme, toggle } = useTheme()

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await api.post('/register', {
        name,
        email,
        username: username || undefined,
        password,
      })
      navigate('/login', { replace: true })
    } catch (ex: unknown) {
      let message = 'Could not register. Check your details or try a different email.'
      if (axios.isAxiosError(ex) && ex.response?.status === 422) {
        const data = ex.response.data as { errors?: Record<string, string[]>; message?: string }
        if (data.errors) {
          const first = Object.values(data.errors).flat()[0]
          if (first) message = first
        } else if (data.message) {
          message = data.message
        }
      }
      setError(message)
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
            Create account
          </h1>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Join to browse vehicles and book trips.</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <input
            required
            placeholder="Full name"
            className={input}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            required
            type="email"
            placeholder="Email"
            className={input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            placeholder="Username (optional)"
            className={input}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <input
            required
            type="password"
            placeholder="Password"
            className={input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p className={errorBox}>{error}</p>}
          <button type="submit" disabled={loading} className={btnPrimary}>
            {loading ? 'Please wait…' : 'Register'}
          </button>
        </form>
        <p className="mt-8 text-center text-sm text-neutral-600 dark:text-neutral-400">
          <Link to="/login" className={linkAccent}>
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
