import { session } from './session'
import type {
  ApproveItemInput,
  CallSession,
  Customer,
  HealthResponse,
  LoginResponse,
  Medicine,
  OrderDetail,
  OrderListItem,
  OrderStatus,
  OrderSummary,
} from './types'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export class ApiConfigError extends Error {
  constructor() {
    super('NEXT_PUBLIC_API_URL is not set. Configure it to point at the FastAPI backend.')
    this.name = 'ApiConfigError'
  }
}

export function getApiBaseUrl(): string {
  const url = (process.env.NEXT_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '')
  if (!url) throw new ApiConfigError()
  return url
}

async function request<T>(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const { auth = true, ...rest } = init
  const base = getApiBaseUrl()
  const token = auth ? session.getToken() : null

  let res: Response
  try {
    res = await fetch(`${base}${path}`, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...rest.headers,
      },
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the order server. Check your connection.')
  }

  if (res.status === 401 && auth) {
    session.clear()
    if (typeof window !== 'undefined') window.location.assign('/login')
  }

  if (!res.ok) {
    let message = res.statusText || 'Request failed'
    try {
      const body = await res.json()
      if (typeof body?.detail === 'string') message = body.detail
      else if (Array.isArray(body?.detail) && body.detail[0]?.msg) message = body.detail[0].msg
    } catch {
      // Non-JSON error body; keep the status text.
    }
    throw new ApiError(res.status, message)
  }
  return res.json() as Promise<T>
}

function query(params: Record<string, string | boolean | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '' || value === false) continue
    search.set(key, String(value))
  }
  const str = search.toString()
  return str ? `?${str}` : ''
}

const id = encodeURIComponent

export const api = {
  health: () => request<HealthResponse>('/health', { auth: false }),
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ email, password }),
    }),
  listOrders: (status?: OrderStatus) => request<OrderListItem[]>(`/orders${query({ status })}`),
  getSummary: () => request<OrderSummary>('/orders/summary'),
  getOrder: (orderId: string) => request<OrderDetail>(`/orders/${id(orderId)}`),
  shopApprove: (orderId: string, items: ApproveItemInput[]) =>
    request<OrderDetail>(`/orders/${id(orderId)}/shop-approve`, {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),
  cancelOrder: (orderId: string) =>
    request<OrderDetail>(`/orders/${id(orderId)}/cancel`, { method: 'POST' }),
  listInventory: (params: { q?: string; lowStock?: boolean }) =>
    request<Medicine[]>(`/inventory${query({ q: params.q, low_stock: params.lowStock })}`),
  listCustomers: (q?: string) => request<Customer[]>(`/customers${query({ q })}`),
  listCallSessions: (q?: string) => request<CallSession[]>(`/call-sessions${query({ q })}`),
}
