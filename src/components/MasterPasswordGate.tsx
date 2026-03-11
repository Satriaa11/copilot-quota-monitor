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
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center gap-4 mb-8">
          <div className="w-14 h-14 rounded-2xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center">
            <KeyRound className="h-7 w-7 text-blue-400" />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-semibold text-zinc-100">Copilot Quota Monitor</h1>
            <p className="text-sm text-zinc-500 mt-1">
              {isFirstTime
                ? 'Buat master password untuk mengenkripsi token GitHub kamu.'
                : 'Masukkan master password untuk mendekripsi token tersimpan.'}
            </p>
          </div>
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
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {isFirstTime && (
              <p className="text-xs text-zinc-600">
                Password ini digunakan untuk mengenkripsi token dengan AES-GCM di browser kamu. Tidak disimpan ke server manapun.
              </p>
            )}
          </div>
          <Button type="submit" disabled={password.trim().length < 4}>
            {isFirstTime ? 'Mulai' : 'Masuk'}
          </Button>
        </form>
      </div>
    </div>
  )
}
