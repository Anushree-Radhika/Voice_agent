import { Check, Circle, X } from 'lucide-react'
import { formatDateTime } from '@/lib/format'
import type { OrderDetail } from '@/lib/types'
import { cn } from '@/lib/utils'

type StepState = 'done' | 'pending' | 'cancelled'

export function VerificationTimeline({ order }: { order: OrderDetail }) {
  const cancelled = order.status === 'CANCELLED'
  const steps: { title: string; detail: string; state: StepState }[] = [
    {
      title: 'Step 1 · Shopkeeper Approval',
      detail: order.shop_verified_at
        ? `${order.shop_verified_by ?? 'Shop admin'} · ${formatDateTime(order.shop_verified_at)}`
        : cancelled
          ? 'Not approved'
          : 'Waiting for shop to verify stock and quantities',
      state: order.shop_verified_at ? 'done' : cancelled ? 'cancelled' : 'pending',
    },
    {
      title: 'Step 2 · Customer Confirmation',
      detail: order.customer_verified_at
        ? `Confirmed by customer · ${formatDateTime(order.customer_verified_at)}`
        : cancelled
          ? `Order cancelled · ${formatDateTime(order.cancelled_at)}`
          : order.shop_verified_at
            ? 'Confirmation link sent to customer'
            : 'Starts after shop approval',
      state: order.customer_verified_at ? 'done' : cancelled ? 'cancelled' : 'pending',
    },
  ]

  return (
    <section aria-labelledby="timeline-heading" className="flex flex-col gap-3">
      <h3 id="timeline-heading" className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Two-Party Verification
      </h3>
      <ol className="flex flex-col">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full border',
                  step.state === 'done' && 'border-success bg-success text-success-foreground',
                  step.state === 'cancelled' && 'border-destructive/40 bg-destructive/10 text-destructive',
                  step.state === 'pending' && 'border-border bg-card text-muted-foreground',
                )}
              >
                {step.state === 'done' ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : step.state === 'cancelled' ? (
                  <X className="size-3.5" aria-hidden="true" />
                ) : (
                  <Circle className="size-2.5" aria-hidden="true" />
                )}
              </span>
              {index < steps.length - 1 && <span className="h-6 w-px bg-border" aria-hidden="true" />}
            </div>
            <div className="flex flex-col pb-3 leading-tight">
              <span className="text-sm font-medium">{step.title}</span>
              <span className="text-xs text-muted-foreground">{step.detail}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
