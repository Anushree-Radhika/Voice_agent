'use client'

import { CheckCircle2, Clock, IndianRupee, PhoneCall } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { formatINR } from '@/lib/format'
import { useSummary } from '@/lib/hooks'
import { cn } from '@/lib/utils'

export function KpiCards() {
  const { data, isLoading } = useSummary()

  const cards = [
    {
      label: 'Pending Shop Approval',
      value: data?.pending_shop_approval,
      icon: Clock,
      emphasis: (data?.pending_shop_approval ?? 0) > 0,
    },
    { label: 'Awaiting Customer Confirmation', value: data?.pending_customer_confirm, icon: PhoneCall },
    { label: 'Confirmed Orders', value: data?.confirmed, icon: CheckCircle2 },
    {
      label: 'Total Bill Value',
      value: data ? formatINR(data.total_bill_value) : undefined,
      icon: IndianRupee,
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, emphasis }) => (
        <Card
          key={label}
          className={cn('flex flex-col gap-3 px-5 py-4', emphasis && 'ring-2 ring-warning')}
        >
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{label}</span>
            <Icon className="size-4" aria-hidden="true" />
          </div>
          <span className="font-mono text-2xl font-medium tabular-nums">
            {isLoading || value === undefined ? (
              <span className="inline-block h-7 w-16 animate-pulse rounded bg-muted align-middle" />
            ) : (
              value
            )}
          </span>
        </Card>
      ))}
    </div>
  )
}
