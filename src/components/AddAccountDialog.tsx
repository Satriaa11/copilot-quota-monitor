import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useAccountsStore } from '@/store/accounts'

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
}

export function AddAccountDialog({ open, onOpenChange }: Props) {
  const addAccount = useAccountsStore(s => s.addAccount)
  const [name, setName] = useState('')
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !token.trim()) return
    setLoading(true)
    setError(null)
    try {
      const { username } = await addAccount(name.trim(), token.trim())
      onOpenChange(false)
      setName('')
      setToken('')
      console.info(`Account ${username} added`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tambah Akun GitHub</DialogTitle>
          <DialogDescription>
            Masukkan nama akun dan Classic PAT dengan scope <code className="font-mono bg-paper-darker px-1 text-ink">copilot</code> dan <code className="font-mono bg-paper-darker px-1 text-ink">read:user</code>.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="acc-name">Nama akun</Label>
            <Input
              id="acc-name"
              placeholder="e.g. Akun Kerja"
              value={name}
              onChange={e => setName(e.target.value)}
              disabled={loading}
              autoComplete="off"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="acc-token">Personal Access Token (Classic)</Label>
            <Input
              id="acc-token"
              type="password"
              placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
              value={token}
              onChange={e => setToken(e.target.value)}
              disabled={loading}
              autoComplete="off"
            />
            <p className="font-mono text-[10px] text-ink/50">
              Buat di: GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
            </p>
          </div>
          {error && (
            <p className="font-mono text-sm text-primary border border-primary/30 bg-primary/5 px-3 py-2">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Batal
            </Button>
            <Button type="submit" disabled={loading || !name.trim() || !token.trim()}>
              {loading ? 'Memvalidasi...' : 'Tambah Akun'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
