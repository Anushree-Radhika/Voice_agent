'use client'

import { useEffect, useState } from 'react'
import useSWR, { mutate } from 'swr'
import { api } from './api'
import type { OrderStatus } from './types'

const POLL_MS = 10_000

export function useHealth() {
  return useSWR(['health'], () => api.health(), {
    refreshInterval: 15_000,
    shouldRetryOnError: false,
  })
}

export function useSummary() {
  return useSWR(['summary'], () => api.getSummary(), { refreshInterval: POLL_MS })
}

export function useOrders(status?: OrderStatus) {
  return useSWR(['orders', status ?? 'ALL'], () => api.listOrders(status), {
    refreshInterval: POLL_MS,
    keepPreviousData: true,
  })
}

export function useOrder(orderId: string | null) {
  return useSWR(orderId ? ['order', orderId] : null, () => api.getOrder(orderId!))
}

export function useInventory(q: string, lowStock: boolean) {
  return useSWR(['inventory', q, lowStock], () => api.listInventory({ q, lowStock }), {
    keepPreviousData: true,
  })
}

export function useCustomers(q: string) {
  return useSWR(['customers', q], () => api.listCustomers(q), { keepPreviousData: true })
}

export function useCallSessions(q: string) {
  return useSWR(['call-sessions', q], () => api.listCallSessions(q), {
    refreshInterval: POLL_MS,
    keepPreviousData: true,
  })
}

export function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const handle = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(handle)
  }, [value, delay])
  return debounced
}

const ORDER_KEYS = new Set(['summary', 'orders', 'order', 'inventory', 'call-sessions'])

/** Revalidates everything an order transition can change, including stock and token state. */
export function refreshOrderData() {
  return mutate((key) => Array.isArray(key) && ORDER_KEYS.has(key[0] as string))
}
