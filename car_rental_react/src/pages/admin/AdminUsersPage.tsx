import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api/client'
import type { User } from '../../types'
import { btnDangerSm, btnGhostSm, card, loadingHint, pageSubtitle, pageTitle } from '../../ui/styles'

export function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  const fetchUsers = useCallback(async () => {
    try {
      const { data } = await api.get<User[]>('/users')
      setUsers(data)
    } catch {
      setUsers([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchUsers()
  }, [fetchUsers])

  async function toggleRole(u: User) {
    const newRole = u.role === 'admin' ? 'user' : 'admin'
    await api.put(`/users/${u.id}/role`, { role: newRole })
    void fetchUsers()
  }

  async function removeUser(id: number) {
    if (!confirm('Delete this user?')) return
    await api.delete(`/users/${id}`)
    void fetchUsers()
  }

  if (loading) return <p className={loadingHint}>Loading users…</p>

  return (
    <div>
      <h1 className={pageTitle}>Users</h1>
      <p className={pageSubtitle}>Review accounts, adjust roles, or open rental history.</p>
      <ul className="mt-8 space-y-3">
        {users.map((u) => (
          <li key={u.id} className={`${card} flex flex-wrap items-center justify-between gap-4`}>
            <Link to={`/admin/users/${u.id}/history`} className="min-w-0 flex-1 transition hover:opacity-90">
              <p className="font-semibold text-neutral-900 dark:text-white">{u.name}</p>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">{u.email}</p>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">@{u.username ?? '—'}</p>
              <p
                className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                  u.role === 'admin'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                }`}
              >
                {u.role}
              </p>
            </Link>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void toggleRole(u)} className={btnGhostSm}>
                Toggle role
              </button>
              <button type="button" onClick={() => void removeUser(u.id)} className={btnDangerSm}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
