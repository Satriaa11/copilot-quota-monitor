import { useState } from 'react'
import { Plus, Github } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useAccountsStore } from '@/store/accounts'
import { AccountCard } from '@/components/AccountCard'
import { AddAccountDialog } from '@/components/AddAccountDialog'
import { FleetSummaryPanel } from '@/components/FleetSummaryPanel'
import type { Page } from '@/App'

interface Props {
  onNavigate: (page: Page) => void
}

export function Dashboard({ onNavigate }: Props) {
  const accounts = useAccountsStore(s => s.accounts)
  const [addOpen, setAddOpen] = useState(false)
  const [period, setPeriod] = useState<'weekly' | 'monthly'>('monthly')
  const queryClient = useQueryClient()

  const handleRefreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['copilot-quota'] })
  }

  return (
    <div className="bg-background-light text-ink antialiased">
      <div className="max-w-[1100px] mx-auto p-6 md:p-12 border-x border-ink/10 min-h-screen flex flex-col">
        
        {/* Header / Masthead */}
        <header className="text-center mb-8">
          <div className="border-y-2 border-ink py-4 mb-2">
            <h1 className="font-display text-5xl md:text-7xl font-black uppercase tracking-tighter">The Copilot Monitor</h1>
          </div>
          <div className="flex justify-between items-center font-mono text-sm uppercase border-b border-ink pb-1 px-1">
            <span>Vol. LXIV ... No. 32,704</span>
            <span className="font-bold flex items-center gap-2">
              <Github className="h-3 w-3 inline" />
              Technical Quota &amp; Expenditure Report
            </span>
            <span>Price: Five Cents</span>
          </div>
        </header>

        {/* Navigation & Time Filters */}
        <nav className="flex flex-wrap justify-between items-center mb-10 gap-4">
          <div className="flex gap-6 font-display italic text-xl border-b border-ink/20 pb-1">
            <button className="hover:underline underline-offset-4 decoration-primary font-bold" onClick={() => onNavigate('dashboard')}>Dashboard</button>
            <button className="hover:underline underline-offset-4 decoration-primary" onClick={() => onNavigate('history')}>History</button>
            <button className="hover:underline underline-offset-4 decoration-primary" onClick={() => onNavigate('fleet')}>Fleet</button>
            <button className="hover:underline underline-offset-4 decoration-primary" onClick={() => onNavigate('projections')}>Projections</button>
            <button className="hover:underline underline-offset-4 decoration-primary" onClick={() => onNavigate('compare')}>Compare</button>
          </div>
          <div className="flex font-mono text-base border border-ink overflow-hidden ml-auto">
            <button className="px-4 py-1.5 bg-ink text-white" onClick={handleRefreshAll}>Refresh Data</button>
            <button
              className={`px-4 py-1.5 border-l border-ink ${period === 'weekly' ? 'bg-ink text-white' : 'hover:bg-ink/5'}`}
              onClick={() => setPeriod('weekly')}
            >Weekly</button>
            <button
              className={`px-4 py-1.5 border-l border-ink ${period === 'monthly' ? 'bg-ink text-white' : 'hover:bg-ink/5'}`}
              onClick={() => setPeriod('monthly')}
            >Monthly</button>
            <button 
              onClick={() => setAddOpen(true)}
              className="px-4 py-1.5 border-l border-ink bg-primary text-white font-bold uppercase hover:opacity-90 transition-opacity flex items-center gap-1"
            >
              <Plus className="h-4 w-4" /> Add Account
            </button>
          </div>
        </nav>

        {/* Main Content Grid */}
        <main className="grid grid-cols-1 md:grid-cols-12 gap-8 flex-1">
          {/* Left Column: Primary Metrics */}
          <section className="md:col-span-8 flex flex-col gap-8">
            <div className="border-b-4 border-ink pb-2 mb-4">
              <h2 className="font-display text-3xl font-bold">Quota Utilization by Account</h2>
              <p className="font-body italic text-base text-ink/70">A comprehensive review of seat allocation and usage thresholds (Target: 300 Max)</p>
            </div>

            {accounts.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-ink/30 bg-ink/5 flex flex-col items-center gap-4">
                <p className="font-mono text-base opacity-60">No telemetry data available. Initialize connection sequence.</p>
                <button 
                  onClick={() => setAddOpen(true)}
                  className="px-6 py-2 border border-ink font-mono text-sm uppercase hover:bg-ink hover:text-white transition-colors"
                >
                  Configure First Account
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {accounts.map((account, idx) => (
                  <div key={account.id}>
                    <AccountCard account={account} period={period} />
                    {idx < accounts.length - 1 && <hr className="border-ink/10 mt-4" />}
                  </div>
                ))}
              </div>
            )}

            {/* Descriptive Insight Block */}
            <div className="mt-8 border-t border-ink pt-4 grid grid-cols-2 gap-8">
              <div>
                <h4 className="font-display font-bold uppercase text-sm mb-2">Editorial: Efficiency Trends</h4>
                <p className="font-body text-base leading-relaxed">
                  The aggregate usage across all nodes suggests a critical review of seat activation. Maintain vigilance regarding accounts nearing full capacity threshold of 300.
                </p>
              </div>
              <div className="bg-paper-darker p-4 border border-ink/20">
                <div className="flex items-center gap-2 mb-2">
                  <span className="material-symbols-outlined text-primary text-sm">warning</span>
                  <h4 className="font-mono font-bold uppercase text-sm">System Alert</h4>
                </div>
                <p className="font-mono text-sm leading-snug">
                  CONTINUOUS MONITORING ACTIVE. <br/>
                  IMMEDIATE ACTION REQUIRED ON ACCOUNTS &gt; 85% USAGE. <br/>
                  EXPAND QUOTA OR REALLOCATE SEATS.
                </p>
              </div>
            </div>
          </section>

          <aside className="md:col-span-4 border-l border-ink/20 pl-8 flex flex-col gap-10">
            <FleetSummaryPanel accounts={accounts} />

            {/* Summary Box */}
            <div className="border-y border-ink py-6">
              <h3 className="font-display font-bold italic text-xl mb-2">The Bottom Line</h3>
              <p className="font-body text-base mb-4 leading-tight italic">
                "Fiscal responsibility in the era of artificial intelligence mandates a rigorous adherence to budgetary ceilings."
              </p>
              <div className="space-y-1">
                <div className="flex justify-between text-sm font-mono uppercase">
                  <span>System Status</span>
                  <span>ONLINE</span>
                </div>
                <div className="w-full bg-ink/10 h-1">
                  <div className="bg-ink h-full" style={{ width: '100%' }}></div>
                </div>
              </div>
            </div>

            {/* Micro Search / Utility */}
            <div className="mt-auto">
              <label className="block font-mono text-xs uppercase mb-1">Search Registry</label>
              <div className="flex border border-ink">
                <input className="w-full bg-transparent border-none font-mono text-sm focus:ring-0 placeholder:text-ink/30 px-2 py-1.5 outline-none" placeholder="UID: 000-000" type="text" />
                <button className="px-2 bg-ink text-white flex items-center justify-center">
                  <span className="material-symbols-outlined text-sm">search</span>
                </button>
              </div>
            </div>
          </aside>
        </main>

        {/* Footer / Small Print */}
        <footer className="mt-16 pt-8 border-t-2 border-ink grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="font-display italic text-base">
            Published for the benefit of stakeholders and engineering leadership. No part of this dashboard may be reproduced without explicit consent from the DevOps board.
          </div>
          <div className="font-mono text-xs flex flex-col gap-1 uppercase">
            <span className="font-bold border-b border-ink inline-block pb-1 mb-1">Internal Reference Only</span>
            <span>Server: US-EAST-CLUSTER-9</span>
            <span>Auth: RSA-4096-SEC</span>
            <span>Uptime: 99.982%</span>
          </div>
          <div className="flex justify-end items-end">
            <div className="text-right">
              <p className="font-display font-bold text-xl leading-none">Copilot Monitor</p>
              <p className="font-mono text-xs uppercase tracking-widest text-ink/40">Since 2023</p>
            </div>
          </div>
        </footer>
      </div>

      <AddAccountDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  )
}
