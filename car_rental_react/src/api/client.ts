import axios from 'axios'
import type { Car, Rental, User } from '../types'

const baseURL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api'

export const api = axios.create({
  baseURL,
  headers: {
    Accept: 'application/json',
  },
})

/** Laravel host for /storage (production or vite preview). In dev, Vite proxies /storage → Laravel. */
function storageOrigin(): string {
  const fromEnv = import.meta.env.VITE_STORAGE_ORIGIN
  if (fromEnv && String(fromEnv).trim() !== '') {
    return String(fromEnv).replace(/\/$/, '')
  }
  try {
    const u = new URL(baseURL)
    return `${u.protocol}//${u.host}`
  } catch {
    return 'http://127.0.0.1:8000'
  }
}

export function storageUrl(imagePath: string | null | undefined): string | null {
  if (!imagePath) return null
  const path = imagePath.replace(/^\//, '')
  if (import.meta.env.DEV) {
    return `/storage/${path}`
  }
  return `${storageOrigin()}/storage/${path}`
}

/** Image shown for a car: Laravel `storage` file if set, else a stable placeholder per `id`. */
export function carPhotoUrl(car: { id: number; image?: string | null | undefined }): string {
  const local = storageUrl(car.image ?? null)
  if (local) return local
  return `https://picsum.photos/seed/tripkeys-car-${car.id}/640/400`
}

/** Image for a rental row when `car` may be partial or missing. */
export function rentalCarPhotoUrl(r: {
  car_id: number
  car?: { image?: string | null } | null
}): string {
  return carPhotoUrl({ id: r.car_id, image: r.car?.image })
}

/** Profile photo: stored file or initials placeholder via CSS in UI (this returns storage URL or null). */
export function userAvatarStorageUrl(user: { avatar?: string | null }): string | null {
  return storageUrl(user.avatar ?? null)
}

export async function fetchRentalsEnriched(): Promise<Rental[]> {
  const [rentalsRes, usersRes, carsRes] = await Promise.all([
    api.get<Rental[]>('/rentals'),
    api.get<User[]>('/users'),
    api.get<Car[]>('/cars'),
  ])
  const rentals = rentalsRes.data
  const users = usersRes.data
  const cars = carsRes.data
  return rentals.map((r) => ({
    ...r,
    user: r.user ?? users.find((u) => u.id === r.user_id),
    car: r.car ?? cars.find((c) => c.id === r.car_id),
  }))
}
