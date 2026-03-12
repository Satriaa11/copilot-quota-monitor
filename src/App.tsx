import { useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAccountsStore } from '@/store/accounts'
import { Dashboard } from '@/components/Dashboard'
import { MasterPasswordGate } from '@/components/MasterPasswordGate'
import { ProjectionsPage } from '@/components/ProjectionsPage'
import { HistoryPage } from '@/components/HistoryPage'
import { FleetPage } from '@/components/FleetPage'
import { ComparePage } from '@/components/ComparePage'

export type Page = 'dashboard' | 'projections' | 'history' | 'fleet' | 'compare'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
})

function AppContent() {
  const { isLoaded, masterPassword, loadAccounts } = useAccountsStore()
  const [page, setPage] = useState<Page>('dashboard')

  useEffect(() => {
    loadAccounts()
  }, [loadAccounts])

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-background-light flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-ink border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!masterPassword) {
    return <MasterPasswordGate />
  }

  if (page === 'projections') {
    return <ProjectionsPage onNavigate={setPage} />
  }

  if (page === 'history') {
    return <HistoryPage onNavigate={setPage} />
  }

  if (page === 'fleet') {
    return <FleetPage onNavigate={setPage} />
  }

  if (page === 'compare') {
    return <ComparePage onNavigate={setPage} />
  }

  return <Dashboard onNavigate={setPage} />
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  )
}


