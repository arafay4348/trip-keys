import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { Rental, User } from '../types'
import { StarPicker } from './StarRating'
import { btnGhostSm, btnPrimarySm, input, label } from '../ui/styles'

export function ReviewRentalModal({
  open,
  rental,
  user,
  onClose,
  onSubmitted,
}: {
  open: boolean
  rental: Rental | null
  user: User
  onClose: () => void
  onSubmitted: () => void
}) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !busy) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, busy, onClose])

  useEffect(() => {
    if (open && rental) {
      setRating(5)
      setComment('')
      setMsg('')
    }
  }, [open, rental?.id])

  if (!open || !rental) return null

  async function submit() {
    const r = rental
    if (!r) return
    setBusy(true)
    setMsg('')
    try {
      await api.post('/reviews', {
        user_id: user.id,
        rental_id: r.id,
        rating,
        comment: comment.trim() || null,
      })
      setComment('')
      setRating(5)
      onSubmitted()
      onClose()
    } catch (e: unknown) {
      const m =
        typeof e === 'object' && e !== null && 'response' in e
          ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined
      setMsg(m ?? 'Could not submit review.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/60 p-4 backdrop-blur-sm"
      onClick={() => !busy && onClose()}
      role="presentation"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900"
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="review-modal-title" className="text-lg font-semibold text-neutral-900 dark:text-white">
          Rate your trip
        </h2>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          {rental.car?.car_name ?? `Car #${rental.car_id}`} · {rental.rent_date} → {rental.return_date}
        </p>

        <div className="mt-5">
          <span className={label}>Your rating</span>
          <div className="mt-2">
            <StarPicker value={rating} onChange={setRating} disabled={busy} />
          </div>
        </div>

        <label className="mt-5 block">
          <span className={label}>Comment (optional)</span>
          <textarea
            className={`mt-1.5 min-h-[88px] resize-y ${input}`}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="How was the car and experience?"
            maxLength={2000}
            disabled={busy}
          />
        </label>

        {msg && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{msg}</p>}

        <div className="mt-6 flex justify-end gap-2 border-t border-neutral-100 pt-4 dark:border-neutral-800">
          <button type="button" className={btnGhostSm} disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={btnPrimarySm} disabled={busy} onClick={() => void submit()}>
            {busy ? 'Submitting…' : 'Submit review'}
          </button>
        </div>
      </div>
    </div>
  )
}
