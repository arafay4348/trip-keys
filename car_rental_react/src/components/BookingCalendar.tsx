import { useMemo, useState } from 'react'
import { btnGhostSm } from '../ui/styles'

export type BookedRange = { rent_date: string; return_date: string }

type Props = {
  blocked: BookedRange[]
  start: string
  end: string
  onChange: (next: { start: string; end: string }) => void
}

function parseYmd(s: string) {
  return new Date(`${s}T12:00:00`)
}

function fmt(d: Date) {
  return d.toISOString().slice(0, 10)
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function addMonths(d: Date, n: number) {
  const x = new Date(d)
  x.setMonth(x.getMonth() + n)
  return x
}

function isBlockedDay(day: Date, blocked: BookedRange[]) {
  const t = day.getTime()
  for (const r of blocked) {
    const a = parseYmd(r.rent_date).getTime()
    const b = parseYmd(r.return_date).getTime()
    if (t >= a && t <= b) return true
  }
  return false
}

export function selectionOverlapsBlocked(start: string, end: string, blocked: BookedRange[]) {
  const rs = parseYmd(start).getTime()
  const re = parseYmd(end).getTime()
  for (const r of blocked) {
    const bs = parseYmd(r.rent_date).getTime()
    const be = parseYmd(r.return_date).getTime()
    if (rs <= be && bs <= re) return true
  }
  return false
}

export function BookingCalendar({ blocked, start, end, onChange }: Props) {
  const [cursor, setCursor] = useState(() => startOfMonth(parseYmd(start)))
  const todayStr = useMemo(() => fmt(new Date()), [])

  const { label, cells } = useMemo(() => {
    const first = startOfMonth(cursor)
    const year = first.getFullYear()
    const month = first.getMonth()
    const label = first.toLocaleString(undefined, { month: 'long', year: 'numeric' })
    const startWeekday = first.getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells: { date: Date; inMonth: boolean }[] = []
    for (let i = 0; i < startWeekday; i++) {
      const d = new Date(year, month, -startWeekday + i + 1)
      cells.push({ date: d, inMonth: false })
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ date: new Date(year, month, day), inMonth: true })
    }
    while (cells.length % 7 !== 0) {
      const last = cells[cells.length - 1].date
      const d = new Date(last)
      d.setDate(d.getDate() + 1)
      cells.push({ date: d, inMonth: false })
    }
    return { label, cells }
  }, [cursor])

  const startT = parseYmd(start).getTime()
  const endT = parseYmd(end).getTime()

  function pickDay(d: Date, inMonth: boolean) {
    if (!inMonth) return
    const ymd = fmt(d)
    if (ymd < todayStr) return
    if (isBlockedDay(d, blocked)) return

    if (start !== end) {
      onChange({ start: ymd, end: ymd })
      return
    }
    if (ymd === start) return
    if (ymd < start) {
      if (selectionOverlapsBlocked(ymd, start, blocked)) return
      onChange({ start: ymd, end: start })
      return
    }
    if (selectionOverlapsBlocked(start, ymd, blocked)) return
    onChange({ start, end: ymd })
  }

  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button type="button" className={btnGhostSm} onClick={() => setCursor((c) => addMonths(c, -1))}>
          ←
        </button>
        <span className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">{label}</span>
        <button type="button" className={btnGhostSm} onClick={() => setCursor((c) => addMonths(c, 1))}>
          →
        </button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-0.5">
        {cells.map(({ date, inMonth }, i) => {
          const ymd = fmt(date)
          const t = date.getTime()
          const past = ymd < todayStr
          const blockedDay = isBlockedDay(date, blocked)
          const inRange = t >= Math.min(startT, endT) && t <= Math.max(startT, endT)
          const isStart = ymd === start
          const isEnd = ymd === end
          const disabled = past || blockedDay || !inMonth
          return (
            <button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => pickDay(date, inMonth)}
              className={[
                'aspect-square max-h-9 rounded-lg text-xs font-medium transition',
                !inMonth && 'pointer-events-none opacity-0',
                disabled && inMonth && 'cursor-not-allowed opacity-35 line-through',
                blockedDay && inMonth && 'bg-red-100 text-red-800 line-through dark:bg-red-950/50 dark:text-red-300',
                !disabled && inRange && !blockedDay && 'bg-teal-100 text-teal-900 dark:bg-teal-950/60 dark:text-teal-100',
                !disabled && isStart && !blockedDay && 'ring-2 ring-teal-600 dark:ring-teal-400',
                !disabled && isEnd && !isStart && !blockedDay && 'ring-2 ring-emerald-600 dark:ring-emerald-400',
                !disabled && !inRange && inMonth && 'text-neutral-700 hover:bg-white dark:text-neutral-200 dark:hover:bg-neutral-700',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {date.getDate()}
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
        Red strikethrough days are unavailable. Tap start date, then end date. Range cannot cross another booking.
      </p>
    </div>
  )
}
