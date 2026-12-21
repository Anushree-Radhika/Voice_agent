'use client'

import Link from 'next/link'
import { useState } from 'react'
import { EmptyRow, ErrorBanner, SearchInput, SkeletonRows } from '@/components/data-states'
import { StatusBadge } from '@/components/orders/status-badge'
import { PageHeader } from '@/components/page-header'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime, formatRelative } from '@/lib/format'
import { useCallSessions, useDebounced } from '@/lib/hooks'
import type { CallStatus, TokenStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

const COLS = 7

const CALL_STATUS: Record<CallStatus, { label: string; className: string }> = {
  ACTIVE: { label: 'Active', className: 'border-primary/40 bg-accent text-accent-foreground' },
  COMPLETED: { label: 'Completed', className: 'bg-success text-success-foreground' },
  DROPPED: { label: 'Dropped', className: 'bg-destructive/10 text-destructive' },
}

const TOKEN_STATUS: Record<TokenStatus, { label: string; className: string }> = {
  ACTIVE: { label: 'Active', className: 'bg-warning text-warning-foreground' },
  USED: { label: 'Used', className: 'bg-success/15 text-foreground' },
  EXPIRED: { label: 'Expired', className: 'bg-muted text-muted-foreground' },
}

export function CallSessionsView() {
  const [search, setSearch] = useState('')
  const q = useDebounced(search.trim())
  const { data, error, isLoading, isValidating, mutate } = useCallSessions(q)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Call Sessions"
        description="Live voice-agent calls and their customer confirmation tokens. Refreshes every 10 seconds."
      >
        <span className="flex items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
          <span
            className={cn('size-2 rounded-full bg-success', isValidating && 'animate-pulse')}
            aria-hidden="true"
          />
          {isValidating ? 'Refreshing…' : 'Live'}
        </span>
      </PageHeader>

      <SearchInput
        value={search}
        onChange={setSearch}
        label="Search call sessions"
        placeholder="Search session ID, phone, or order ID…"
      />

      <ErrorBanner error={error} onRetry={() => void mutate()} />

      <Card className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="pl-4">session_id</TableHead>
              <TableHead>customer_phone</TableHead>
              <TableHead>draft_order_id</TableHead>
              <TableHead>call_status</TableHead>
              <TableHead>token_status</TableHead>
              <TableHead>created_at</TableHead>
              <TableHead className="pr-4">expires_at</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && !data ? (
              <SkeletonRows cols={COLS} />
            ) : !data || data.length === 0 ? (
              <EmptyRow colSpan={COLS}>{q ? `No sessions match “${q}”` : 'No call sessions yet'}</EmptyRow>
            ) : (
              data.map((s) => {
                const call = CALL_STATUS[s.call_status]
                const token = TOKEN_STATUS[s.token_status]
                return (
                  <TableRow key={s.session_id}>
                    <TableCell className="max-w-48 truncate pl-4 font-mono text-xs" title={s.session_id}>
                      {s.session_id}
                    </TableCell>
                    <TableCell className="font-mono text-sm">{s.customer_phone}</TableCell>
                    <TableCell>
                      {s.draft_order_id && s.order_status ? (
                        <span className="flex items-center gap-2">
                          <Link
                            href={`/?order=${encodeURIComponent(s.draft_order_id)}`}
                            className="font-mono text-sm font-medium text-primary underline-offset-4 hover:underline"
                          >
                            {s.draft_order_id}
                          </Link>
                          <StatusBadge status={s.order_status} />
                        </span>
                      ) : (
                        <span className="text-sm text-muted-foreground">
                          {s.draft_order_id ? `${s.draft_order_id} (not found)` : '—'}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={cn('font-medium', call.className)}>{call.label}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={cn('font-medium', token.className)}
                        title={s.token_used_at ? `Used ${formatDateTime(s.token_used_at)}` : undefined}
                      >
                        {token.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="flex flex-col leading-tight">
                        <span>{formatDateTime(s.created_at)}</span>
                        <span className="text-xs text-muted-foreground">{formatRelative(s.created_at)}</span>
                      </span>
                    </TableCell>
                    <TableCell className="pr-4 text-sm">{formatDateTime(s.expires_at)}</TableCell>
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
