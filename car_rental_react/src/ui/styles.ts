/** Shared UI tokens — import in pages for a consistent, polished look */

export const shellBg =
  'min-h-screen bg-neutral-50 bg-[radial-gradient(ellipse_100%_60%_at_50%_-10%,rgba(13,148,136,0.08),transparent)] dark:bg-neutral-950'

export const headerBar =
  'sticky top-0 z-40 border-b border-neutral-200/70 bg-white/80 shadow-sm backdrop-blur-md dark:border-neutral-800/80 dark:bg-neutral-950/90'

export const pageTitle = 'text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white'
export const pageSubtitle = 'mt-1 max-w-2xl text-sm leading-relaxed text-neutral-500 dark:text-neutral-400'

export const label =
  'mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400'

export const input =
  'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 shadow-sm outline-none transition placeholder:text-neutral-400 focus:border-teal-500/70 focus:ring-2 focus:ring-teal-500/20 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-teal-400/60 dark:focus:ring-teal-400/15'

export const btnPrimary =
  'inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-teal-600/15 transition hover:from-teal-500 hover:to-emerald-500 hover:shadow-lg hover:shadow-teal-600/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500 disabled:pointer-events-none disabled:opacity-50 dark:shadow-black/40'

export const btnPrimarySm =
  'inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-teal-600/15 transition hover:from-teal-500 hover:to-emerald-500 disabled:opacity-50'

export const btnGhost =
  'inline-flex items-center justify-center rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-sm font-medium text-neutral-700 shadow-sm transition hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800'

export const btnGhostSm =
  'inline-flex items-center justify-center rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800'

export const btnDangerSm =
  'inline-flex items-center justify-center rounded-xl bg-red-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-red-500'

export const btnSuccessSm =
  'inline-flex items-center justify-center rounded-xl bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-500'

export const card =
  'rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-sm ring-1 ring-neutral-900/[0.03] dark:border-neutral-800 dark:bg-neutral-900 dark:ring-white/[0.06]'

/** Fleet car tiles (user browse + admin): lift, shadow, image zoom on hover */
export const userCarGridCard =
  `${card} group relative overflow-hidden p-0 ` +
  'transition-all duration-300 ease-out ' +
  'hover:-translate-y-1.5 hover:shadow-xl hover:shadow-neutral-900/10 hover:ring-neutral-900/[0.06] ' +
  'dark:hover:shadow-2xl dark:hover:shadow-black/45 dark:hover:ring-white/[0.08]'

/** Subtle lift for user app panels (checkout, receipt, profile blocks) */
export const userPanelCardHover =
  'transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-lg hover:shadow-neutral-900/10 dark:hover:shadow-xl dark:hover:shadow-black/40'

export const cardInteractive =
  `${card} transition hover:border-teal-200/80 hover:shadow-md dark:hover:border-neutral-700`

export const themeToggle =
  'rounded-xl border border-neutral-200/90 bg-white/90 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-neutral-600 shadow-sm backdrop-blur-sm transition hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'

export const themeToggleOnHero =
  'rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition hover:bg-white/20'

export const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-200',
    isActive
      ? 'bg-neutral-900 text-white shadow-md dark:bg-neutral-100 dark:text-neutral-950'
      : 'text-neutral-600 hover:bg-neutral-100/90 motion-safe:hover:-translate-y-0.5 dark:text-neutral-300 dark:hover:bg-neutral-800/90',
  ].join(' ')

export const filterPill = (active: boolean) =>
  [
    'rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ease-out motion-safe:hover:scale-[1.03] motion-safe:active:scale-[0.98]',
    active
      ? 'bg-neutral-900 text-white shadow-md dark:bg-neutral-100 dark:text-neutral-950'
      : 'bg-neutral-200/80 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 motion-safe:hover:-translate-y-px',
  ].join(' ')

export const authCard =
  'w-full max-w-md rounded-2xl border border-white/20 bg-white/95 p-8 shadow-2xl shadow-neutral-900/10 ring-1 ring-neutral-900/[0.04] backdrop-blur-xl dark:border-neutral-800 dark:bg-neutral-900 dark:shadow-black/50'

export const errorBox =
  'rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200'

export const linkAccent =
  'font-semibold text-teal-700 underline-offset-2 transition hover:text-teal-600 hover:underline dark:text-teal-400 dark:hover:text-teal-300'

export const loadingHint = 'text-sm text-neutral-500 italic dark:text-neutral-400'
