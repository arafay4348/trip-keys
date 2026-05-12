import { Link } from 'react-router-dom'
import { cardInteractive, pageSubtitle, pageTitle } from '../../ui/styles'

const cards = [
  {
    to: '/admin/cars',
    title: 'Cars',
    desc: 'Add, edit, and remove vehicles from the fleet.',
    accent: 'border-l-teal-500',
    icon: '🚗',
  },
  {
    to: '/admin/users',
    title: 'Users',
    desc: 'Manage roles, accounts, and rental history.',
    accent: 'border-l-emerald-500',
    icon: '👥',
  },
  {
    to: '/admin/rentals',
    title: 'Rentals',
    desc: 'Active bookings, returns, and cancellations.',
    accent: 'border-l-amber-500',
    icon: '📋',
  },
  {
    to: '/admin/stats',
    title: 'Stats',
    desc: 'Headline counts and revenue at a glance.',
    accent: 'border-l-violet-500',
    icon: '📊',
  },
  {
    to: '/admin/availability',
    title: 'Availability',
    desc: 'See bookings per vehicle and maintenance flags.',
    accent: 'border-l-cyan-500',
    icon: '🗓',
  },
  {
    to: '/admin/coupons',
    title: 'Coupons',
    desc: 'Create percent or fixed PKR discounts for checkout.',
    accent: 'border-l-pink-500',
    icon: '🎟',
  },
]

export function AdminDashboardPage() {
  return (
    <div>
      <h1 className={pageTitle}>Dashboard</h1>
      <p className={pageSubtitle}>Choose a section to manage your rental operation.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className={`group ${cardInteractive} border-l-4 ${c.accent} p-6`}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-100 text-xl dark:bg-neutral-800">
              {c.icon}
            </span>
            <h2 className="mt-4 text-lg font-semibold text-neutral-900 dark:text-white">{c.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">{c.desc}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 transition group-hover:gap-2 dark:text-teal-400">
              Open
              <span aria-hidden>→</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
