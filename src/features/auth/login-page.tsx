import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { LogIn } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toast'
import { describeError } from '@/lib/errors'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/lib/mock/db'
import { useSession } from '@/lib/session'
import { ROLE_LABEL, type Role } from '@/lib/types'
import { AuthShell } from '@/features/auth/auth-shell'
import { HOME_BY_ROLE } from '@/app/nav-items'

export function LoginPage() {
  const { login } = useSession()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)

  async function signIn(emailValue: string, passwordValue: string) {
    setPending(true)
    try {
      const member = await login(emailValue, passwordValue)
      toast({ tone: 'success', title: 'Selamat datang', message: member.nama })
      void navigate({ to: HOME_BY_ROLE[member.role] })
    } catch (err) {
      const { title, message } = describeError(err)
      toast({ tone: 'error', title, message })
    } finally {
      setPending(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void signIn(email, password)
  }

  return (
    <AuthShell title="Masuk" subtitle="Gunakan akun perpustakaan FST Anda.">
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
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Kata Sandi</Label>
            <Link to="/forgot-password" className="font-mono text-[11px] uppercase tracking-wider text-primary underline">
              Lupa kata sandi?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>
        <Button type="submit" disabled={pending} className="mt-2 w-full">
          <LogIn /> {pending ? 'Memproses…' : 'Masuk'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-ink/70">
        Belum punya akun?{' '}
        <Link to="/register" className="font-bold text-primary underline">
          Daftar
        </Link>
      </p>

      <div className="mt-6 border-t-2 border-line pt-4">
        <p className="font-mono text-[10px] uppercase tracking-widest text-ink/50">
          Akun demo (kata sandi: {DEMO_PASSWORD})
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {(Object.keys(DEMO_ACCOUNTS) as Role[]).map((r) => (
            <Button
              key={r}
              type="button"
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() => void signIn(DEMO_ACCOUNTS[r].email, DEMO_ACCOUNTS[r].password)}
            >
              {ROLE_LABEL[r]}
            </Button>
          ))}
        </div>
      </div>
    </AuthShell>
  )
}
