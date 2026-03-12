import { useState } from 'react'
import { KeyRound, Eye, EyeOff } from 'lucide-react'
import { useAccountsStore } from '@/store/accounts'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

export function MasterPasswordGate() {
  const { setMasterPassword, accounts } = useAccountsStore()
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const isFirstTime = accounts.length === 0

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (password.trim().length >= 4) {
      setMasterPassword(password)
    }
  }

  return (
    <div className="min-h-screen bg-background-light flex items-center justify-center p-4">
      <div className="w-full max-w-sm border-2 border-ink p-8">
        <div className="text-center mb-8 border-b-2 border-ink pb-4">
          <h1 className="font-display text-3xl font-black uppercase tracking-tighter">The Copilot Monitor</h1>
          <p className="font-mono text-[10px] uppercase text-ink/50 mt-1">Secure Access Protocol</p>
        </div>

        <div className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <KeyRound className="h-4 w-4 text-ink" />
            <h2 className="font-display font-bold text-lg uppercase">
              {isFirstTime ? 'Initialize Vault' : 'Authenticate'}
            </h2>
          </div>
          <p className="font-body italic text-sm text-ink/60">
            {isFirstTime
              ? 'Buat master password untuk mengenkripsi token GitHub kamu.'
              : 'Masukkan master password untuk mendekripsi token tersimpan.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="master-pw">
              {isFirstTime ? 'Buat Master Password' : 'Master Password'}
            </Label>
            <div className="relative">
              <Input
                id="master-pw"
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimal 4 karakter"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="pr-10"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/40 hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {isFirstTime && (
              <p className="font-mono text-[10px] text-ink/50 leading-relaxed">
                Password ini digunakan untuk mengenkripsi token dengan AES-GCM di browser kamu. Tidak disimpan ke server manapun.
              </p>
            )}
          </div>
          <Button type="submit" disabled={password.trim().length < 4} className="w-full">
            {isFirstTime ? 'Mulai' : 'Masuk'}
          </Button>
        </form>

        <p className="font-mono text-[9px] uppercase text-ink/30 text-center mt-6 tracking-widest">
          Auth: AES-GCM-256 · Local Storage Only
        </p>
      </div>
    </div>
  )
}
