'use client'

import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatINR } from '@/lib/format'
import type { OrderItem } from '@/lib/types'
import { cn } from '@/lib/utils'

export function LineItemsTable({
  items,
  editable,
  qty,
  onChange,
}: {
  items: OrderItem[]
  editable: boolean
  qty: Record<string, number>
  onChange: (medicineId: string, value: number) => void
}) {
  const total = items.reduce((sum, i) => sum + i.unit_price * (qty[i.medicine_id] || 0), 0)

  return (
    <div className="overflow-hidden rounded-md border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead className="pl-3">Medicine</TableHead>
            <TableHead className="text-right">stock_qty</TableHead>
            <TableHead className="text-right">requested_qty</TableHead>
            <TableHead className="w-28 text-right">approved_qty</TableHead>
            <TableHead className="text-right">unit_price</TableHead>
            <TableHead className="pr-3 text-right">line_total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => {
            const value = qty[item.medicine_id] ?? 0
            const short = item.requested_qty > item.stock_qty
            const outOfStock = item.stock_qty === 0
            const overStock = value > item.stock_qty
            const overRequested = value > item.requested_qty
            return (
              <TableRow key={item.item_id} className={cn(editable && short && 'bg-warning/10 hover:bg-warning/15')}>
                <TableCell className="pl-3">
                  <span className="flex flex-col leading-tight">
                    <span className="font-medium">{item.name}</span>
                    <span className="text-xs text-muted-foreground">
                      <span className="font-mono">{item.medicine_id}</span> · {item.pack_size}
                    </span>
                  </span>
                </TableCell>
                <TableCell
                  className={cn(
                    'text-right font-mono tabular-nums',
                    editable && outOfStock && 'font-semibold text-destructive',
                    editable && short && !outOfStock && 'font-semibold text-warning-foreground',
                  )}
                >
                  {item.stock_qty}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">{item.requested_qty}</TableCell>
                <TableCell className="text-right">
                  {editable ? (
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={Math.min(item.requested_qty, item.stock_qty)}
                      step={1}
                      value={Number.isFinite(value) ? value : ''}
                      onChange={(e) => onChange(item.medicine_id, e.target.value === '' ? 0 : Number(e.target.value))}
                      aria-label={`Approved quantity for ${item.name}`}
                      aria-invalid={overStock || overRequested || undefined}
                      className="h-8 text-right font-mono tabular-nums"
                    />
                  ) : (
                    <span className="font-mono tabular-nums">{item.approved_qty ?? '—'}</span>
                  )}
                </TableCell>
                <TableCell className="text-right font-mono text-sm tabular-nums">{formatINR(item.unit_price)}</TableCell>
                <TableCell className="pr-3 text-right font-mono text-sm font-medium tabular-nums">
                  {formatINR(item.unit_price * value)}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
        <TableFooter>
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={5} className="pl-3 text-right font-semibold">
              Total Bill
            </TableCell>
            <TableCell className="pr-3 text-right font-mono text-base font-semibold tabular-nums">
              {formatINR(total)}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  )
}
