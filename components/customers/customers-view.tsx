'use client'

import { useState } from 'react'
import { EmptyRow, ErrorBanner, SearchInput, SkeletonRows } from '@/components/data-states'
import { PageHeader } from '@/components/page-header'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/format'
import { useCustomers, useDebounced } from '@/lib/hooks'

const COLS = 6

export function CustomersView() {
  const [search, setSearch] = useState('')
  const q = useDebounced(search.trim())
  const { data, error, isLoading, mutate } = useCustomers(q)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Customers" description="Pharmacies, clinics, and individuals who order by phone." />

      <SearchInput
        value={search}
        onChange={setSearch}
        label="Search customers"
        placeholder="Search name, phone, shop or address…"
      />

      <ErrorBanner error={error} onRetry={() => void mutate()} />

      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="pl-4">customer_id</TableHead>
              <TableHead>name</TableHead>
              <TableHead>phone</TableHead>
              <TableHead>shop_or_clinic_name</TableHead>
              <TableHead>address</TableHead>
              <TableHead className="pr-4">created_at</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && !data ? (
              <SkeletonRows cols={COLS} />
            ) : !data || data.length === 0 ? (
              <EmptyRow colSpan={COLS}>{q ? `No customers match “${q}”` : 'No customers yet'}</EmptyRow>
            ) : (
              data.map((c) => (
                <TableRow key={c.customer_id}>
                  <TableCell className="pl-4 font-mono text-sm">{c.customer_id}</TableCell>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="font-mono text-sm">{c.phone}</TableCell>
                  <TableCell>{c.shop_or_clinic_name ?? '—'}</TableCell>
                  <TableCell className="max-w-xs truncate text-sm text-muted-foreground">{c.address ?? '—'}</TableCell>
                  <TableCell className="pr-4 text-sm">{formatDate(c.created_at)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}
