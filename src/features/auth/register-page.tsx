import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toast'
import { describeError } from '@/lib/errors'
import { useSession } from '@/lib/session'
import { AuthShell } from '@/features/auth/auth-shell'

export function RegisterPage() {
  const { register } = useSession()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ nama: '', email: '', nim: '', password: '', confirm: '' })
  const [pending, setPending] = useState(false)

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (form.password !== form.confirm) {
      toast({ tone: 'error', title: 'Kata sandi tidak sama', message: 'Ulangi konfirmasi kata sandi Anda.' })
      return
    }
    setPending(true)
    try {
      await register({ nama: form.nama, email: form.email, nim: form.nim, password: form.password })
      toast({ tone: 'success', title: 'Pendaftaran berhasil', message: 'Selamat datang di Lana-Boken.' })
      void navigate({ to: '/dashboard' })
    } catch (err) {
      const { title, message } = describeError(err)
      toast({ tone: 'error', title, message })
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthShell title="Daftar" subtitle="Buat akun anggota perpustakaan (role: User).">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nama">Nama Lengkap</Label>
          <Input id="nama" required value={form.nama} onChange={(e) => set('nama', e.target.value)} placeholder="Nama sesuai KTM" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nim">NIM / NIP</Label>
          <Input id="nim" required value={form.nim} onChange={(e) => set('nim', e.target.value)} placeholder="1122xxxxxxx" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="nama@fst.ac.id" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Kata Sandi</Label>
          <Input id="password" type="password" required autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="Minimal 6 karakter" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="confirm">Konfirmasi Kata Sandi</Label>
          <Input id="confirm" type="password" required autoComplete="new-password" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} placeholder="Ulangi kata sandi" />
        </div>
        <Button type="submit" disabled={pending} className="mt-2 w-full">
          <UserPlus /> {pending ? 'Memproses…' : 'Daftar'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-ink/70">
        Sudah punya akun?{' '}
        <Link to="/login" className="font-bold text-primary underline">
          Masuk
        </Link>
      </p>
    </AuthShell>
  )
}
