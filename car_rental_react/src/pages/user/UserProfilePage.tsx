import { useEffect, useState } from 'react'
import { api, userAvatarStorageUrl } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { btnPrimarySm, card, pageSubtitle, pageTitle, userPanelCardHover } from '../../ui/styles'
import { EditProfileDialog } from './EditProfileDialog'

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function UserProfilePage() {
  const { user, setUser } = useAuth()
  const [total, setTotal] = useState(0)
  const [editOpen, setEditOpen] = useState(false)

  useEffect(() => {
    if (!user) return
    void (async () => {
      const { data } = await api.get<{ total_spending: number }>(`/spending/${user.id}`)
      setTotal(data.total_spending)
    })()
  }, [user])

  if (!user) return null

  const photoUrl = userAvatarStorageUrl(user)

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={pageTitle}>Profile</h1>
          <p className={pageSubtitle}>Your public details, photo, and account summary.</p>
        </div>
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className={`${btnPrimarySm} shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:scale-[1.03] motion-safe:active:scale-[0.98]`}
        >
          Edit profile
        </button>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className={`${card} ${userPanelCardHover} overflow-hidden p-0`}>
            <div className="h-24 bg-gradient-to-r from-teal-600 via-emerald-600 to-teal-700 sm:h-28" />
            <div className="relative px-6 pb-6 pt-0 sm:px-8">
              <div className="-mt-14 flex flex-col gap-6 sm:-mt-16 sm:flex-row sm:items-end sm:gap-8">
                <div className="mx-auto shrink-0 sm:mx-0">
                  <div className="h-28 w-28 overflow-hidden rounded-2xl border-4 border-white bg-neutral-100 shadow-lg ring-1 ring-neutral-900/5 dark:border-neutral-900 dark:bg-neutral-800 dark:ring-white/10 sm:h-32 sm:w-32">
                    {photoUrl ? (
                      <img src={photoUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-teal-500 to-emerald-600 text-3xl font-bold text-white sm:text-4xl">
                        {initialsFromName(user.name)}
                      </div>
                    )}
                  </div>
                </div>
                <div className="min-w-0 flex-1 pb-1 text-center sm:pb-6 sm:text-left">
                  <h2 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white">{user.name}</h2>
                  <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{user.email}</p>
                  <p className="mt-3 inline-flex items-center rounded-full bg-neutral-100 px-3 py-1 text-sm font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                    @{user.username?.trim() || 'username'}
                  </p>
                  <p className="mt-3 text-xs uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                    Role · <span className="font-semibold text-neutral-600 dark:text-neutral-300">{user.role}</span>
                  </p>
                </div>
              </div>

              <dl className="mt-8 grid gap-4 border-t border-neutral-100 pt-6 dark:border-neutral-800 sm:grid-cols-2">
                <div className="rounded-xl bg-neutral-50/80 px-4 py-3 dark:bg-neutral-800/50">
                  <dt className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Email
                  </dt>
                  <dd className="mt-1 truncate text-sm font-medium text-neutral-900 dark:text-white">{user.email}</dd>
                </div>
                <div className="rounded-xl bg-neutral-50/80 px-4 py-3 dark:bg-neutral-800/50">
                  <dt className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Username
                  </dt>
                  <dd className="mt-1 truncate text-sm font-medium text-neutral-900 dark:text-white">
                    {user.username?.trim() || '—'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-emerald-50 p-6 transition-all duration-300 ease-out motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md dark:border-teal-900/40 dark:from-teal-950/50 dark:to-emerald-950/30 dark:motion-safe:hover:shadow-lg dark:motion-safe:hover:shadow-black/30">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-800/90 dark:text-teal-300/90">
              Total spending
            </p>
            <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-teal-900 dark:text-teal-50">
              PKR {total.toLocaleString()}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-teal-800/70 dark:text-teal-200/70">
              Based on completed rentals linked to your account.
            </p>
          </div>

          <div className={`${card} ${userPanelCardHover} py-4`}>
            <p className="text-sm font-medium text-neutral-900 dark:text-white">Security</p>
            <p className="mt-2 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
              Update your password from <span className="font-semibold text-neutral-700 dark:text-neutral-300">Edit profile</span>
              . You will need your current password to set a new one.
            </p>
          </div>
        </aside>
      </div>

      <EditProfileDialog
        open={editOpen}
        user={user}
        onClose={() => setEditOpen(false)}
        onSaved={(u) => setUser(u)}
      />
    </div>
  )
}
