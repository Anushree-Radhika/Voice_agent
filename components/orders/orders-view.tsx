'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { refreshOrderData, useSummary } from '@/lib/hooks'
import { ORDER_STATUSES, type OrderStatus } from '@/lib/types'
import { KpiCards } from './kpi-cards'
import { OrderDrawer } from './order-drawer'
import { OrdersTable } from './orders-table'
import { STATUS_META } from './status-badge'

type Filter = OrderStatus | 'ALL'

export function OrdersView() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [filter, setFilter] = useState<Filter>('PENDING_SHOP_APPROVAL')
  const [refreshing, setRefreshing] = useState(false)
  const { data: summary } = useSummary()

  // The open order lives in the URL so other pages (e.g. Call Sessions) can deep-link into it.
  const selectedId = searchParams.get('order')
  function selectOrder(orderId: string | null) {
    const params = new URLSearchParams(searchParams.toString())
    if (orderId) params.set('order', orderId)
    else params.delete('order')
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  async function refresh() {
    setRefreshing(true)
    await refreshOrderData()
    setRefreshing(false)
  }

  const counts: Partial<Record<Filter, number>> = {
    PENDING_SHOP_APPROVAL: summary?.pending_shop_approval,
    PENDING_CUSTOMER_CONFIRM: summary?.pending_customer_confirm,
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Orders Verification Queue"
        description="Voice-call orders captured by the agent. Refreshes every 10 seconds."
      >
        <Button variant="outline" onClick={() => void refresh()} disabled={refreshing}>
          <RefreshCw className={refreshing ? 'animate-spin' : undefined} aria-hidden="true" />
          Refresh
        </Button>
      </PageHeader>

      <KpiCards />

      <div className="flex flex-col gap-3">
        <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}>
          <TabsList className="h-9">
            {[...ORDER_STATUSES, 'ALL' as const].map((status) => (
              <TabsTrigger key={status} value={status} className="gap-2 px-3">
                {status === 'ALL' ? 'All' : STATUS_META[status].label}
                {counts[status] ? (
                  <span className="rounded bg-foreground/10 px-1.5 font-mono text-xs">{counts[status]}</span>
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <OrdersTable status={filter === 'ALL' ? undefined : filter} onSelect={selectOrder} />
      </div>

      <OrderDrawer orderId={selectedId} onClose={() => selectOrder(null)} />
    </div>
  )
}
