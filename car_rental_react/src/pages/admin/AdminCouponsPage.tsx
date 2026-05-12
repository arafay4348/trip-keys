import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api/client'
import type { Coupon } from '../../types'
import { btnDangerSm, btnPrimarySm, card, input, label, loadingHint, pageSubtitle, pageTitle } from '../../ui/styles'

export function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [loading, setLoading] = useState(true)
  const [code, setCode] = useState('')
  const [type, setType] = useState<'percent' | 'fixed'>('percent')
  const [value, setValue] = useState('')
  const [minDays, setMinDays] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get<Coupon[]>('/coupons')
      setCoupons(data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function addCoupon(e: React.FormEvent) {
    e.preventDefault()
    setMsg('')
    const v = Number(value)
    if (!code.trim() || Number.isNaN(v) || v < 0) {
      setMsg('Enter a valid code and value.')
      return
    }
    try {
      await api.post('/coupons', {
        code: code.trim(),
        type,
        value: v,
        min_days: minDays.trim() ? Number(minDays) : null,
        expires_at: expiresAt.trim() || null,
        is_active: true,
      })
      setCode('')
      setValue('')
      setMinDays('')
      setExpiresAt('')
      void load()
    } catch {
      setMsg('Could not create coupon (duplicate code?).')
    }
  }

  async function remove(id: number) {
    if (!confirm('Delete this coupon?')) return
    await api.delete(`/coupons/${id}`)
    void load()
  }

  return (
    <div>
      <h1 className={pageTitle}>Promo codes</h1>
      <p className={pageSubtitle}>
        Percent discounts apply to the trip subtotal before tax. Fixed is PKR off the subtotal. Optional minimum rental
        days and expiry.
      </p>

      <form onSubmit={(e) => void addCoupon(e)} className={`${card} mt-8 max-w-xl space-y-4`}>
        <p className="text-sm font-semibold text-neutral-900 dark:text-white">Create coupon</p>
        <div>
          <label className={label} htmlFor="c-code">
            Code
          </label>
          <input id="c-code" className={`mt-1 ${input}`} value={code} onChange={(e) => setCode(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-4">
          <div>
            <span className={label}>Type</span>
            <div className="mt-2 flex gap-3 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" name="ctype" checked={type === 'percent'} onChange={() => setType('percent')} />
                Percent
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="ctype" checked={type === 'fixed'} onChange={() => setType('fixed')} />
                Fixed PKR
              </label>
            </div>
          </div>
          <div className="min-w-[8rem] flex-1">
            <label className={label} htmlFor="c-val">
              Value {type === 'percent' ? '(%)' : '(PKR)'}
            </label>
            <input id="c-val" type="number" min={0} step={0.01} className={`mt-1 ${input}`} value={value} onChange={(e) => setValue(e.target.value)} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="c-min">
              Min days (optional)
            </label>
            <input id="c-min" type="number" min={1} className={`mt-1 ${input}`} value={minDays} onChange={(e) => setMinDays(e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="c-exp">
              Expires (optional)
            </label>
            <input id="c-exp" type="date" className={`mt-1 ${input}`} value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          </div>
        </div>
        {msg && <p className="text-sm text-red-600 dark:text-red-400">{msg}</p>}
        <button type="submit" className={btnPrimarySm}>
          Add coupon
        </button>
      </form>

      {loading ? (
        <p className={`mt-8 ${loadingHint}`}>Loading…</p>
      ) : (
        <ul className="mt-8 space-y-2">
          {coupons.length === 0 && <p className={loadingHint}>No coupons yet.</p>}
          {coupons.map((c) => (
            <li key={c.id} className={`${card} flex flex-wrap items-center justify-between gap-3 py-3`}>
              <div>
                <p className="font-mono font-semibold text-neutral-900 dark:text-white">{c.code}</p>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {c.type === 'percent' ? `${c.value}% off` : `PKR ${c.value} off`}
                  {c.min_days != null ? ` · min ${c.min_days} day(s)` : ''}
                  {c.expires_at ? ` · expires ${c.expires_at}` : ''}
                  {!c.is_active && ' · inactive'}
                </p>
              </div>
              <button type="button" className={btnDangerSm} onClick={() => void remove(c.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
