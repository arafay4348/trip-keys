import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import type { Car, Rental } from '../../types'
import { btnGhostSm, btnPrimary, btnPrimarySm, card, input, pageSubtitle, pageTitle, userPanelCardHover } from '../../ui/styles'

const pk = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY
const stripePromise = pk && String(pk).trim() !== '' ? loadStripe(String(pk)) : null

function inclusiveDays(a: string, b: string) {
  const s = new Date(`${a}T12:00:00`).getTime()
  const e = new Date(`${b}T12:00:00`).getTime()
  return Math.floor((e - s) / 86400000) + 1
}

type AppliedCoupon = {
  code: string
  gross: number
  discount: number
  total: number
}

type CardBlockProps = {
  userId: number
  carId: number
  rentDate: string
  returnDate: string
  couponCode: string | null
  onDone: (rentalId: number) => void
  onError: (m: string) => void
}

function CardPaymentBlock({
  userId,
  carId,
  rentDate,
  returnDate,
  couponCode,
  onDone,
  onError,
}: CardBlockProps) {
  const stripe = useStripe()
  const elements = useElements()
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (!stripe || !elements) return
    setBusy(true)
    onError('')
    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
      })
      if (error) {
        onError(error.message ?? 'Payment failed')
        return
      }
      if (paymentIntent?.status !== 'succeeded') {
        onError('Payment was not completed.')
        return
      }
      const body: Record<string, unknown> = {
        user_id: userId,
        car_id: carId,
        rent_date: rentDate,
        return_date: returnDate,
        payment_method: 'card',
        stripe_payment_intent_id: paymentIntent.id,
      }
      if (couponCode) body.coupon_code = couponCode
      const { data } = await api.post<Rental>('/rentals', body)
      onDone(data.id)
    } catch {
      onError('Could not complete booking. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <PaymentElement />
      <button type="button" disabled={busy || !stripe} onClick={() => void submit()} className={btnPrimary}>
        {busy ? 'Processing…' : 'Pay & confirm booking'}
      </button>
    </div>
  )
}

export function CheckoutPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const loc = useLocation() as {
    state?: { car_id: number; rent_date: string; return_date: string }
  }
  const state = loc.state

  const [car, setCar] = useState<Car | null>(null)
  const [payment, setPayment] = useState<'cash_on_delivery' | 'card'>('cash_on_delivery')
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [intentError, setIntentError] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [couponInput, setCouponInput] = useState('')
  const [applied, setApplied] = useState<AppliedCoupon | null>(null)
  const [couponMsg, setCouponMsg] = useState('')

  const rentDate = state?.rent_date ?? ''
  const returnDate = state?.return_date ?? ''
  const carId = state?.car_id ?? 0

  useEffect(() => {
    if (!state || !carId || !rentDate || !returnDate) {
      navigate('/app/cars', { replace: true })
      return
    }
    void (async () => {
      const { data } = await api.get<Car>(`/cars/${carId}`)
      setCar(data)
      if (data.in_maintenance) {
        navigate('/app/cars', { replace: true })
      }
    })()
  }, [carId, navigate, rentDate, returnDate, state])

  const days = useMemo(
    () => (rentDate && returnDate ? inclusiveDays(rentDate, returnDate) : 0),
    [rentDate, returnDate],
  )
  const baseTotal = useMemo(() => {
    if (!car || !days) return 0
    return Math.round(days * Number(car.price_per_day) * 100) / 100
  }, [car, days])

  const displayGross = applied?.gross ?? baseTotal
  const displayDiscount = applied?.discount ?? 0
  const displayTotal = applied?.total ?? baseTotal

  const refreshIntent = useCallback(async () => {
    if (!user || payment !== 'card' || !stripePromise) return
    setIntentError('')
    setClientSecret(null)
    try {
      const body: Record<string, unknown> = {
        user_id: user.id,
        car_id: carId,
        rent_date: rentDate,
        return_date: returnDate,
      }
      if (applied?.code) body.coupon_code = applied.code
      const { data } = await api.post<{ clientSecret: string }>('/payments/rental-intent', body)
      setClientSecret(data.clientSecret)
    } catch {
      setIntentError('Could not start card payment. Check Stripe keys in .env or choose cash on delivery.')
    }
  }, [applied?.code, carId, payment, rentDate, returnDate, user])

  useEffect(() => {
    if (payment === 'card' && stripePromise && user) void refreshIntent()
    else setClientSecret(null)
  }, [payment, refreshIntent, user])

  async function applyCoupon() {
    if (!car || !couponInput.trim()) return
    setCouponMsg('')
    try {
      const { data } = await api.post<{
        valid: boolean
        message?: string
        gross?: number
        discount?: number
        total?: number
        coupon_code?: string
      }>('/coupons/validate', {
        code: couponInput.trim(),
        car_id: car.id,
        rent_date: rentDate,
        return_date: returnDate,
      })
      if (!data.valid || !data.coupon_code) {
        setApplied(null)
        setCouponMsg(data.message ?? 'Invalid coupon.')
        return
      }
      setApplied({
        code: data.coupon_code,
        gross: data.gross ?? baseTotal,
        discount: data.discount ?? 0,
        total: data.total ?? baseTotal,
      })
      setCouponMsg('Coupon applied.')
    } catch {
      setCouponMsg('Could not validate coupon.')
      setApplied(null)
    }
  }

  function clearCoupon() {
    setApplied(null)
    setCouponInput('')
    setCouponMsg('')
  }

  async function submitCod() {
    if (!user || !car) return
    setBusy(true)
    setMsg('')
    try {
      const body: Record<string, unknown> = {
        user_id: user.id,
        car_id: car.id,
        rent_date: rentDate,
        return_date: returnDate,
        payment_method: 'cash_on_delivery',
      }
      if (applied?.code) body.coupon_code = applied.code
      const { data } = await api.post<Rental>('/rentals', body)
      navigate(`/app/receipts/${data.id}`, { replace: true })
    } catch {
      setMsg('Booking failed. Dates may no longer be available.')
    } finally {
      setBusy(false)
    }
  }

  if (!user || !car) {
    return <p className="text-neutral-500">Loading checkout…</p>
  }

  return (
    <div>
      <Link to="/app/cars" className="text-sm font-semibold text-teal-700 hover:underline dark:text-teal-400">
        ← Back to cars
      </Link>
      <h1 className={`mt-4 ${pageTitle}`}>Checkout</h1>
      <p className={pageSubtitle}>Review your trip and choose how you would like to pay.</p>

      <div className={`${card} ${userPanelCardHover} mt-8 max-w-lg space-y-4`}>
        <div>
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">{car.car_name}</p>
          {car.brand && <p className="text-sm text-neutral-500">{car.brand}</p>}
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
            {rentDate} → {returnDate} · {days} day{days === 1 ? '' : 's'}
          </p>
          <div className="mt-3 space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
            <p>
              Subtotal:{' '}
              <span className="font-medium text-neutral-900 dark:text-white">PKR {displayGross.toLocaleString()}</span>
            </p>
            {displayDiscount > 0 && (
              <p>
                Discount:{' '}
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  −PKR {displayDiscount.toLocaleString()}
                </span>
                {applied?.code && <span className="text-xs text-neutral-500"> ({applied.code})</span>}
              </p>
            )}
          </div>
          <p className="mt-2 text-lg font-bold text-teal-800 dark:text-teal-300">PKR {displayTotal.toLocaleString()}</p>
        </div>

        <div className="border-t border-neutral-100 pt-4 dark:border-neutral-800">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">Promo code</p>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              className={`min-w-[10rem] flex-1 ${input}`}
              placeholder="Enter code"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              disabled={!!applied}
            />
            {!applied ? (
              <button type="button" className={btnPrimarySm} onClick={() => void applyCoupon()}>
                Apply
              </button>
            ) : (
              <button type="button" className={btnGhostSm} onClick={() => clearCoupon()}>
                Remove
              </button>
            )}
          </div>
          {couponMsg && <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">{couponMsg}</p>}
        </div>

        <div className="border-t border-neutral-100 pt-4 dark:border-neutral-800">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">Payment method</p>
          <div className="flex flex-wrap gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name="pay"
                checked={payment === 'cash_on_delivery'}
                onChange={() => setPayment('cash_on_delivery')}
                className="text-teal-600"
              />
              Cash on delivery
            </label>
            <label className={`flex cursor-pointer items-center gap-2 text-sm ${!stripePromise ? 'opacity-50' : ''}`}>
              <input
                type="radio"
                name="pay"
                disabled={!stripePromise}
                checked={payment === 'card'}
                onChange={() => setPayment('card')}
                className="text-teal-600"
              />
              Card (Stripe)
            </label>
          </div>
          {!stripePromise && (
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
              Card payments disabled: set <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-800">VITE_STRIPE_PUBLISHABLE_KEY</code> and Laravel{' '}
              <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-800">STRIPE_SECRET</code>.
            </p>
          )}
        </div>

        {payment === 'cash_on_delivery' && (
          <div className="space-y-3 border-t border-neutral-100 pt-4 dark:border-neutral-800">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              You will pay the driver in cash when you collect the car. Your receipt will show <strong>to be paid</strong>.
            </p>
            <button type="button" disabled={busy} onClick={() => void submitCod()} className={btnPrimary}>
              {busy ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        )}

        {payment === 'card' && clientSecret && stripePromise && (
          <div className="border-t border-neutral-100 pt-4 dark:border-neutral-800">
            <Elements key={clientSecret} stripe={stripePromise} options={{ clientSecret }}>
              <CardPaymentBlock
                userId={user.id}
                carId={car.id}
                rentDate={rentDate}
                returnDate={returnDate}
                couponCode={applied?.code ?? null}
                onDone={(id) => navigate(`/app/receipts/${id}`, { replace: true })}
                onError={setMsg}
              />
            </Elements>
            {intentError && <p className="text-sm text-red-600 dark:text-red-400">{intentError}</p>}
          </div>
        )}

        {payment === 'card' && !clientSecret && stripePromise && (
          <p className="text-sm text-neutral-500">Preparing secure payment…</p>
        )}

        {msg && <p className="text-sm text-red-600 dark:text-red-400">{msg}</p>}

        <div className="flex justify-start border-t border-neutral-100 pt-4 dark:border-neutral-800">
          <Link to="/app/cars" className={btnGhostSm}>
            Cancel
          </Link>
        </div>
      </div>
    </div>
  )
}
