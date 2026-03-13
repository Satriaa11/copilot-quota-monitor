import { Github } from 'lucide-react'
import { useAccountsStore } from '@/store/accounts'
import { useFleetSummary } from '@/hooks/useFleetSummary'
import { useHistory } from '@/hooks/useHistory'
import type { AccountSummary } from '@/hooks/useFleetSummary'
import type { Page } from '@/App'

interface Props {
  onNavigate: (page: Page) => void
}

const DONUT_INK = [
  'rgba(17,17,17,1)',
  'rgba(17,17,17,0.6)',
  'rgba(17,17,17,0.4)',
  'rgba(17,17,17,0.25)',
  'rgba(17,17,17,0.15)',
]
const PRIMARY = '#ec1313'

function getDonutColor(percent: number, index: number): string {
  return percent > 85 ? PRIMARY : DONUT_INK[Math.min(index, DONUT_INK.length - 1)]
}

function fleetStatusLabel(criticalCount: number, fleetPct: number) {
  if (criticalCount > 0) return { label: 'CRITICAL', cls: 'text-primary' }
  if (fleetPct > 60) return { label: 'WARNING', cls: 'text-ink/70' }
  return { label: 'NOMINAL', cls: 'text-ink/50' }
}

function FleetDonut({ fleet }: { fleet: ReturnType<typeof useFleetSummary> }) {
  const r = 16
  const circum = 2 * Math.PI * r
  const { label, cls } = fleetStatusLabel(fleet.criticalCount, fleet.fleetUsagePercent)

  const segments = fleet.perAccount
    .filter(a => !a.isLoading && !a.unlimited && a.used > 0)
    .sort((a, b) => b.used - a.used)
    .reduce<{ id: string; dashLen: number; offset: number; color: string }[]>((acc, a, i) => {
      const frac = fleet.totalEntitlement > 0 ? a.used / fleet.totalEntitlement : 0
      const dashLen = frac * circum
      const offset = acc.reduce((s, seg) => s + seg.dashLen, 0)
      acc.push({ id: a.account.id, dashLen, offset, color: getDonutColor(a.percent, i) })
      return acc
    }, [])

  return (
    <div className="relative w-52 h-52 mx-auto mb-4">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
        <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(17,17,17,0.08)" strokeWidth="2.5" />
        {fleet.loadingCount === fleet.totalAccounts ? (
          <circle
            cx="18" cy="18" r={r} fill="none"
            stroke="rgba(17,17,17,0.15)" strokeWidth="2.5"
            strokeDasharray={`${circum * 0.3} ${circum * 0.7}`}
          />
        ) : (
          segments.map(seg => (
            <circle
              key={seg.id}
              cx="18" cy="18" r={r} fill="none"
              stroke={seg.color} strokeWidth="2.5"
              strokeDasharray={`${seg.dashLen} ${circum - seg.dashLen}`}
              strokeDashoffset={-seg.offset}
            />
          ))
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {fleet.loadingCount > 0 && fleet.loadedCount === 0 ? (
          <span className="font-mono text-xs uppercase text-ink/40">Loading…</span>
        ) : (
          <>
            <span className="font-mono text-xs uppercase text-ink/40">Fleet</span>
            <span className="font-display font-bold text-3xl leading-none">
              {fleet.fleetUsagePercent.toFixed(0)}%
            </span>
            <span className={`font-mono text-xs uppercase mt-1 ${cls}`}>{label}</span>
          </>
        )}
      </div>
    </div>
  )
}

function AccountUtilRow({ summary, rank }: { summary: AccountSummary; rank: number }) {
  const statusCls = summary.percent > 85 ? 'text-primary' : summary.percent > 60 ? 'text-ink/60' : 'text-ink/40'
  const barCls = summary.percent > 85 ? 'bg-primary' : 'bg-ink/50'

  return (
    <div className={`py-3 border-b border-ink/10 ${summary.percent > 85 ? 'bg-primary/[0.02]' : ''}`}>
      <div className="grid grid-cols-12 items-center gap-3 mb-1.5">
        <div className="col-span-1 font-mono text-xs text-ink/25 text-right">{rank}</div>
        <div className="col-span-4">
          <p className="font-display font-bold text-base leading-tight truncate" title={summary.account.name}>
            {summary.account.name}
          </p>
          <p className="font-mono text-xs text-ink/40">@{summary.account.username}</p>
        </div>
        <div className="col-span-5">
          {summary.isLoading ? (
            <div className="h-2 bg-ink/10 animate-pulse" />
          ) : summary.unlimited ? (
            <p className="font-mono text-xs text-ink/30 italic">Unlimited plan</p>
          ) : (
            <div className="relative h-2.5 bg-ink/10 border border-ink/15">
              <div className={`absolute top-0 left-0 h-full ${barCls} transition-all`} style={{ width: `${Math.min(summary.percent, 100)}%` }} />
              <div className="absolute top-0 left-[85%] h-full w-px bg-primary/40" />
            </div>
          )}
        </div>
        <div className="col-span-2 text-right">
          {summary.isLoading ? (
            <span className="font-mono text-xs text-ink/30">…</span>
          ) : summary.unlimited ? (
            <span className="font-mono text-xs text-ink/30">∞</span>
          ) : (
            <>
              <span className={`font-mono text-sm font-bold ${statusCls}`}>{summary.percent}%</span>
              <p className="font-mono text-xs text-ink/35">{summary.used}/{summary.entitlement}</p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function MonthlyBarsFleet({ months }: { months: { label: string; shortLabel: string; totalRequests: number }[] }) {
  if (months.length === 0) return null

  const displayed = [...months].reverse()
  const maxReq = Math.max(1, ...displayed.map(m => m.totalRequests))

  const W = 540
  const H = 100
  const PAD = { top: 8, right: 8, bottom: 22, left: 40 }
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const barW = Math.floor(innerW / displayed.length) - 4

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-label="Monthly fleet usage">
      {[0, 0.5, 1].map(f => {
        const y = PAD.top + innerH - f * innerH
        return (
          <g key={f}>
            <line x1={PAD.left} y1={y} x2={PAD.left + innerW} y2={y} stroke="rgba(17,17,17,0.08)" strokeWidth={0.5} />
            <text x={PAD.left - 3} y={y + 3} textAnchor="end" fontSize={8} fill="rgba(17,17,17,0.35)">
              {Math.round(f * maxReq)}
            </text>
          </g>
        )
      })}
      {displayed.map((m, i) => {
        const barH = (m.totalRequests / maxReq) * innerH
        const x = PAD.left + i * (innerW / displayed.length) + 2
        return (
          <g key={`${m.label}`}>
            <rect x={x} y={PAD.top + innerH - barH} width={barW} height={barH} fill="rgba(17,17,17,0.7)" />
            <text x={x + barW / 2} y={H - 4} textAnchor="middle" fontSize={8} fill="rgba(17,17,17,0.45)">{m.shortLabel}</text>
          </g>
        )
      })}
    </svg>
  )
}

export function FleetPage({ onNavigate }: Props) {
  const accounts = useAccountsStore(s => s.accounts)
  const fleet = useFleetSummary(accounts)
  const history = useHistory(accounts)
  const { label: statusLabel, cls: statusCls } = fleetStatusLabel(fleet.criticalCount, fleet.fleetUsagePercent)

  const sorted = [...fleet.perAccount].sort((a, b) => b.percent - a.percent)
  const totalCostAll = fleet.perAccount.reduce((s, a) => s + a.cost, 0)

  return (
    <div className="bg-background-light text-ink antialiased">
      <div className="max-w-[1100px] mx-auto p-6 md:p-12 border-x border-ink/10 min-h-screen flex flex-col">

        <header className="text-center mb-8">
          <div className="border-y-2 border-ink py-4 mb-2">
            <h1 className="font-display text-5xl md:text-7xl font-black uppercase tracking-tighter">The Copilot Monitor</h1>
          </div>
          <div className="flex justify-between items-center font-mono text-sm uppercase border-b border-ink pb-1 px-1">
            <span>Vol. LXIV ... No. 32,707</span>
            <span className="font-bold flex items-center gap-2">
              <Github className="h-3 w-3 inline" />
              Fleet Operations &amp; Seat Utilization Report
            </span>
            <span>Price: Five Cents</span>
          </div>
        </header>

        <nav className="flex flex-wrap justify-between items-center mb-10 gap-4">
          <div className="flex gap-6 font-display italic text-xl border-b border-ink/20 pb-1">
            <button onClick={() => onNavigate('dashboard')} className="hover:underline underline-offset-4 decoration-primary text-ink/60">Dashboard</button>
            <button onClick={() => onNavigate('history')} className="hover:underline underline-offset-4 decoration-primary text-ink/60">History</button>
            <button className="underline underline-offset-4 decoration-primary font-bold">Fleet</button>
            <button onClick={() => onNavigate('projections')} className="hover:underline underline-offset-4 decoration-primary text-ink/60">Projections</button>
            <button onClick={() => onNavigate('compare')} className="hover:underline underline-offset-4 decoration-primary text-ink/60">Compare</button>
          </div>
          <div className="flex font-mono text-base border border-ink overflow-hidden">
            <button onClick={() => onNavigate('dashboard')} className="px-4 py-1.5 border-r border-ink hover:bg-ink/5">
              ← Back to Dashboard
            </button>
          </div>
        </nav>

        <div className="mb-6 border-b-4 border-ink pb-2">
          <h2 className="font-display text-3xl font-bold">Fleet Operations Centre</h2>
          <p className="font-body italic text-base text-ink/70">
            Comprehensive seat utilization, cost ledger, and health status across all monitored accounts.
            {fleet.criticalCount > 0 && (
              <span className="text-primary font-bold not-italic ml-2">
                {fleet.criticalCount} account{fleet.criticalCount > 1 ? 's' : ''} at critical utilization.
              </span>
            )}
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
                <div className="grid grid-cols-4 gap-4">
                  {[
                    {
                      label: 'Total Used',
                      value: fleet.loadingCount > 0 ? '…' : fleet.totalUsed.toLocaleString(),
                      sub: `of ${fleet.totalEntitlement} entitlement`,
                    },
                    {
                      label: 'Fleet Usage',
                      value: fleet.loadingCount > 0 ? '…' : `${fleet.fleetUsagePercent.toFixed(0)}%`,
                      sub: statusLabel,
                      valCls: fleet.criticalCount > 0 ? 'text-primary' : '',
                      subCls: statusCls,
                    },
                    {
                      label: 'Critical Accts',
                      value: fleet.criticalCount.toString(),
                      sub: `of ${fleet.totalAccounts} total`,
                      valCls: fleet.criticalCount > 0 ? 'text-primary' : '',
                    },
                    {
                      label: 'Est. Total Cost',
                      value: totalCostAll > 0 ? `$${totalCostAll.toFixed(2)}` : '—',
                      sub: 'current month',
                    },
                  ].map(stat => (
                    <div key={stat.label} className="border border-ink/20 p-3">
                      <p className="font-mono text-xs uppercase text-ink/40 mb-0.5">{stat.label}</p>
                      <p className={`font-mono text-xl font-bold leading-tight ${stat.valCls ?? ''}`}>{stat.value}</p>
                      <p className={`font-mono text-xs mt-0.5 ${stat.subCls ?? 'text-ink/35'}`}>{stat.sub}</p>
                    </div>
                  ))}
                </div>

                <div>
                  <h3 className="font-display text-2xl font-bold border-b border-ink/30 pb-1 mb-1">
                    Seat Utilization by Account
                  </h3>
                  <div className="grid grid-cols-12 pb-1 border-b border-ink/20">
                    <div className="col-span-1" />
                    <div className="col-span-4 font-mono text-xs uppercase text-ink/40">Account</div>
                    <div className="col-span-5 font-mono text-xs uppercase text-ink/40">Utilization</div>
                    <div className="col-span-2 font-mono text-xs uppercase text-ink/40 text-right">Usage</div>
                  </div>
                  {sorted.map((a, i) => (
                    <AccountUtilRow key={a.account.id} summary={a} rank={i + 1} />
                  ))}
                </div>

                <div>
                  <h3 className="font-display text-2xl font-bold border-b border-ink/30 pb-1 mb-3">
                    Cost Breakdown
                  </h3>
                  <table className="w-full font-mono text-sm">
                    <thead>
                      <tr className="border-b-2 border-ink">
                        <th className="text-left pb-1 pr-4 uppercase text-xs text-ink/50">Account</th>
                        <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50">Est. Cost</th>
                        <th className="text-right pb-1 uppercase text-xs text-ink/50">% of Fleet</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...fleet.perAccount]
                        .sort((a, b) => b.cost - a.cost)
                        .map(a => (
                          <tr key={a.account.id} className="border-b border-ink/10">
                            <td className="py-2 pr-4 font-bold">
                              <div className="truncate max-w-[200px]" title={a.account.name}>{a.account.name}</div>
                              <div className="font-normal text-ink/40 text-xs">@{a.account.username}</div>
                            </td>
                            <td className="py-2 pr-4 text-right">
                              {a.isLoading ? '…' : a.cost > 0 ? `$${a.cost.toFixed(2)}` : '—'}
                            </td>
                            <td className="py-2 text-right text-ink/50">
                              {a.isLoading ? '…' : totalCostAll > 0 && a.cost > 0
                                ? `${((a.cost / totalCostAll) * 100).toFixed(0)}%`
                                : '—'}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                    {totalCostAll > 0 && (
                      <tfoot>
                        <tr className="border-t-2 border-ink">
                          <td className="pt-2 pr-4 font-bold uppercase text-xs font-mono">Fleet Total</td>
                          <td className="pt-2 pr-4 text-right font-bold">${totalCostAll.toFixed(2)}</td>
                          <td className="pt-2 text-right text-ink/50">100%</td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>

                {history.months.length > 0 && (
                  <div>
                    <h3 className="font-display text-2xl font-bold border-b border-ink/30 pb-1 mb-3">
                      Six-Month Fleet Trend
                    </h3>
                    <MonthlyBarsFleet months={history.months} />
                    <div className="flex justify-between font-mono text-xs text-ink/30 mt-1 px-1">
                      <span>{history.months[history.months.length - 1]?.label}</span>
                      <span>Avg: {history.avgMonthlyRequests.toLocaleString()} req/mo</span>
                      <span>{history.months[0]?.label}</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>

          <aside className="md:col-span-4 border-l border-ink/20 pl-8 flex flex-col gap-8">
            <div>
              <h3 className="font-display text-2xl font-bold border-b border-ink mb-4">Fleet Health</h3>
              <FleetDonut fleet={fleet} />

              <div className="grid grid-cols-2 gap-x-4 gap-y-3 font-mono text-xs mt-4">
                <div className="border-b border-dotted border-ink/20 pb-2">
                  <div className="text-ink/40 uppercase mb-0.5">Total Accounts</div>
                  <div className="font-bold text-base">{fleet.totalAccounts}</div>
                  <div className="text-ink/30 text-xs">{fleet.unlimitedCount} unlimited</div>
                </div>
                <div className="border-b border-dotted border-ink/20 pb-2">
                  <div className="text-ink/40 uppercase mb-0.5">Errors</div>
                  <div className={`font-bold text-base ${fleet.errorCount > 0 ? 'text-primary' : ''}`}>
                    {fleet.errorCount}
                  </div>
                </div>
                <div className="border-b border-dotted border-ink/20 pb-2 col-span-2">
                  <div className="text-ink/40 uppercase mb-1">Risk Breakdown</div>
                  {[
                    { label: 'Critical (>85%)', count: fleet.perAccount.filter(a => !a.isLoading && !a.unlimited && a.percent > 85).length, cls: 'text-primary' },
                    { label: 'Warning (>60%)', count: fleet.perAccount.filter(a => !a.isLoading && !a.unlimited && a.percent > 60 && a.percent <= 85).length, cls: 'text-ink/60' },
                    { label: 'Nominal (≤60%)', count: fleet.perAccount.filter(a => !a.isLoading && !a.unlimited && a.percent <= 60).length, cls: 'text-ink/40' },
                  ].map(({ label, count, cls }) => (
                    <div key={label} className="flex justify-between items-center py-0.5">
                      <span className={`uppercase text-xs ${cls}`}>{label}</span>
                      <span className={`font-bold ${cls}`}>{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-display text-xl font-bold border-b border-ink mb-3">Seat Ledger</h3>
              <div className="flex flex-col gap-2">
                {sorted.map(a => (
                  <div key={a.account.id} className="flex flex-col gap-0.5">
                    <div className="flex justify-between font-mono text-xs">
                      <span className="truncate max-w-[120px]" title={a.account.name}>{a.account.name}</span>
                      <span className={a.percent > 85 ? 'text-primary font-bold' : 'text-ink/50'}>
                        {a.isLoading ? '…' : a.unlimited ? '∞' : `${a.percent}%`}
                      </span>
                    </div>
                    {!a.isLoading && !a.unlimited && (
                      <div className="relative h-1.5 bg-ink/10">
                        <div
                          className={`absolute top-0 left-0 h-full ${a.percent > 85 ? 'bg-primary' : 'bg-ink/40'}`}
                          style={{ width: `${Math.min(a.percent, 100)}%` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="border-y border-ink py-6">
              <h3 className="font-display font-bold italic text-xl mb-2">The Fleet Commander's Note</h3>
              <p className="font-body text-base mb-4 leading-tight italic">
                "Fleet health is only as strong as its weakest account. Address critical nodes before quota resets to avoid service disruption."
              </p>
              <div className="space-y-1">
                <div className="flex justify-between text-sm font-mono uppercase">
                  <span>Fleet Status</span>
                  <span className={statusCls}>{statusLabel}</span>
                </div>
                <div className="flex justify-between text-sm font-mono uppercase">
                  <span>Loaded</span>
                  <span>{fleet.loadedCount}/{fleet.totalAccounts}</span>
                </div>
              </div>
            </div>
          </aside>
        </main>

        <footer className="mt-16 pt-8 border-t-2 border-ink grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="font-display italic text-base">
            Fleet data is refreshed every 30 minutes from the GitHub Copilot API. Seat utilization reflects the current billing cycle.
          </div>
          <div className="font-mono text-xs flex flex-col gap-1 uppercase">
            <span className="font-bold border-b border-ink inline-block pb-1 mb-1">Fleet Parameters</span>
            <span>Refresh Interval: 30 min</span>
            <span>Critical Threshold: 85%</span>
            <span>Warning Threshold: 60%</span>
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
