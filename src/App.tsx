import { useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAccountsStore } from '@/store/accounts'
import { Dashboard } from '@/components/Dashboard'
import { MasterPasswordGate } from '@/components/MasterPasswordGate'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
})

function AppContent() {
  const { isLoaded, masterPassword, loadAccounts } = useAccountsStore()

  useEffect(() => {
    loadAccounts()
  }, [loadAccounts])

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-zinc-700 border-t-blue-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (!masterPassword) {
    return <MasterPasswordGate />
  }

  return <Dashboard />
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  )
}
