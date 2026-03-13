import { Github } from 'lucide-react'
import { useAccountsStore } from '@/store/accounts'
import { useProjections } from '@/hooks/useProjections'
import type { AccountProjection, RiskLevel } from '@/hooks/useProjections'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'
import type { Page } from '@/App'

interface Props {
  onNavigate: (page: Page) => void
}

const RISK_LABEL: Record<RiskLevel, string> = {
  critical: 'CRITICAL',
  warning: 'WARNING',
  safe: 'SAFE',
  unknown: '—',
}

const RISK_CLASS: Record<RiskLevel, string> = {
  critical: 'text-primary font-bold',
  warning: 'text-ink/70 font-bold',
  safe: 'text-ink/50',
  unknown: 'text-ink/30 italic',
}

const BAR_COLORS = [
  'rgba(17,17,17,1)',
  'rgba(17,17,17,0.55)',
  'rgba(17,17,17,0.35)',
  '#ec1313',
  'rgba(17,17,17,0.75)',
  'rgba(17,17,17,0.2)'
]

export function ComparePage({ onNavigate }: Props) {
  const accounts = useAccountsStore(s => s.accounts)
  const projections = useProjections(accounts)

  const hasLoadingHistory = projections.some(p => p.historyLoading)

  // Chart data extraction
  const months = projections[0]?.historicalMonths ?? []
  const chartData = months.map(month => {
    const entry: Record<string, string | number> = { month: month.label }
    projections.forEach(proj => {
      const m = proj.historicalMonths.find(h => h.year === month.year && h.month === month.month)
      entry[proj.account.id] = m?.grossQuantity ?? 0
    })
    return entry
  })

  // Sidebar calculations
  const loadedProjections = projections.filter(p => !p.isLoading && !p.hasError && !p.unlimited)
  
  let highestUsage: AccountProjection | null = null
  let lowestUsage: AccountProjection | null = null
  let highestBurnRate: AccountProjection | null = null
  let highestAvg: AccountProjection | null = null
  let fleetTotalUsed = 0
  let fleetTotalEntitlement = 0

  if (loadedProjections.length > 0) {
    highestUsage = [...loadedProjections].sort((a, b) => b.used - a.used)[0]
    lowestUsage = [...loadedProjections].sort((a, b) => a.used - b.used)[0]
    highestBurnRate = [...loadedProjections].sort((a, b) => (b.dailyBurnRate ?? 0) - (a.dailyBurnRate ?? 0))[0]
    highestAvg = [...loadedProjections].sort((a, b) => (b.historicalAvg ?? 0) - (a.historicalAvg ?? 0))[0]
    fleetTotalUsed = loadedProjections.reduce((sum, p) => sum + p.used, 0)
    fleetTotalEntitlement = loadedProjections.reduce((sum, p) => sum + p.entitlement, 0)
  }

  return (
    <div className="bg-background-light text-ink antialiased">
      <div className="max-w-[1100px] mx-auto p-6 md:p-12 border-x border-ink/10 min-h-screen flex flex-col">

        <header className="text-center mb-8">
          <div className="border-y-2 border-ink py-4 mb-2">
            <h1 className="font-display text-5xl md:text-7xl font-black uppercase tracking-tighter">The Copilot Monitor</h1>
          </div>
          <div className="flex justify-between items-center font-mono text-sm uppercase border-b border-ink pb-1 px-1">
            <span>Vol. LXIV ... No. 32,708</span>
            <span className="font-bold flex items-center gap-2">
              <Github className="h-3 w-3 inline" />
              Account Comparison & Benchmarking Report
            </span>
            <span>Price: Five Cents</span>
          </div>
        </header>

        <nav className="flex flex-wrap justify-between items-center mb-10 gap-4">
          <div className="flex gap-6 font-display italic text-xl border-b border-ink/20 pb-1">
            <button
              onClick={() => onNavigate('dashboard')}
              className="hover:underline underline-offset-4 decoration-primary text-ink/60"
            >
              Dashboard
            </button>
            <button
              onClick={() => onNavigate('history')}
              className="hover:underline underline-offset-4 decoration-primary text-ink/60"
            >
              History
            </button>
            <button
              onClick={() => onNavigate('fleet')}
              className="hover:underline underline-offset-4 decoration-primary text-ink/60"
            >
              Fleet
            </button>
            <button
              onClick={() => onNavigate('projections')}
              className="hover:underline underline-offset-4 decoration-primary text-ink/60"
            >
              Projections
            </button>
            <button
              className="underline underline-offset-4 decoration-primary font-bold"
            >
              Compare
            </button>
          </div>
          <div className="flex font-mono text-base border border-ink overflow-hidden">
            <button
              onClick={() => onNavigate('dashboard')}
              className="px-4 py-1.5 border-r border-ink hover:bg-ink/5"
            >
              ← Back to Dashboard
            </button>
          </div>
        </nav>

        <div className="mb-6 border-b-4 border-ink pb-2">
          <h2 className="font-display text-3xl font-bold">Account Comparison Matrix</h2>
          <p className="font-body italic text-base text-ink/70">
            A side-by-side analytical breakdown of premium request consumption, burn rates, and historical patterns across all monitored accounts.
          </p>
        </div>

        <main className="grid grid-cols-1 md:grid-cols-12 gap-8 flex-1">
          <section className="md:col-span-8 flex flex-col gap-8">
            
            {accounts.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-ink/30 bg-ink/5 flex flex-col items-center gap-4">
                <p className="font-mono text-base opacity-60">No accounts configured. Add accounts on the Dashboard.</p>
                <button
                  onClick={() => onNavigate('dashboard')}
                  className="px-6 py-2 border border-ink font-mono text-sm uppercase hover:bg-ink hover:text-white transition-colors"
                >
                  Go to Dashboard
                </button>
              </div>
            ) : (
              <>
                <div>
                  <h3 className="font-display text-2xl font-bold border-b border-ink/30 pb-1 mb-3">
                    Six-Month Usage Comparison
                  </h3>
                  
                  {hasLoadingHistory ? (
                    <div className="h-[240px] flex items-center justify-center font-mono text-xs text-ink/30 italic animate-pulse bg-ink/5">
                      Loading chart data...
                    </div>
                  ) : chartData.length > 0 ? (
                    <div className="border border-ink/10 p-4 bg-white/50">
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart
                          data={chartData}
                          barCategoryGap="20%"
                          barGap={2}
                          margin={{ top: 10, right: 10, bottom: 20, left: -20 }}
                        >
                          <CartesianGrid strokeDasharray="2 2" stroke="rgba(17,17,17,0.08)" vertical={false} />
                          <XAxis 
                            dataKey="month" 
                            axisLine={{ stroke: 'rgba(17,17,17,0.2)' }}
                            tickLine={false}
                            tick={{ fontSize: 10, fill: 'rgba(17,17,17,0.5)', fontFamily: 'monospace' }}
                            dy={10}
                          />
                          <YAxis 
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 10, fill: 'rgba(17,17,17,0.5)', fontFamily: 'monospace' }}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: 'var(--color-background-light)', 
                              border: '1px solid rgba(17,17,17,0.2)',
                              borderRadius: '0',
                              fontFamily: 'monospace',
                              fontSize: '12px'
                            }}
                          />
                          <Legend 
                            wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingTop: '10px' }}
                            formatter={(value: string) => {
                              const acc = projections.find(p => p.account.id === value)
                              return <span className="text-ink/80">{acc?.account.name || value}</span>
                            }}
                          />
                          {projections.map((proj, i) => (
                            <Bar 
                              key={proj.account.id} 
                              dataKey={proj.account.id} 
                              name={proj.account.id} 
                              fill={BAR_COLORS[i % BAR_COLORS.length]} 
                              radius={[2, 2, 0, 0]}
                            />
                          ))}
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="h-[240px] flex items-center justify-center font-mono text-xs text-ink/30 italic">
                      No historical data available.
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="font-display text-2xl font-bold border-b border-ink/30 pb-1 mb-3">
                    Comparative Account Metrics
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full font-mono text-sm">
                      <thead>
                        <tr className="border-b-2 border-ink">
                          <th className="text-left pb-1 pr-4 uppercase text-xs text-ink/50">Account</th>
                          <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50 whitespace-nowrap">Used (cur)</th>
                          <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50">Entitlement</th>
                          <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50">% Used</th>
                          <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50 whitespace-nowrap">Est. Cost</th>
                          <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50 whitespace-nowrap">Burn/Day</th>
                          <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50 whitespace-nowrap">3-Mo Avg</th>
                          <th className="text-right pb-1 uppercase text-xs text-ink/50">Risk</th>
                        </tr>
                      </thead>
                      <tbody>
                        {projections.map(p => {
                          const pctUsed = p.entitlement > 0 ? (p.used / p.entitlement) * 100 : 0
                          const monthCost = p.historicalMonths[p.historicalMonths.length - 1]?.grossAmount ?? 0
                          
                          return (
                            <tr key={p.account.id} className="border-b border-ink/10">
                              <td className="py-2 pr-4 font-bold max-w-[140px]">
                                <div className="truncate" title={p.account.name}>{p.account.name}</div>
                                <div className="font-normal text-ink/40 text-xs">@{p.account.username}</div>
                              </td>
                              <td className="py-2 pr-4 text-right text-ink/70">
                                {p.isLoading ? '…' : p.unlimited ? '∞' : p.used}
                              </td>
                              <td className="py-2 pr-4 text-right text-ink/50">
                                {p.unlimited ? '∞' : p.entitlement > 0 ? p.entitlement : '—'}
                              </td>
                              <td className="py-2 pr-4 text-right text-ink/70">
                                {p.isLoading ? '…' : p.unlimited ? '—' : `${pctUsed.toFixed(1)}%`}
                              </td>
                              <td className="py-2 pr-4 text-right text-ink/70">
                                {p.isLoading ? '…' : monthCost > 0 ? `$${monthCost.toFixed(2)}` : '—'}
                              </td>
                              <td className="py-2 pr-4 text-right text-ink/70">
                                {p.isLoading ? '…' : p.dailyBurnRate !== null ? p.dailyBurnRate.toFixed(1) : '—'}
                              </td>
                              <td className="py-2 pr-4 text-right text-ink/70">
                                {p.isLoading ? '…' : p.historicalAvg !== null ? p.historicalAvg : '—'}
                              </td>
                              <td className={`py-2 text-right ${RISK_CLASS[p.riskLevel]}`}>
                                {p.isLoading ? '…' : RISK_LABEL[p.riskLevel]}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </section>

          <aside className="md:col-span-4 border-l border-ink/20 pl-8 flex flex-col gap-10">
            <div>
              <h3 className="font-display text-2xl font-bold border-b border-ink mb-4">Comparative Analysis</h3>
              
              {accounts.length === 0 || loadedProjections.length === 0 ? (
                <p className="font-mono text-xs text-ink/30 italic">Not enough data for analysis.</p>
              ) : (
                <div className="flex flex-col gap-4 font-mono text-xs">
                  
                  <div className="border-b border-dotted border-ink/20 pb-3">
                    <div className="text-ink/40 uppercase mb-1">Highest Current Usage</div>
                    {highestUsage ? (
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-sm truncate max-w-[150px]">{highestUsage.account.name}</span>
                        <span className="text-primary font-bold">{highestUsage.used} <span className="text-ink/50 font-normal text-[10px]">req</span></span>
                      </div>
                    ) : <span className="text-ink/30">—</span>}
                  </div>

                  <div className="border-b border-dotted border-ink/20 pb-3">
                    <div className="text-ink/40 uppercase mb-1">Lowest Current Usage</div>
                    {lowestUsage ? (
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-sm truncate max-w-[150px]">{lowestUsage.account.name}</span>
                        <span className="text-ink font-bold">{lowestUsage.used} <span className="text-ink/50 font-normal text-[10px]">req</span></span>
                      </div>
                    ) : <span className="text-ink/30">—</span>}
                  </div>

                  <div className="border-b border-dotted border-ink/20 pb-3">
                    <div className="text-ink/40 uppercase mb-1">Highest Burn Rate</div>
                    {highestBurnRate && highestBurnRate.dailyBurnRate !== null ? (
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-sm truncate max-w-[150px]">{highestBurnRate.account.name}</span>
                        <span className="text-primary font-bold">{highestBurnRate.dailyBurnRate.toFixed(1)} <span className="text-ink/50 font-normal text-[10px]">/day</span></span>
                      </div>
                    ) : <span className="text-ink/30">—</span>}
                  </div>

                  <div className="border-b border-dotted border-ink/20 pb-3">
                    <div className="text-ink/40 uppercase mb-1">Highest 3-Mo Average</div>
                    {highestAvg && highestAvg.historicalAvg !== null ? (
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-sm truncate max-w-[150px]">{highestAvg.account.name}</span>
                        <span className="text-ink font-bold">{highestAvg.historicalAvg} <span className="text-ink/50 font-normal text-[10px]">req/mo</span></span>
                      </div>
                    ) : <span className="text-ink/30">—</span>}
                  </div>

                  <div className="border-b border-ink/20 pb-3 mt-4">
                    <div className="text-ink/40 uppercase mb-1">Fleet-Wide Current Total</div>
                    <div className="flex justify-between items-end">
                      <span className="font-bold text-2xl leading-none">{fleetTotalUsed}</span>
                      <span className="text-ink/50 pb-0.5">/ {fleetTotalEntitlement} req limit</span>
                    </div>
                    {fleetTotalEntitlement > 0 && (
                      <div className="mt-2 relative h-1.5 bg-ink/10">
                        <div
                          className={`absolute top-0 left-0 h-full ${(fleetTotalUsed / fleetTotalEntitlement) > 0.9 ? 'bg-primary' : 'bg-ink/50'}`}
                          style={{ width: `${Math.min(100, (fleetTotalUsed / fleetTotalEntitlement) * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>

                </div>
              )}
            </div>

          </aside>
        </main>

        <footer className="mt-16 pt-8 border-t-2 border-ink grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="font-display italic text-base">
            Benchmarking highlights relative overages and anomalies. Action is advised for accounts deviating significantly from the mean.
          </div>
          <div className="font-mono text-xs flex flex-col gap-1 uppercase">
            <span className="font-bold border-b border-ink inline-block pb-1 mb-1">Comparison Parameters</span>
            <span>Comparison Mode: All Accounts</span>
            <span>History Window: 6 Months</span>
            <span>Metric: Net Requests</span>
          </div>
          <div className="flex justify-end items-end">
            <div className="text-right">
              <p className="font-display font-bold text-xl leading-none">Copilot Monitor</p>
              <p className="font-mono text-xs uppercase tracking-widest text-ink/40">Since 2023</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
