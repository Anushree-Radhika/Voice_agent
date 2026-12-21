import type { Metadata } from 'next'
import { CallSessionsView } from '@/components/call-sessions/call-sessions-view'

export const metadata: Metadata = { title: 'Call Sessions · Harish & Company' }

export default function CallSessionsPage() {
  return <CallSessionsView />
}
