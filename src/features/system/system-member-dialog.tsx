import { useState } from 'react'
import { UserCheck, UserX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { StampBadge } from '@/components/ui/stamp-badge'
import { useToast } from '@/components/ui/toast'
import { describeError } from '@/lib/errors'
import { ROLE_LABEL, type Anggota, type Role } from '@/lib/types'
import { useSetMemberStatus, useUpdateMemberProfile, useUpdateMemberRole } from '@/features/system/api'

export interface SystemMemberDialogProps {
  member: Anggota | null
  onOpenChange: (open: boolean) => void
}

// System Admin's member overlay: edit identity fields (username, email,
// NIM/NIP, password), change role, and activate/deactivate — everything the
// old inline row actions did, now in one place behind the "Info" button.
export function SystemMemberDialog({ member, onOpenChange }: SystemMemberDialogProps) {
  const { toast } = useToast()
  const updateProfile = useUpdateMemberProfile()
  const updateRole = useUpdateMemberRole()
  const setStatus = useSetMemberStatus()

  const [form, setForm] = useState({ nama: '', email: '', nim: '', password: '' })
  const [role, setRole] = useState<Role>('user')
  const [status, setStatusState] = useState<Anggota['status']>('aktif')

  // Seed local state whenever a different member opens the dialog.
  const [prevId, setPrevId] = useState<string | null>(null)
  if (member && member.id !== prevId) {
    setPrevId(member.id)
    setForm({ nama: member.nama, email: member.email, nim: member.nim, password: '' })
    setRole(member.role)
    setStatusState(member.status)
  }

  function onError(err: unknown) {
    const { title, message } = describeError(err)
    toast({ tone: 'error', title, message })
  }

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function saveProfile() {
    if (!member) return
    updateProfile.mutate(
      { id: member.id, patch: { nama: form.nama, email: form.email, nim: form.nim, password: form.password || undefined } },
      {
        onSuccess: () => {
          onOpenChange(false)
          toast({ tone: 'success', title: 'Data tersimpan', message: `Profil ${form.nama} diperbarui.` })
        },
        onError,
      },
    )
  }

  function changeRole(next: Role) {
    if (!member || next === 'system_admin') return
    setRole(next)
    updateRole.mutate(
      { id: member.id, role: next as Exclude<Role, 'system_admin'> },
      {
        onSuccess: () => toast({ tone: 'success', title: 'Role diperbarui', message: `${member.nama} kini ${ROLE_LABEL[next]}.` }),
        onError,
      },
    )
  }

  function toggleStatus() {
    if (!member) return
    const next = status === 'aktif' ? 'nonaktif' : 'aktif'
    setStatusState(next)
    setStatus.mutate(
      { id: member.id, status: next },
      {
        onSuccess: () => toast({ tone: 'success', title: next === 'aktif' ? 'Akun diaktifkan' : 'Akun dinonaktifkan' }),
        onError,
      },
    )
  }

  return (
    <Dialog
      open={member !== null}
      onOpenChange={onOpenChange}
      title="Detail Anggota"
      description={member ? `Kelola akun ${member.nama}.` : undefined}
      className="max-w-lg"
    >
      <div className="flex max-h-[70svh] flex-col gap-4 overflow-y-auto pr-1">
        <div className="flex items-center gap-2">
          <StampBadge tone={status === 'aktif' ? 'success' : 'alert'}>Akun {status}</StampBadge>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sm-nama">Username</Label>
          <Input id="sm-nama" value={form.nama} onChange={(e) => set('nama', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sm-email">Email</Label>
            <Input id="sm-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sm-nim">NIM / NIP</Label>
            <Input id="sm-nim" value={form.nim} onChange={(e) => set('nim', e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sm-pass">Kata Sandi Baru</Label>
            <Input id="sm-pass" type="password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="Kosongkan jika tetap" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Role</Label>
            <Select value={role} onValueChange={(v) => changeRole(v as Role)}>
              <SelectTrigger aria-label="Role anggota">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">{ROLE_LABEL.user}</SelectItem>
                <SelectItem value="admin_perpustakaan">{ROLE_LABEL.admin_perpustakaan}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between gap-3 border-t-2 border-line pt-4">
          <Button
            type="button"
            variant={status === 'aktif' ? 'destructive' : 'success'}
            disabled={setStatus.isPending}
            onClick={toggleStatus}
          >
            {status === 'aktif' ? <><UserX /> Nonaktifkan</> : <><UserCheck /> Aktifkan</>}
          </Button>
          <Button type="button" onClick={saveProfile} disabled={updateProfile.isPending}>
            {updateProfile.isPending ? 'Menyimpan…' : 'Simpan'}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
