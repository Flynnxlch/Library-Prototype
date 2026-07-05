import { useState, type FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { MailCheck, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import * as api from '@/lib/mock/api'
import { AuthShell } from '@/features/auth/auth-shell'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    try {
      await api.forgotPassword(email)
      setSent(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthShell title="Lupa Kata Sandi" subtitle="Kami akan mengirim tautan reset ke email Anda.">
      {sent ? (
        <div className="rounded-card border-2 border-line bg-canvas p-5 text-center">
          <MailCheck className="mx-auto size-8 text-success" />
          <p className="mt-3 font-display text-sm font-bold">Permintaan terkirim</p>
          <p className="mt-1 text-sm text-ink/70">
            Jika <span className="font-mono text-xs">{email}</span> terdaftar, tautan reset kata sandi akan dikirim ke
            kotak masuk Anda.
          </p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@fst.ac.id"
            />
          </div>
          <Button type="submit" disabled={pending} className="mt-2 w-full">
            <Send /> {pending ? 'Mengirim…' : 'Kirim Tautan Reset'}
          </Button>
        </form>
      )}

      <p className="mt-5 text-center text-sm text-ink/70">
        Ingat kata sandi Anda?{' '}
        <Link to="/login" className="font-bold text-primary underline">
          Masuk
        </Link>
      </p>
    </AuthShell>
  )
}
