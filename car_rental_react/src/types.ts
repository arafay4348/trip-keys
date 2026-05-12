export type User = {
  id: number
  name: string
  email: string
  username?: string | null
  avatar?: string | null
  role: string
}

export type Car = {
  id: number
  car_name: string
  brand?: string | null
  price_per_day: number | string
  image?: string | null
  average_rating?: number | null
  reviews_count?: number
  in_maintenance?: boolean
}

export type Rental = {
  id: number
  user_id: number
  car_id: number
  rent_date: string
  return_date: string
  status: string
  payment_method?: string | null
  payment_status?: string | null
  total_amount?: number | string | null
  stripe_payment_intent_id?: string | null
  coupon_code?: string | null
  discount_amount?: number | string | null
  user?: User
  car?: Car
}

export type Coupon = {
  id: number
  code: string
  type: 'percent' | 'fixed'
  value: number | string
  min_days?: number | null
  is_active: boolean
  expires_at?: string | null
  created_at?: string
}

export type AdminNotificationRow = {
  id: number
  type?: string | null
  title: string
  body?: string | null
  data?: Record<string, unknown> | null
  read_at?: string | null
  created_at: string
}

export type AdminStats = {
  total_users: number
  total_cars: number
  active_rentals: number
  revenue: number
}

export type Review = {
  id: number
  rental_id: number
  user_id: number
  car_id: number
  rating: number
  comment: string | null
  created_at: string
  user?: Pick<User, 'id' | 'name'>
}
