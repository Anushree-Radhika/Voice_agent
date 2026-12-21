'use client'

import { useState } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { ErrorBanner } from '@/components/data-states'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { refreshOrderData, useOrder } from '@/lib/hooks'
import type { OrderDetail } from '@/lib/types'
import { CancelOrderDialog } from './cancel-order-dialog'
import { LineItemsTable } from './line-items-table'
import { StatusBadge } from './status-badge'
import { VerificationTimeline } from './verification-timeline'

export function OrderDrawer({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  const { data: order, error, isLoading, mutate } = useOrder(orderId)

  return (
    <Sheet open={orderId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-3xl">
        <SheetHeader className="border-b px-6 py-4">
          <div className="flex items-center gap-3">
            <SheetTitle className="font-mono text-lg">{orderId}</SheetTitle>
            {order && <StatusBadge status={order.status} />}
          </div>
          <SheetDescription>
            {order ? `Captured ${formatDateTime(order.created_at)}` : 'Loading order…'}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {error ? (
            <ErrorBanner error={error} onRetry={() => void mutate()} />
          ) : isLoading || !order ? (
            <DrawerSkeleton />
          ) : (
            // Keyed so edited quantities reset when a different order (or a refreshed status) loads.
            <OrderBody key={`${order.order_id}-${order.status}`} order={order} onDone={onClose} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function OrderBody({ order, onDone }: { order: OrderDetail; onDone: () => void }) {
  const editable = order.status === 'PENDING_SHOP_APPROVAL'
  const [qty, setQty] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      order.items.map((i) => [
        i.medicine_id,
        i.approved_qty ?? (editable ? Math.min(i.requested_qty, i.stock_qty) : i.requested_qty),
      ]),
    ),
  )
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const invalid = order.items.some((i) => {
    const q = qty[i.medicine_id]
    return !Number.isInteger(q) || q < 0 || q > i.requested_qty || q > i.stock_qty
  })
  const totalUnits = Object.values(qty).reduce((a, b) => a + (b || 0), 0)

  async function approve() {
    setSubmitting(true)
    setFormError(null)
    try {
      await api.shopApprove(
        order.order_id,
        order.items.map((i) => ({ medicine_id: i.medicine_id, approved_qty: qty[i.medicine_id] })),
      )
      toast.success(`${order.order_id} approved`, { description: 'Sent to customer for confirmation.' })
      await refreshOrderData()
      onDone()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Approval failed'
      setFormError(message)
      toast.error('Could not approve order', { description: message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="customer-heading" className="grid grid-cols-5 gap-5">
        <div className="col-span-2 flex flex-col gap-3">
          <h3 id="customer-heading" className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Customer
          </h3>
          <dl className="flex flex-col gap-2.5 text-sm">
            <Field label="Name" value={order.customer_name} />
            {order.shop_or_clinic_name && <Field label="Shop / Clinic" value={order.shop_or_clinic_name} />}
            <Field label="Phone" value={order.customer_phone} mono />
            <Field label="Address" value={order.address ?? '—'} />
          </dl>
        </div>
        <div className="col-span-3 flex flex-col gap-3">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Voice Call Transcript</h3>
          <div
            tabIndex={0}
            aria-label="Voice call transcript"
            className="h-44 overflow-y-auto rounded-md border bg-muted/40 px-3 py-2.5 font-mono text-xs leading-relaxed whitespace-pre-wrap"
          >
            {order.call_transcript || 'No transcript recorded for this call.'}
          </div>
        </div>
      </section>

      <section aria-labelledby="items-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 id="items-heading" className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Line Items
          </h3>
          {order.items.some((i) => i.requested_qty > i.stock_qty) && editable && (
            <span className="flex items-center gap-1.5 text-xs font-medium text-destructive">
              <AlertTriangle className="size-3.5" aria-hidden="true" />
              Some items exceed available stock
            </span>
          )}
        </div>
        <LineItemsTable
          items={order.items}
          editable={editable}
          qty={qty}
          onChange={(medicineId, value) => setQty((prev) => ({ ...prev, [medicineId]: value }))}
        />
      </section>

      <VerificationTimeline order={order} />

      {formError && <ErrorBanner error={new Error(formError)} />}

      {editable && (
        <div className="sticky bottom-0 -mx-6 -mb-5 flex items-center justify-between gap-3 border-t bg-popover px-6 py-4">
          <CancelOrderDialog orderId={order.order_id} onCancelled={onDone} disabled={submitting} />
          <Button size="lg" onClick={() => void approve()} disabled={submitting || invalid || totalUnits === 0}>
            {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
            Approve &amp; Send to Customer
          </Button>
        </div>
      )}
    </div>
  )
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={mono ? 'font-mono' : 'text-pretty'}>{value}</dd>
    </div>
  )
}

function DrawerSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-44 w-full" />
      <Skeleton className="h-56 w-full" />
      <Skeleton className="h-20 w-full" />
    </div>
  )
}
