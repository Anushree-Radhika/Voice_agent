import { Badge } from '@/components/ui/badge'
import type { OrderStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

export const STATUS_META: Record<OrderStatus, { label: string; className: string }> = {
  PENDING_SHOP_APPROVAL: {
    label: 'Pending Shop Approval',
    className: 'bg-warning text-warning-foreground',
  },
  PENDING_CUSTOMER_CONFIRM: {
    label: 'Awaiting Customer',
    className: 'border-primary/40 bg-accent text-accent-foreground',
  },
  CONFIRMED: {
    label: 'Confirmed',
    className: 'bg-success text-success-foreground',
  },
  CANCELLED: {
    label: 'Cancelled',
    className: 'bg-destructive/10 text-destructive',
  },
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = STATUS_META[status]
  return <Badge className={cn('font-medium', meta.className)}>{meta.label}</Badge>
}
