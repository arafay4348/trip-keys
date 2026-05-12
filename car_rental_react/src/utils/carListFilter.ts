import type { Car } from '../types'

export type CarPriceSort = 'none' | 'asc' | 'desc'

export function carNumericPrice(c: Car): number {
  const n = Number(c.price_per_day)
  return Number.isFinite(n) ? n : 0
}

export function filterAndSortCars(
  cars: Car[],
  opts: { search: string; priceSort: CarPriceSort },
): Car[] {
  const q = opts.search.trim().toLowerCase()
  let list = cars
  if (q) {
    list = list.filter((c) => {
      const name = (c.car_name ?? '').toLowerCase()
      const brand = (c.brand ?? '').toLowerCase()
      return name.includes(q) || brand.includes(q)
    })
  }
  const copy = [...list]
  if (opts.priceSort === 'asc') {
    copy.sort((a, b) => carNumericPrice(a) - carNumericPrice(b))
  } else if (opts.priceSort === 'desc') {
    copy.sort((a, b) => carNumericPrice(b) - carNumericPrice(a))
  } else {
    copy.sort((a, b) => {
      const an = (a.car_name ?? '').toLowerCase()
      const bn = (b.car_name ?? '').toLowerCase()
      if (an !== bn) return an.localeCompare(bn)
      return String(a.brand ?? '').toLowerCase().localeCompare(String(b.brand ?? '').toLowerCase())
    })
  }
  return copy
}
