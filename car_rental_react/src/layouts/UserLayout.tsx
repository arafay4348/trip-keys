import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { TripKeysBrandLogo } from '../components/TripKeysBrandLogo'
import { btnGhostSm, headerBar, navLinkClass, shellBg, themeToggle } from '../ui/styles'

export function UserLayout() {
  const { logout, user } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()

  return (
    <div className={shellBg}>
      <header className={headerBar}>
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 py-3.5">
          <div className="flex min-w-0 max-w-[55%] items-center gap-3 sm:max-w-none">
            <span className="flex shrink-0 items-center rounded-xl px-1 py-0.5 ring-1 ring-neutral-200/60 transition-transform duration-300 ease-out will-change-transform motion-safe:hover:scale-[1.02] dark:ring-neutral-600/60">
              <TripKeysBrandLogo variant="header" className="max-h-8 max-w-[min(100%,11rem)] sm:max-w-[13rem]" />
            </span>
            <div className="min-w-0">
              <span className="block truncate text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {user?.name}
              </span>
            </div>
          </div>
          <nav className="order-3 flex w-full flex-wrap items-center gap-1 sm:order-none sm:w-auto">
            <NavLink to="/app/cars" className={navLinkClass}>
              Browse
            </NavLink>
            <NavLink to="/app/rentals" className={navLinkClass}>
              My rentals
            </NavLink>
            <NavLink to="/app/profile" className={navLinkClass}>
              Profile
            </NavLink>
          </nav>
          <div className="flex items-center gap-2">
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
      <main className="mx-auto max-w-4xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
