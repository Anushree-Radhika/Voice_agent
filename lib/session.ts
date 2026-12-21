'use client'

import { useMemo, useSyncExternalStore } from 'react'
import type { Admin } from './types'

const TOKEN_KEY = 'hc_token'
const ADMIN_KEY = 'hc_admin'
const SESSION_EVENT = 'hc-session-change'

function notify() {
  window.dispatchEvent(new Event(SESSION_EVENT))
}

export const session = {
  getToken(): string | null {
    if (typeof window === 'undefined') return null
    return window.localStorage.getItem(TOKEN_KEY)
  },
  getAdminRaw(): string | null {
    if (typeof window === 'undefined') return null
    return window.localStorage.getItem(ADMIN_KEY)
  },
  set(token: string, admin: Admin) {
    window.localStorage.setItem(TOKEN_KEY, token)
    window.localStorage.setItem(ADMIN_KEY, JSON.stringify(admin))
    notify()
  },
  clear() {
    if (typeof window === 'undefined') return
    window.localStorage.removeItem(TOKEN_KEY)
    window.localStorage.removeItem(ADMIN_KEY)
    notify()
  },
}

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener(SESSION_EVENT, callback)
  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener(SESSION_EVENT, callback)
  }
}

/** `undefined` until hydrated on the client, then the token or `null`. */
export function useSessionToken(): string | null | undefined {
  return useSyncExternalStore(subscribe, session.getToken, () => undefined)
}

export function useSessionAdmin(): Admin | null {
  const raw = useSyncExternalStore(subscribe, session.getAdminRaw, () => null)
  return useMemo(() => {
    if (!raw) return null
    try {
      return JSON.parse(raw) as Admin
    } catch {
      return null
    }
  }, [raw])
}
