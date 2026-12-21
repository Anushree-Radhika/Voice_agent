'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { api } from '@/lib/api'
import { refreshOrderData } from '@/lib/hooks'

export function CancelOrderDialog({
  orderId,
  onCancelled,
  disabled,
}: {
  orderId: string
  onCancelled: () => void
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)

  async function cancel() {
    setPending(true)
    try {
      await api.cancelOrder(orderId)
      toast.success(`${orderId} cancelled`)
      setOpen(false)
      await refreshOrderData()
      onCancelled()
    } catch (err) {
      toast.error('Could not cancel order', {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <Button variant="destructive" size="lg" onClick={() => setOpen(true)} disabled={disabled}>
        Cancel Order
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel {orderId}?</DialogTitle>
            <DialogDescription>
              The order will be marked cancelled and its customer confirmation link will stop working. This cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" disabled={pending} />}>Keep Order</DialogClose>
            <Button variant="destructive" onClick={() => void cancel()} disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Cancel Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
