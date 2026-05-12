import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { api, carPhotoUrl } from '../../api/client'
import type { Car } from '../../types'
import {
  btnDangerSm,
  btnGhostSm,
  btnPrimarySm,
  filterPill,
  input,
  pageTitle,
  label,
  loadingHint,
  userCarGridCard,
} from '../../ui/styles'
import { StarRow } from '../../components/StarRating'
import { filterAndSortCars, type CarPriceSort } from '../../utils/carListFilter'

type ModalState =
  | null
  | { mode: 'add' }
  | { mode: 'edit'; car: Car }

export function AdminCarsPage() {
  const [cars, setCars] = useState<Car[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<ModalState>(null)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [priceSort, setPriceSort] = useState<CarPriceSort>('none')

  const visibleCars = useMemo(
    () => filterAndSortCars(cars, { search, priceSort }),
    [cars, priceSort, search],
  )

  const fetchCars = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get<Car[]>('/cars')
      setCars(data)
    } catch {
      setError('Could not load cars')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchCars()
  }, [fetchCars])

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className={pageTitle}>Manage cars</h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Update pricing, imagery, and fleet details.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ mode: 'add' })}
          className={`${btnPrimarySm} motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:scale-[1.03] motion-safe:active:scale-[0.98]`}
        >
          Add car
        </button>
      </div>

      {error && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      )}
      {loading ? (
        <p className={loadingHint}>Loading fleet…</p>
      ) : (
        <>
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="w-full max-w-md flex-1">
              <label htmlFor="admin-car-search" className={label}>
                Search
              </label>
              <input
                id="admin-car-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by car name or brand…"
                className={`mt-1.5 ${input}`}
                autoComplete="off"
              />
            </div>
            <div className="flex flex-col gap-2">
              <span className={label}>Sort by price</span>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={filterPill(priceSort === 'none')} onClick={() => setPriceSort('none')}>
                  Default
                </button>
                <button type="button" className={filterPill(priceSort === 'asc')} onClick={() => setPriceSort('asc')}>
                  Low → high
                </button>
                <button type="button" className={filterPill(priceSort === 'desc')} onClick={() => setPriceSort('desc')}>
                  High → low
                </button>
              </div>
            </div>
          </div>

          {visibleCars.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50/80 px-6 py-10 text-center text-sm text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900/40 dark:text-neutral-400">
              {cars.length === 0
                ? 'No cars yet. Add your first vehicle.'
                : 'No cars match your search. Try different keywords or clear the filters.'}
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleCars.map((c) => (
                <article key={c.id} className={userCarGridCard}>
                  <div className="aspect-[4/3] overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                    <img
                      src={carPhotoUrl(c)}
                      alt={c.car_name}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out will-change-transform group-hover:scale-[1.06]"
                    />
                  </div>
                  <div className="p-4">
                    <h2 className="font-semibold text-neutral-900 dark:text-white">{c.car_name}</h2>
                    {c.in_maintenance && (
                      <p className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                        Maintenance
                      </p>
                    )}
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">{c.brand}</p>
                    <p className="mt-2 text-sm font-semibold text-teal-700 dark:text-teal-400">
                      PKR {c.price_per_day} / day
                    </p>
                    {(c.reviews_count ?? 0) > 0 && c.average_rating != null && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                        <StarRow rating={Math.round(Number(c.average_rating))} size="sm" />
                        <span className="font-medium text-neutral-800 dark:text-neutral-200">
                          {Number(c.average_rating).toFixed(1)}
                        </span>
                        <span>({c.reviews_count})</span>
                      </div>
                    )}
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setModal({ mode: 'edit', car: c })}
                        className={`${btnGhostSm} flex-1 motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:scale-[1.02] motion-safe:active:scale-[0.98]`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!confirm('Delete this car?')) return
                          void (async () => {
                            await api.delete(`/cars/${c.id}`)
                            void fetchCars()
                          })()
                        }}
                        className={btnDangerSm}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {modal && (
        <CarModal
          key={modal.mode === 'add' ? 'add-car' : `edit-${modal.car.id}`}
          state={modal}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null)
            void fetchCars()
          }}
        />
      )}
    </div>
  )
}

function CarModal({
  state,
  onClose,
  onSaved,
}: {
  state: Exclude<ModalState, null>
  onClose: () => void
  onSaved: () => void
}) {
  const [carName, setCarName] = useState(state.mode === 'edit' ? state.car.car_name : '')
  const [brand, setBrand] = useState(state.mode === 'edit' ? (state.car.brand ?? '') : '')
  const [price, setPrice] = useState(
    state.mode === 'edit' ? String(state.car.price_per_day) : '',
  )
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [inMaintenance, setInMaintenance] = useState(
    state.mode === 'edit' ? Boolean(state.car.in_maintenance) : false,
  )

  const existingImageUrl =
    previewUrl ?? (state.mode === 'edit' ? carPhotoUrl(state.car) : null)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !saving) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose, saving])

  function onPickFile(f: File | null) {
    setFile(f)
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return f ? URL.createObjectURL(f) : null
    })
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    const priceNum = Number(price)
    if (!carName.trim() || !brand.trim() || Number.isNaN(priceNum)) {
      setErr('Fill all fields with valid price')
      return
    }
    setSaving(true)
    try {
      const fd = new FormData()
      fd.append('car_name', carName.trim())
      fd.append('brand', brand.trim())
      fd.append('price_per_day', String(priceNum))
      fd.append('in_maintenance', inMaintenance ? '1' : '0')
      if (file) fd.append('image', file)

      if (state.mode === 'add') {
        await api.post('/cars', fd)
      } else {
        await api.post(`/cars/${state.car.id}`, fd)
      }
      onSaved()
    } catch (ex: unknown) {
      let message = 'Save failed. Use JPG/PNG under 2 MB, and check all fields.'
      if (axios.isAxiosError(ex) && ex.response?.data) {
        const d = ex.response.data as { message?: string; errors?: Record<string, string[] | string> }
        if (d.message) message = d.message
        else if (d.errors) {
          const parts = Object.values(d.errors).flatMap((v) => (Array.isArray(v) ? v : [String(v)]))
          if (parts.length) message = parts.join(' ')
        }
      }
      setErr(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/60 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!saving) onClose()
      }}
      role="presentation"
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="car-modal-title"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id="car-modal-title" className="text-lg font-semibold text-neutral-900 dark:text-white">
            {state.mode === 'add' ? 'Add car' : 'Edit car'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xl leading-none text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-800 disabled:opacity-50 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
            aria-label="Close"
            title="Close"
          >
            ×
          </button>
        </div>
        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          <input
            required
            className={input}
            placeholder="Car name"
            value={carName}
            onChange={(e) => setCarName(e.target.value)}
          />
          <input
            required
            className={input}
            placeholder="Brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          />
          <input
            required
            type="number"
            min={0}
            step={0.01}
            className={input}
            placeholder="Price per day (PKR)"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />

          <label className="flex cursor-pointer items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300">
            <input
              type="checkbox"
              checked={inMaintenance}
              onChange={(e) => setInMaintenance(e.target.checked)}
              className="rounded border-neutral-300 text-teal-600"
            />
            Off fleet (maintenance) — hide from customers & block new bookings
          </label>

          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Car photo
            </p>
            <p className="mb-3 text-xs text-neutral-500 dark:text-neutral-400">
              JPG or PNG, max 2 MB (optional for new cars).
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="relative h-36 w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 sm:w-48">
                {existingImageUrl ? (
                  <img src={existingImageUrl} alt="Car" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-3xl text-neutral-400">🚗</div>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/jpg"
                  className="hidden"
                  onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-medium text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-100 dark:hover:bg-teal-900/40"
                >
                  {file || (state.mode === 'edit' && existingImageUrl) ? 'Change photo' : 'Upload photo'}
                </button>
                {file && (
                  <button
                    type="button"
                    onClick={() => {
                      onPickFile(null)
                      if (fileInputRef.current) fileInputRef.current.value = ''
                    }}
                    className="text-left text-sm font-medium text-red-600 hover:underline dark:text-red-400"
                  >
                    Remove new selection
                  </button>
                )}
              </div>
            </div>
          </div>
          {err && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
              {err}
            </p>
          )}
          <div className="flex justify-end gap-2 border-t border-neutral-100 pt-4 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className={`${btnGhostSm} disabled:opacity-50`}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={btnPrimarySm}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
