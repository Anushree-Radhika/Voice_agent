'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Loader2, Pill } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api } from '@/lib/api'
import { session, useSessionToken } from '@/lib/session'

export function LoginForm() {
  const router = useRouter()
  const token = useSessionToken()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (token) router.replace('/')
  }, [token, router])

  async function signIn(emailValue: string, passwordValue: string) {
    setSubmitting(true)
    setError(null)
    try {
      const res = await api.login(emailValue, passwordValue)
      session.set(res.access_token, res.admin)
      router.replace('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed')
      setSubmitting(false)
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void signIn(email.trim(), password)
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="flex flex-col gap-3">
        <div className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Pill className="size-5" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1">
          <CardTitle className="text-xl font-semibold">Harish &amp; Company</CardTitle>
          <CardDescription>Sign in to verify voice orders and manage stock.</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@harishandcompany.in"
              className="h-10"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10"
            />
          </div>
          {error && (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" className="h-10" disabled={submitting}>
            {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
            Sign in
          </Button>
        </form>

        {process.env.NODE_ENV === 'development' && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Development seed account:{' '}
            <span className="font-mono text-foreground">admin@harishandcompany.in</span> /{' '}
            <span className="font-mono text-foreground">harish@123</span>
          </p>
        )}
      </CardContent>
    </Card>
  )
}
