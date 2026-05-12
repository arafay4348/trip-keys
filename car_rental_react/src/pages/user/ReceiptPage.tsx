import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import type { Rental } from '../../types'
import { btnPrimarySm, card, pageTitle, userPanelCardHover } from '../../ui/styles'

export function ReceiptPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [r, setR] = useState<Rental | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!id) return
    void (async () => {
      try {
        const { data } = await api.get<Rental>(`/rentals/${id}`)
        setR(data)
      } catch {
        setErr('Receipt not found.')
      }
    })()
  }, [id])

  useEffect(() => {
    if (!r || !user) return
    if (r.user_id !== user.id) {
      navigate('/app/cars', { replace: true })
    }
  }, [navigate, r, user])

  if (err) {
    return (
      <div>
        <p className="text-red-600">{err}</p>
        <Link to="/app/cars" className="mt-4 inline-block text-teal-700 underline">
          Back to cars
        </Link>
      </div>
    )
  }

  if (!r) return <p className="text-neutral-500">Loading receipt…</p>

  const paidLine =
    r.payment_method === 'card' && r.payment_status === 'paid'
      ? 'Paid (card)'
      : r.payment_method === 'cash_on_delivery'
        ? 'To be paid on delivery (cash)'
        : r.payment_method === 'card'
          ? 'Payment pending'
          : 'Payment: ' + (r.payment_status ?? '—')

  return (
    <div>
      <h1 className={pageTitle}>Booking receipt</h1>
      <div className={`${card} ${userPanelCardHover} mt-6 max-w-lg space-y-3`}>
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Trip Keys</p>
        <p className="text-lg font-semibold text-neutral-900 dark:text-white">Rental #{r.id}</p>
        <div className="border-t border-neutral-100 pt-3 text-sm dark:border-neutral-800">
          <p>
            <span className="text-neutral-500">Vehicle:</span>{' '}
            <span className="font-medium text-neutral-900 dark:text-white">{r.car?.car_name ?? '—'}</span>
          </p>
          <p className="mt-1">
            <span className="text-neutral-500">Dates:</span>{' '}
            <span className="font-medium text-neutral-900 dark:text-white">
              {r.rent_date} → {r.return_date}
            </span>
          </p>
          {Number(r.discount_amount ?? 0) > 0 && (
            <>
              <p className="mt-1">
                <span className="text-neutral-500">Subtotal:</span>{' '}
                <span className="font-medium text-neutral-900 dark:text-white">
                  PKR{' '}
                  {(Number(r.total_amount ?? 0) + Number(r.discount_amount ?? 0)).toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </p>
              <p className="mt-1">
                <span className="text-neutral-500">Discount:</span>{' '}
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  −PKR {Number(r.discount_amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </span>
                {r.coupon_code && (
                  <span className="text-neutral-500"> ({r.coupon_code})</span>
                )}
              </p>
            </>
          )}
          <p className="mt-1">
            <span className="text-neutral-500">Total:</span>{' '}
            <span className="font-semibold text-teal-800 dark:text-teal-300">
              PKR {r.total_amount != null ? Number(r.total_amount).toLocaleString() : '—'}
            </span>
          </p>
          <p className="mt-1">
            <span className="text-neutral-500">Payment:</span>{' '}
            <span className="font-medium text-neutral-900 dark:text-white">{paidLine}</span>
          </p>
          <p className="mt-1">
            <span className="text-neutral-500">Status:</span>{' '}
            <span className="font-medium capitalize text-neutral-900 dark:text-white">{r.status}</span>
          </p>
        </div>
        <div className="border-t border-neutral-100 pt-4 dark:border-neutral-800">
          <Link to="/app/rentals" className={`${btnPrimarySm} inline-flex`}>
            View my rentals
          </Link>
        </div>
      </div>
    </div>
  )
}
