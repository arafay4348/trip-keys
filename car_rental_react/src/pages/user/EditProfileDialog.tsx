import axios from 'axios'
import { useEffect, useRef, useState } from 'react'
import { api, userAvatarStorageUrl } from '../../api/client'
import type { User } from '../../types'
import { btnGhostSm, btnPrimarySm, errorBox, input, label } from '../../ui/styles'

type Props = {
  open: boolean
  user: User
  onClose: () => void
  onSaved: (user: User) => void
}

export function EditProfileDialog({ open, user, onClose, onSaved }: Props) {
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    setName(user.name)
    setUsername(user.username ?? '')
    setPassword('')
    setPasswordConfirmation('')
    setCurrentPassword('')
    setFile(null)
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    setFormError(null)
    setFieldErrors({})
    if (fileRef.current) fileRef.current.value = ''
  }, [open, user.id, user.name, user.username])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !saving) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, saving])

  function onPickFile(f: File | null) {
    setFile(f)
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return f ? URL.createObjectURL(f) : null
    })
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    setFieldErrors({})

    if (password || passwordConfirmation) {
      if (password.length < 6) {
        setFormError('New password must be at least 6 characters.')
        return
      }
      if (password !== passwordConfirmation) {
        setFormError('New password and confirmation do not match.')
        return
      }
      if (!currentPassword.trim()) {
        setFormError('Enter your current password to set a new one.')
        return
      }
    }

    setSaving(true)
    try {
      const fd = new FormData()
      fd.append('name', name.trim())
      fd.append('username', username.trim())
      if (file) fd.append('avatar', file)
      if (password) {
        fd.append('password', password)
        fd.append('password_confirmation', passwordConfirmation)
        fd.append('current_password', currentPassword)
      }

      const { data } = await api.post<{ user: User }>(`/user/${user.id}`, fd)
      onSaved(data.user)
      onClose()
    } catch (ex: unknown) {
      if (axios.isAxiosError(ex) && ex.response?.status === 422) {
        const body = ex.response.data as { message?: string; errors?: Record<string, string[] | string> }
        if (body.errors) {
          const flat: Record<string, string> = {}
          for (const [k, v] of Object.entries(body.errors)) {
            flat[k] = Array.isArray(v) ? v[0] : String(v)
          }
          setFieldErrors(flat)
        }
        setFormError(body.message ?? 'Please fix the highlighted fields.')
      } else {
        setFormError('Could not save. Check your connection and try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  const existingPhoto = userAvatarStorageUrl(user)
  const displayPhoto = previewUrl ?? existingPhoto
  const initialsBase = (name.trim() || user.name || '?').trim()

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/60 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!saving) onClose()
      }}
      role="presentation"
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-neutral-200/90 bg-white shadow-2xl dark:border-neutral-700 dark:bg-neutral-900"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
      >
        <div className="sticky top-0 z-[1] flex items-center justify-between gap-3 border-b border-neutral-100 bg-white/95 px-5 py-4 backdrop-blur-sm dark:border-neutral-800 dark:bg-neutral-900/95">
          <h2 id="edit-profile-title" className="text-lg font-semibold text-neutral-900 dark:text-white">
            Edit profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-xl leading-none text-neutral-500 transition hover:bg-neutral-100 disabled:opacity-50 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <form onSubmit={(e) => void submit(e)} className="space-y-5 px-5 py-5">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
            <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-neutral-100 ring-2 ring-neutral-200/80 dark:bg-neutral-800 dark:ring-neutral-600">
              {displayPhoto ? (
                <img src={displayPhoto} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-teal-500 to-emerald-600 text-2xl font-bold text-white">
                  {initialsBase
                    .split(/\s+/)
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
            </div>
            <div className="flex w-full flex-col gap-2 sm:flex-1">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/jpg"
                className="hidden"
                onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-medium text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-100 dark:hover:bg-teal-900/40"
              >
                {file || existingPhoto ? 'Change photo' : 'Upload photo'}
              </button>
              {file && (
                <button
                  type="button"
                  onClick={() => {
                    onPickFile(null)
                    if (fileRef.current) fileRef.current.value = ''
                  }}
                  className="text-left text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                >
                  Remove new photo
                </button>
              )}
              <p className="text-xs text-neutral-500 dark:text-neutral-400">JPG or PNG, max 2 MB.</p>
            </div>
          </div>

          <div>
            <label htmlFor="ep-name" className={label}>
              Display name
            </label>
            <input id="ep-name" className={input} value={name} onChange={(e) => setName(e.target.value)} required />
            {fieldErrors.name && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.name}</p>}
          </div>

          <div>
            <label htmlFor="ep-username" className={label}>
              Username
            </label>
            <input
              id="ep-username"
              className={input}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
            {fieldErrors.username && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.username}</p>
            )}
          </div>

          <div className="border-t border-neutral-100 pt-5 dark:border-neutral-800">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Change password <span className="font-normal normal-case text-neutral-400">(optional)</span>
            </p>
            <div className="space-y-3">
              <div>
                <label htmlFor="ep-new-pass" className={label}>
                  New password
                </label>
                <input
                  id="ep-new-pass"
                  type="password"
                  className={input}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Leave blank to keep current"
                />
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.password}</p>
                )}
              </div>
              <div>
                <label htmlFor="ep-confirm" className={label}>
                  Confirm new password
                </label>
                <input
                  id="ep-confirm"
                  type="password"
                  className={input}
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label htmlFor="ep-current" className={label}>
                  Current password
                </label>
                <input
                  id="ep-current"
                  type="password"
                  className={input}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Required if setting a new password"
                />
                {fieldErrors.current_password && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.current_password}</p>
                )}
              </div>
            </div>
          </div>

          {formError && <p className={errorBox}>{formError}</p>}

          <div className="flex flex-col-reverse gap-2 border-t border-neutral-100 pt-4 sm:flex-row sm:justify-end dark:border-neutral-800">
            <button type="button" onClick={onClose} disabled={saving} className={`${btnGhostSm} w-full sm:w-auto`}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={`${btnPrimarySm} w-full sm:w-auto`}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
