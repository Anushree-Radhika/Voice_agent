'use client'

import { useState } from 'react'
import { EmptyRow, ErrorBanner, SearchInput, SkeletonRows } from '@/components/data-states'
import { PageHeader } from '@/components/page-header'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatINR } from '@/lib/format'
import { useDebounced, useInventory } from '@/lib/hooks'
import { cn } from '@/lib/utils'

const COLS = 6
const LOW_STOCK = 10

export function InventoryView() {
  const [search, setSearch] = useState('')
  const [lowStock, setLowStock] = useState(false)
  const q = useDebounced(search.trim())
  const { data, error, isLoading, mutate } = useInventory(q, lowStock)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Inventory" description={`Medicine catalogue. Items under ${LOW_STOCK} units are flagged.`} />

      <div className="flex items-center justify-between gap-4">
        <SearchInput
          value={search}
          onChange={setSearch}
          label="Search medicines"
          placeholder="Search by name or medicine_id…"
        />
        <div className="flex items-center gap-2">
          <Switch id="low-stock" checked={lowStock} onCheckedChange={setLowStock} />
          <Label htmlFor="low-stock">Low stock only</Label>
        </div>
      </div>

      <ErrorBanner error={error} onRetry={() => void mutate()} />

      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="pl-4">medicine_id</TableHead>
              <TableHead>name</TableHead>
              <TableHead>pack_size</TableHead>
              <TableHead className="text-right">price</TableHead>
              <TableHead className="text-right">stock_qty</TableHead>
              <TableHead className="pr-4">description</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && !data ? (
              <SkeletonRows cols={COLS} />
            ) : !data || data.length === 0 ? (
              <EmptyRow colSpan={COLS}>{q || lowStock ? 'No medicines match these filters' : 'No medicines yet'}</EmptyRow>
            ) : (
              data.map((m) => {
                const low = m.stock_qty < LOW_STOCK
                return (
                  <TableRow key={m.medicine_id} className={cn(low && 'bg-destructive/5 hover:bg-destructive/10')}>
                    <TableCell className="pl-4 font-mono text-sm">{m.medicine_id}</TableCell>
                    <TableCell className="font-medium">{m.name}</TableCell>
                    <TableCell className="text-muted-foreground">{m.pack_size}</TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{formatINR(m.price)}</TableCell>
                    <TableCell
                      className={cn('text-right font-mono tabular-nums', low && 'font-semibold text-destructive')}
                    >
                      {m.stock_qty}
                      {low && <span className="sr-only"> (low stock)</span>}
                    </TableCell>
                    <TableCell className="max-w-xs truncate pr-4 text-sm text-muted-foreground">
                      {m.description ?? '—'}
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
