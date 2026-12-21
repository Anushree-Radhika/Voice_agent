import type { Metadata } from 'next'
import { LoginForm } from '@/components/login-form'

export const metadata: Metadata = {
  title: 'Sign in · Harish & Company',
}

export default function LoginPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted px-4 py-12">
      <LoginForm />
    </main>
  )
}
