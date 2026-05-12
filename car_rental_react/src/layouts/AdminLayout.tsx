import { useCallback, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { TripKeysBrandLogo } from '../components/TripKeysBrandLogo'
import type { AdminNotificationRow } from '../types'
import { btnGhostSm, headerBar, navLinkClass, shellBg, themeToggle } from '../ui/styles'

export function AdminLayout() {
  const { logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const [unread, setUnread] = useState(0)
  const [panelOpen, setPanelOpen] = useState(false)
  const [items, setItems] = useState<AdminNotificationRow[]>([])
  const panelRef = useRef<HTMLDivElement | null>(null)

  const refreshUnread = useCallback(async () => {
    try {
      const { data } = await api.get<{ count: number }>('/admin/notifications/unread-count')
      setUnread(data.count ?? 0)
    } catch {
      /* ignore */
    }
  }, [])

  const loadList = useCallback(async () => {
    try {
      const { data } = await api.get<AdminNotificationRow[]>('/admin/notifications')
      setItems(data ?? [])
    } catch {
      setItems([])
    }
  }, [])

  useEffect(() => {
    void refreshUnread()
    const t = window.setInterval(() => void refreshUnread(), 25000)
    return () => window.clearInterval(t)
  }, [refreshUnread])

  useEffect(() => {
    if (!panelOpen) return
    void loadList()
  }, [loadList, panelOpen])

  useEffect(() => {
    if (!panelOpen) return
    function onDoc(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setPanelOpen(false)
      }
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [panelOpen])

  async function markRead(id: number) {
    try {
      await api.put(`/admin/notifications/${id}/read`, {})
      void loadList()
      void refreshUnread()
    } catch {
      /* ignore */
    }
  }

  async function markAllRead() {
    try {
      await api.post('/admin/notifications/read-all', {})
      void loadList()
      void refreshUnread()
    } catch {
      /* ignore */
    }
  }

  return (
    <div className={shellBg}>
      <header className={headerBar}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5">
          <div className="flex min-w-0 max-w-[55%] items-center gap-3 sm:max-w-none">
            <span className="flex shrink-0 items-center rounded-xl px-1 py-0.5 ring-1 ring-neutral-200/60 dark:ring-neutral-600/60">
              <TripKeysBrandLogo variant="header" className="max-h-8 max-w-[min(100%,11rem)] sm:max-w-[13rem]" />
            </span>
            <div className="min-w-0">
              <span className="block text-lg font-semibold tracking-tight text-neutral-900 dark:text-white">Admin</span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">Fleet & bookings</span>
            </div>
          </div>
          <nav className="order-3 flex w-full flex-wrap items-center gap-1 sm:order-none sm:w-auto">
            <NavLink to="/admin" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/admin/cars" className={navLinkClass}>
              Cars
            </NavLink>
            <NavLink to="/admin/users" className={navLinkClass}>
              Users
            </NavLink>
            <NavLink to="/admin/rentals" className={navLinkClass}>
              Rentals
            </NavLink>
            <NavLink to="/admin/availability" className={navLinkClass}>
              Availability
            </NavLink>
            <NavLink to="/admin/coupons" className={navLinkClass}>
              Coupons
            </NavLink>
            <NavLink to="/admin/stats" className={navLinkClass}>
              Stats
            </NavLink>
          </nav>
          <div ref={panelRef} className="relative flex items-center gap-2">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => {
                setPanelOpen((o) => !o)
                void refreshUnread()
              }}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 shadow-sm hover:bg-neutral-50 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
            >
              <span className="sr-only">Notifications</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
              {unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </button>
            {panelOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-[min(100vw-2rem,22rem)] rounded-xl border border-neutral-200 bg-white shadow-xl dark:border-neutral-600 dark:bg-neutral-900">
                <div className="flex items-center justify-between border-b border-neutral-100 px-3 py-2 dark:border-neutral-800">
                  <span className="text-sm font-semibold text-neutral-900 dark:text-white">Notifications</span>
                  <button type="button" onClick={() => void markAllRead()} className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400">
                    Mark all read
                  </button>
                </div>
                <ul className="max-h-80 overflow-y-auto py-1">
                  {items.length === 0 && (
                    <li className="px-3 py-6 text-center text-sm text-neutral-500">No notifications yet.</li>
                  )}
                  {items.map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => void markRead(n.id)}
                        className={`w-full px-3 py-2.5 text-left text-sm transition hover:bg-neutral-50 dark:hover:bg-neutral-800/80 ${
                          n.read_at ? 'opacity-70' : 'bg-neutral-100/90 dark:bg-neutral-800/90'
                        }`}
                      >
                        <p className="font-medium text-neutral-900 dark:text-white">{n.title}</p>
                        {n.body && <p className="mt-0.5 line-clamp-2 text-xs text-neutral-600 dark:text-neutral-400">{n.body}</p>}
                        <p className="mt-1 text-[10px] uppercase tracking-wide text-neutral-400">
                          {new Date(n.created_at).toLocaleString()}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <button type="button" onClick={toggle} className={themeToggle}>
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
            <button
              type="button"
              onClick={() => {
                logout()
                navigate('/login', { replace: true })
              }}
              className={btnGhostSm}
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
