export const ORDER_STATUSES = [
  'PENDING_SHOP_APPROVAL',
  'PENDING_CUSTOMER_CONFIRM',
  'CONFIRMED',
  'CANCELLED',
] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]

export interface Admin {
  admin_id: number
  name: string
  email: string
  role: string
}

export interface LoginResponse {
  access_token: string
  token_type?: string
  admin: Admin
}

export interface HealthResponse {
  status: 'ok' | 'degraded'
  database: boolean
  time: string
}

export interface Customer {
  customer_id: string
  name: string
  phone: string
  shop_or_clinic_name: string | null
  address: string | null
  created_at: string
}

export interface OrderListItem {
  order_id: string
  customer_id: string
  customer_name: string
  customer_phone: string
  item_count: number
  total_bill: number
  status: OrderStatus
  created_at: string
}

export interface OrderItem {
  item_id: number
  medicine_id: string
  name: string
  pack_size: string
  stock_qty: number
  requested_qty: number
  approved_qty: number | null
  unit_price: number
  line_total: number
}

export interface OrderDetail {
  order_id: string
  status: OrderStatus
  call_transcript: string | null
  total_bill: number
  created_at: string
  shop_verified_by: string | null
  shop_verified_at: string | null
  customer_verified_at: string | null
  cancelled_at: string | null
  customer_id: string
  customer_name: string
  customer_phone: string
  shop_or_clinic_name: string | null
  address: string | null
  items: OrderItem[]
}

export interface OrderSummary {
  pending_shop_approval: number
  pending_customer_confirm: number
  confirmed: number
  total_bill_value: number
}

export interface Medicine {
  medicine_id: string
  name: string
  pack_size: string
  price: number
  stock_qty: number
  description: string | null
}

export interface ApproveItemInput {
  medicine_id: string
  approved_qty: number
}

export type CallStatus = 'ACTIVE' | 'COMPLETED' | 'DROPPED'
export type TokenStatus = 'ACTIVE' | 'USED' | 'EXPIRED'

export interface CallSession {
  session_id: string
  customer_phone: string
  draft_order_id: string | null
  order_status: OrderStatus | null
  call_status: CallStatus
  token_status: TokenStatus
  token_used_at: string | null
  created_at: string
  expires_at: string
}
