import { useState } from 'react'
import { Plus, Github, RefreshCw } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useAccountsStore } from '@/store/accounts'
import { AccountCard } from '@/components/AccountCard'
import { AddAccountDialog } from '@/components/AddAccountDialog'
import { Button } from '@/components/ui/button'

export function Dashboard() {
  const accounts = useAccountsStore(s => s.accounts)
  const [addOpen, setAddOpen] = useState(false)
  const queryClient = useQueryClient()

  const handleRefreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['copilot-quota'] })
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Github className="h-5 w-5 text-blue-400" />
            <h1 className="font-semibold text-zinc-100">Copilot Quota Monitor</h1>
            {accounts.length > 0 && (
              <span className="text-xs px-1.5 py-0.5 bg-zinc-800 rounded text-zinc-400">
                {accounts.length} akun
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {accounts.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleRefreshAll} className="gap-1.5">
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh semua
              </Button>
            )}
            <Button size="sm" onClick={() => setAddOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Tambah Akun
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {accounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-5">
            <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
              <Github className="h-8 w-8 text-zinc-600" />
            </div>
            <div className="text-center max-w-sm">
              <h2 className="text-lg font-semibold text-zinc-200 mb-1">Belum ada akun</h2>
              <p className="text-sm text-zinc-500">
                Tambahkan akun GitHub kamu untuk mulai memantau kuota Copilot. Kamu butuh Classic PAT dengan scope <span className="text-blue-400">copilot</span> dan <span className="text-blue-400">read:user</span>.
              </p>
            </div>
            <Button onClick={() => setAddOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Tambah Akun Pertama
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {accounts.map(account => (
              <AccountCard key={account.id} account={account} />
            ))}
            <button
              onClick={() => setAddOpen(true)}
              className="border-2 border-dashed border-zinc-800 rounded-xl p-5 flex flex-col items-center justify-center gap-2 text-zinc-600 hover:text-zinc-400 hover:border-zinc-700 transition-colors min-h-[200px] cursor-pointer"
            >
              <Plus className="h-8 w-8" />
              <span className="text-sm font-medium">Tambah Akun</span>
            </button>
          </div>
        )}
      </main>

      <AddAccountDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  )
}
