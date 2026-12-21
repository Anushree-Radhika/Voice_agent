'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { ClipboardCheck, LogOut, Package, PhoneCall, Pill, Users } from 'lucide-react'
import { useHealth, useSummary } from '@/lib/hooks'
import { session, useSessionAdmin, useSessionToken } from '@/lib/session'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/', label: 'Orders Queue', icon: ClipboardCheck },
  { href: '/call-sessions', label: 'Call Sessions', icon: PhoneCall },
  { href: '/inventory', label: 'Inventory', icon: Package },
  { href: '/customers', label: 'Customers', icon: Users },
] as const

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const token = useSessionToken()

  useEffect(() => {
    if (token === null) router.replace('/login')
  }, [token, router])

  if (!token) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        Checking session…
      </div>
    )
  }

  return (
    <div className="flex min-h-svh">
      <Sidebar
        onLogout={() => {
          session.clear()
          router.replace('/login')
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader />
        <main className="flex-1 px-8 py-6">{children}</main>
      </div>
    </div>
  )
}

function Sidebar({ onLogout }: { onLogout: () => void }) {
  const pathname = usePathname()
  const { data: summary } = useSummary()
  const pending = summary?.pending_shop_approval ?? 0

  return (
    <aside className="sticky top-0 flex h-svh w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-5">
        <div className="flex size-7 items-center justify-center rounded bg-sidebar-primary text-sidebar-primary-foreground">
          <Pill className="size-4" aria-hidden="true" />
        </div>
        <span className="text-sm font-semibold tracking-tight">harishandcompany</span>
      </div>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-1 p-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
                active
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {href === '/' && pending > 0 && (
                <span
                  className="flex h-5 min-w-5 items-center justify-center rounded-full bg-warning px-1.5 font-mono text-xs font-semibold text-warning-foreground"
                  aria-label={`${pending} pending shop approval`}
                >
                  {pending}
                </span>
              )}
            </Link>
          )
        })}
      </nav>
      <div className="border-t border-sidebar-border p-3">
        <button
          type="button"
          onClick={onLogout}
          className="flex h-9 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Logout
        </button>
      </div>
    </aside>
  )
}

function HealthIndicator() {
  const { data, error, isLoading } = useHealth()
  const state = isLoading && !data ? 'checking' : error || !data ? 'down' : data.database ? 'up' : 'degraded'
  const meta = {
    checking: { label: 'Checking backend…', dot: 'bg-muted-foreground' },
    up: { label: 'Backend online', dot: 'bg-success' },
    degraded: { label: 'Database unreachable', dot: 'bg-warning' },
    down: { label: 'Backend offline', dot: 'bg-destructive' },
  }[state]

  return (
    <span
      role="status"
      className="flex items-center gap-2 rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground"
    >
      <span className={cn('size-2 rounded-full', meta.dot, state === 'up' && 'animate-pulse')} aria-hidden="true" />
      {meta.label}
    </span>
  )
}

function TopHeader() {
  const admin = useSessionAdmin()
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-card/95 px-8 backdrop-blur">
      <div className="flex items-center gap-3">
        <span className="text-base font-semibold">Harish &amp; Company</span>
        <HealthIndicator />
      </div>
      {admin && (
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end leading-tight">
            <span className="text-sm font-medium">{admin.name}</span>
            <span className="text-xs text-muted-foreground">{admin.role.replaceAll('_', ' ').toLowerCase()}</span>
          </div>
          <div
            className="flex size-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground"
            aria-hidden="true"
          >
            {admin.name
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')}
          </div>
        </div>
      )}
    </header>
  )
}
