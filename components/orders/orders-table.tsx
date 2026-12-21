'use client'

import { EmptyRow, ErrorBanner, SkeletonRows } from '@/components/data-states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime, formatINR, formatRelative } from '@/lib/format'
import { useOrders } from '@/lib/hooks'
import type { OrderStatus } from '@/lib/types'
import { StatusBadge, STATUS_META } from './status-badge'

const COLS = 8

export function OrdersTable({
  status,
  onSelect,
}: {
  status?: OrderStatus
  onSelect: (orderId: string) => void
}) {
  const { data, error, isLoading, mutate } = useOrders(status)

  return (
    <div className="flex flex-col gap-3">
      <ErrorBanner error={error} onRetry={() => void mutate()} />
      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="pl-4">order_id</TableHead>
              <TableHead>Customer Name</TableHead>
              <TableHead>customer_phone</TableHead>
              <TableHead className="text-right">Items</TableHead>
              <TableHead className="text-right">total_bill</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>created_at</TableHead>
              <TableHead className="pr-4 text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && !data ? (
              <SkeletonRows cols={COLS} />
            ) : !data || data.length === 0 ? (
              <EmptyRow colSpan={COLS}>
                {status === 'PENDING_SHOP_APPROVAL'
                  ? 'No orders awaiting approval'
                  : status
                    ? `No ${STATUS_META[status].label.toLowerCase()} orders`
                    : 'No orders yet'}
              </EmptyRow>
            ) : (
              data.map((order) => {
                const reviewable = order.status === 'PENDING_SHOP_APPROVAL'
                return (
                  <TableRow
                    key={order.order_id}
                    className="cursor-pointer"
                    onClick={() => onSelect(order.order_id)}
                  >
                    <TableCell className="pl-4 font-mono text-sm font-medium">{order.order_id}</TableCell>
                    <TableCell className="font-medium">{order.customer_name}</TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">{order.customer_phone}</TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{order.item_count}</TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{formatINR(order.total_bill)}</TableCell>
                    <TableCell>
                      <StatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="flex flex-col leading-tight">
                        <span>{formatDateTime(order.created_at)}</span>
                        <span className="text-xs text-muted-foreground">{formatRelative(order.created_at)}</span>
                      </span>
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <Button
                        size="sm"
                        variant={reviewable ? 'default' : 'outline'}
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelect(order.order_id)
                        }}
                      >
                        {reviewable ? 'Review Order' : 'View'}
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}
