import type { Metadata } from 'next'
import { InventoryView } from '@/components/inventory/inventory-view'

export const metadata: Metadata = { title: 'Inventory · Harish & Company' }

export default function InventoryPage() {
  return <InventoryView />
}
