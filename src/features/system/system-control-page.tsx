import { useState, type FormEvent } from 'react'
import { Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageTransition } from '@/components/ui/page-transition'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { describeError } from '@/lib/errors'
import type { SystemSettings } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useSettings, useUpdateSettings } from '@/features/system/api'

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-control border-2 border-line bg-canvas px-4 py-3">
      <div>
        <p className="font-display text-sm font-bold">{label}</p>
        <p className="text-xs text-ink/60">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-7 w-12 shrink-0 rounded-full border-2 border-ink transition-colors',
          checked ? 'bg-success' : 'bg-paper',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-5 rounded-full border-2 border-ink bg-paper transition-[left]',
            checked ? 'left-[22px]' : 'left-0.5',
          )}
        />
      </button>
    </div>
  )
}

// Kontrol Sistem — System Admin: platform switches + business-rule values
// (BR-01..06). In production these land in internal/config on the Go side.
export function SystemControlPage() {
  const { toast } = useToast()
  const { data: settings, isLoading } = useSettings()
  const updateSettings = useUpdateSettings()
  const [draft, setDraft] = useState<SystemSettings | null>(null)

  // Hydrate the editable draft once settings arrive.
  if (settings && draft === null) setDraft({ ...settings })

  function onError(err: unknown) {
    const { title, message } = describeError(err)
    toast({ tone: 'error', title, message })
  }

  function save(patch: Partial<SystemSettings>, message: string) {
    updateSettings.mutate(patch, {
      onSuccess: () => toast({ tone: 'success', title: 'Pengaturan tersimpan', message }),
      onError,
    })
  }

  function onSubmitRules(e: FormEvent) {
    e.preventDefault()
    if (!draft) return
    save(
      {
        loanDaysMahasiswa: draft.loanDaysMahasiswa,
        loanDaysDosen: draft.loanDaysDosen,
        loanQuota: draft.loanQuota,
        finePerDay: draft.finePerDay,
        renewalLimit: draft.renewalLimit,
      },
      'Nilai aturan bisnis diperbarui.',
    )
  }

  function setNum<K extends keyof SystemSettings>(key: K, value: number) {
    setDraft((d) => (d ? { ...d, [key]: value } : d))
  }

  return (
    <PageTransition>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Kontrol Sistem</h1>
        <p className="mt-1 text-sm text-ink/70">
          Sakelar platform dan nilai aturan bisnis (BR-01–06). Setiap perubahan tercatat di log aktivitas.
        </p>
      </header>

      {isLoading || !settings || !draft ? (
        <Skeleton className="h-72" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base uppercase">Sakelar Platform</CardTitle>
              <CardDescription>Berlaku seketika untuk seluruh pengguna.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ToggleRow
                label="Mode Maintenance"
                description="Menampilkan peringatan pemeliharaan pada seluruh sistem."
                checked={settings.maintenanceMode}
                onChange={(next) => save({ maintenanceMode: next }, next ? 'Mode maintenance diaktifkan.' : 'Mode maintenance dimatikan.')}
              />
              <ToggleRow
                label="Pendaftaran Anggota"
                description="Izinkan pembuatan akun baru dari halaman daftar."
                checked={settings.registrationOpen}
                onChange={(next) => save({ registrationOpen: next }, next ? 'Pendaftaran dibuka.' : 'Pendaftaran ditutup.')}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base uppercase">Aturan Bisnis</CardTitle>
              <CardDescription>Durasi pinjam, kuota, denda, dan batas perpanjangan.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmitRules} className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="hari-mhs">Durasi Mahasiswa (hari)</Label>
                    <Input id="hari-mhs" type="number" min={1} value={draft.loanDaysMahasiswa} onChange={(e) => setNum('loanDaysMahasiswa', Number(e.target.value))} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="hari-dosen">Durasi Dosen (hari)</Label>
                    <Input id="hari-dosen" type="number" min={1} value={draft.loanDaysDosen} onChange={(e) => setNum('loanDaysDosen', Number(e.target.value))} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="kuota">Kuota Pinjam Aktif</Label>
                    <Input id="kuota" type="number" min={1} value={draft.loanQuota} onChange={(e) => setNum('loanQuota', Number(e.target.value))} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="denda">Denda / Hari (Rp)</Label>
                    <Input id="denda" type="number" min={0} step={500} value={draft.finePerDay} onChange={(e) => setNum('finePerDay', Number(e.target.value))} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="perpanjangan">Batas Perpanjangan</Label>
                    <Input id="perpanjangan" type="number" min={0} value={draft.renewalLimit} onChange={(e) => setNum('renewalLimit', Number(e.target.value))} />
                  </div>
                </div>
                <Button type="submit" disabled={updateSettings.isPending} className="mt-2 self-end">
                  <Save /> {updateSettings.isPending ? 'Menyimpan…' : 'Simpan Aturan'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </PageTransition>
  )
}
