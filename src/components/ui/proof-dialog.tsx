import { Dialog } from '@/components/ui/dialog'

// Views a single photo proof (return receipt, payment slip) in a modal.
// Shared by the Sirkulasi and Denda desks — pass the data URL to open it,
// null to close.
export interface ProofDialogProps {
  url: string | null
  title: string
  onOpenChange: (open: boolean) => void
}

export function ProofDialog({ url, title, onOpenChange }: ProofDialogProps) {
  return (
    <Dialog open={url !== null} onOpenChange={onOpenChange} title={title}>
      {url && (
        <img src={url} alt={title} className="w-full rounded-control border-2 border-ink bg-canvas object-contain" />
      )}
    </Dialog>
  )
}
