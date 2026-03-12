import { Github } from 'lucide-react'
import { useAccountsStore } from '@/store/accounts'
import { useProjections } from '@/hooks/useProjections'
import type { AccountProjection, RiskLevel } from '@/hooks/useProjections'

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

const RISK_BAR_CLASS: Record<RiskLevel, string> = {
  critical: 'bg-primary',
  warning: 'bg-ink/60',
  safe: 'bg-ink/35',
  unknown: 'bg-ink/15',
}

function riskSortOrder(r: RiskLevel): number {
  return { critical: 0, warning: 1, safe: 2, unknown: 3 }[r]
}

function TrendChart({ projections }: { projections: AccountProjection[] }) {
  const nonEmpty = projections.filter(p => !p.historyLoading)
  if (nonEmpty.length === 0) return (
    <div className="h-32 flex items-center justify-center font-mono text-xs text-ink/30 uppercase">
      Loading historical data…
    </div>
  )

  const months = nonEmpty[0]?.historicalMonths ?? []
  if (months.length < 2) return null

  const W = 600
  const H = 150
  const PAD = { top: 10, right: 16, bottom: 28, left: 44 }
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom

  const allValues = nonEmpty.flatMap(p => p.historicalMonths.map(m => m.grossQuantity))
  const maxVal = Math.max(1, ...allValues)

  const xScale = (i: number) => PAD.left + (i / (months.length - 1)) * innerW
  const yScale = (v: number) => PAD.top + innerH - (v / maxVal) * innerH

  const STROKES = [
    'rgba(17,17,17,1)',
    'rgba(17,17,17,0.5)',
    'rgba(17,17,17,0.28)',
    '#ec1313',
    'rgba(17,17,17,0.7)',
  ]

  const gridValues = [0, 0.25, 0.5, 0.75, 1]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-label="Six-month usage trend">
      {gridValues.map(f => {
        const y = PAD.top + innerH - f * innerH
        const val = Math.round(f * maxVal)
        return (
          <g key={f}>
            <line
              x1={PAD.left} y1={y} x2={PAD.left + innerW} y2={y}
              stroke="rgba(17,17,17,0.08)" strokeWidth={f === 0 ? 1 : 0.5}
            />
            <text x={PAD.left - 4} y={y + 3} textAnchor="end" fontSize={9} fill="rgba(17,17,17,0.4)">
              {val}
            </text>
          </g>
        )
      })}

      {months.map((m, i) => (
        <text key={i} x={xScale(i)} y={H - 4} textAnchor="middle" fontSize={9} fill="rgba(17,17,17,0.45)">
          {m.label}
        </text>
      ))}

      {nonEmpty.map((proj, pIdx) => {
        const stroke = STROKES[pIdx % STROKES.length]
        const pts = proj.historicalMonths
          .map((m, i) => `${xScale(i)},${yScale(m.grossQuantity)}`)
          .join(' ')
        return (
          <g key={proj.account.id}>
            <polyline points={pts} fill="none" stroke={stroke} strokeWidth={1.5} strokeLinejoin="round" />
            {proj.historicalMonths.map((m, i) => (
              <circle
                key={i}
                cx={xScale(i)} cy={yScale(m.grossQuantity)} r={2.5}
                fill="var(--color-background-light)" stroke={stroke} strokeWidth={1.5}
              />
            ))}
          </g>
        )
      })}
    </svg>
  )
}

function ScenarioBar({
  label,
  projected,
  entitlement,
  riskLevel,
}: {
  label: string
  projected: number
  entitlement: number
  riskLevel: RiskLevel
}) {
  const pct = entitlement > 0 ? Math.min(110, (projected / entitlement) * 100) : 0
  const isOver = projected > entitlement
  return (
    <div className="grid grid-cols-12 items-center gap-2">
      <span className="col-span-4 font-mono text-xs text-ink/50 uppercase">{label}</span>
      <div className="col-span-6 relative h-3 bg-ink/8 border border-ink/15">
        <div
          className={`absolute top-0 left-0 h-full ${isOver ? 'bg-primary' : RISK_BAR_CLASS[riskLevel]}`}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
        {isOver && <div className="absolute top-0 right-0 h-full w-px bg-primary" />}
      </div>
      <span className={`col-span-2 font-mono text-xs text-right ${isOver ? 'text-primary' : 'text-ink/50'}`}>
        {projected} {isOver ? '↑' : ''}
      </span>
    </div>
  )
}

function AccountForecastCard({ proj }: { proj: AccountProjection }) {
  const hasProjection = proj.projectedAtReset !== null && proj.entitlement > 0

  return (
    <div className={`border border-ink/20 p-4 ${proj.riskLevel === 'critical' ? 'border-primary/40 bg-primary/[0.02]' : ''}`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-display font-bold text-lg leading-tight">{proj.account.name}</p>
          <p className="font-mono text-xs text-ink/40 uppercase">@{proj.account.username}</p>
        </div>
        <div className="text-right">
          <span className={`font-mono text-xs uppercase px-2 py-0.5 border ${
            proj.riskLevel === 'critical' ? 'border-primary text-primary' :
            proj.riskLevel === 'warning' ? 'border-ink/40 text-ink/60' :
            proj.riskLevel === 'safe' ? 'border-ink/20 text-ink/40' :
            'border-ink/10 text-ink/30'
          }`}>
            {RISK_LABEL[proj.riskLevel]}
          </span>
        </div>
      </div>

      {proj.isLoading ? (
        <p className="font-mono text-xs text-ink/30 italic">Loading…</p>
      ) : proj.hasError ? (
        <p className="font-mono text-xs text-primary/60 italic">Unable to fetch account data</p>
      ) : proj.unlimited ? (
        <p className="font-mono text-xs text-ink/40 italic">Unlimited plan — no quota ceiling</p>
      ) : !hasProjection ? (
        <p className="font-mono text-xs text-ink/30 italic">Insufficient cycle data (&lt;2 days elapsed)</p>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-4 gap-3">
            <div>
              <p className="font-mono text-xs uppercase text-ink/40 mb-0.5">Used Now</p>
              <p className="font-mono text-base font-bold">{proj.used}</p>
            </div>
            <div>
              <p className="font-mono text-xs uppercase text-ink/40 mb-0.5">Entitlement</p>
              <p className="font-mono text-base font-bold">{proj.entitlement}</p>
            </div>
            <div>
              <p className="font-mono text-xs uppercase text-ink/40 mb-0.5">Burn/Day</p>
              <p className="font-mono text-base font-bold">{proj.dailyBurnRate!.toFixed(1)}</p>
            </div>
            <div>
              <p className="font-mono text-xs uppercase text-ink/40 mb-0.5">Days Left</p>
              <p className="font-mono text-base font-bold">{proj.daysUntilReset}</p>
            </div>
          </div>

          <div>
            <p className="font-mono text-xs uppercase text-ink/40 mb-2">Scenario Analysis</p>
            <div className="flex flex-col gap-2">
              <ScenarioBar
                label="Optimistic −20%"
                projected={Math.round(proj.projectedAtReset! * 0.8)}
                entitlement={proj.entitlement}
                riskLevel={proj.riskLevel}
              />
              <ScenarioBar
                label="Current Pace"
                projected={proj.projectedAtReset!}
                entitlement={proj.entitlement}
                riskLevel={proj.riskLevel}
              />
              <ScenarioBar
                label="Pessimistic +20%"
                projected={Math.round(proj.projectedAtReset! * 1.2)}
                entitlement={proj.entitlement}
                riskLevel={proj.riskLevel}
              />
            </div>
            <div className="flex justify-between font-mono text-xs text-ink/25 mt-1">
              <span>0</span>
              <span>{proj.entitlement} (limit)</span>
            </div>
          </div>

          {proj.historicalAvg !== null && (
            <div className="flex items-center gap-3 pt-2 border-t border-ink/10">
              <p className="font-mono text-xs text-ink/40 uppercase">3-Mo. Historical Avg</p>
              <p className="font-mono text-sm font-bold">{proj.historicalAvg} req/mo</p>
              {proj.projectedAtReset !== null && proj.historicalAvg > 0 && (
                <p className={`font-mono text-xs ${
                  proj.projectedAtReset > proj.historicalAvg * 1.15 ? 'text-primary' :
                  proj.projectedAtReset < proj.historicalAvg * 0.85 ? 'text-ink/40' :
                  'text-ink/50'
                }`}>
                  {proj.projectedAtReset > proj.historicalAvg * 1.15 ? '↑ above avg' :
                   proj.projectedAtReset < proj.historicalAvg * 0.85 ? '↓ below avg' : '≈ on avg'}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function FleetProjectionSidebar({ projections }: { projections: AccountProjection[] }) {
  const loaded = projections.filter(p => !p.isLoading && !p.hasError && !p.unlimited)
  const critical = projections.filter(p => p.riskLevel === 'critical')
  const warning = projections.filter(p => p.riskLevel === 'warning')
  const safe = projections.filter(p => p.riskLevel === 'safe')
  const withProjection = loaded.filter(p => p.projectedAtReset !== null)

  const totalProjected = withProjection.reduce((s, p) => s + (p.projectedAtReset ?? 0), 0)
  const totalEntitlement = withProjection.reduce((s, p) => s + p.entitlement, 0)
  const fleetRiskPct = totalEntitlement > 0 ? (totalProjected / totalEntitlement) * 100 : null

  const totalCurrentCost = projections.reduce((s, p) => {
    const monthCost = p.historicalMonths[p.historicalMonths.length - 1]?.grossAmount ?? 0
    return s + monthCost
  }, 0)

  const allLoading = projections.every(p => p.isLoading)

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h3 className="font-display text-2xl font-bold border-b border-ink mb-4">Fleet Forecast</h3>

        {allLoading ? (
          <p className="font-mono text-xs text-ink/30 italic">Loading…</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-4 font-mono text-xs">
            <div className="border-b border-dotted border-ink/20 pb-2">
              <div className="text-ink/40 uppercase mb-0.5">Fleet Projected</div>
              <div className="font-bold text-base">
                {fleetRiskPct !== null ? `${fleetRiskPct.toFixed(0)}%` : <span className="text-ink/30 font-normal">—</span>}
              </div>
              <div className="text-ink/30 text-xs">{totalProjected} / {totalEntitlement}</div>
            </div>
            <div className="border-b border-dotted border-ink/20 pb-2">
              <div className="text-ink/40 uppercase mb-0.5">Est. Month Cost</div>
              <div className="font-bold text-base">
                {totalCurrentCost > 0 ? `$${totalCurrentCost.toFixed(2)}` : <span className="text-ink/30 font-normal">—</span>}
              </div>
            </div>
            <div className="border-b border-dotted border-ink/20 pb-2 col-span-2">
              <div className="text-ink/40 uppercase mb-1">Risk Distribution</div>
              <div className="flex flex-col gap-1">
                {[
                  { label: 'Critical', count: critical.length, cls: 'text-primary' },
                  { label: 'Warning', count: warning.length, cls: 'text-ink/60' },
                  { label: 'Safe', count: safe.length, cls: 'text-ink/40' },
                ].map(({ label, count, cls }) => (
                  <div key={label} className="flex justify-between items-center">
                    <span className={`uppercase text-xs ${cls}`}>{label}</span>
                    <span className={`font-bold text-sm ${cls}`}>{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {fleetRiskPct !== null && (
          <div className="mt-3">
            <div className="relative h-2 bg-ink/10 border border-ink/20">
              <div
                className={`absolute top-0 left-0 h-full ${fleetRiskPct >= 95 ? 'bg-primary' : fleetRiskPct >= 80 ? 'bg-ink/60' : 'bg-ink/35'}`}
                style={{ width: `${Math.min(100, fleetRiskPct)}%` }}
              />
            </div>
            <div className="flex justify-between font-mono text-xs text-ink/25 mt-0.5">
              <span>0%</span>
              <span>100% (limit)</span>
            </div>
          </div>
        )}
      </div>

      <div className="border-y border-ink py-6">
        <h3 className="font-display font-bold italic text-xl mb-2">The Analyst's Note</h3>
        <p className="font-body text-base mb-4 leading-tight italic">
          "Projections are estimates based on current burn rate. Actual usage may deviate based on team activity patterns."
        </p>
        <div className="space-y-1">
          <div className="flex justify-between text-sm font-mono uppercase">
            <span>Forecast Model</span>
            <span>LINEAR</span>
          </div>
          <div className="flex justify-between text-sm font-mono uppercase">
            <span>Scenarios</span>
            <span>±20%</span>
          </div>
          <div className="flex justify-between text-sm font-mono uppercase">
            <span>History Window</span>
            <span>6 Months</span>
          </div>
        </div>
      </div>

      <div>
        <h3 className="font-display text-xl font-bold border-b border-ink mb-3">Monthly Trend</h3>
        <div className="flex flex-col gap-3">
          {projections.slice(0, 4).map(p => {
            const months = p.historicalMonths
            const prev = months[months.length - 2]
            const curr = months[months.length - 1]
            const delta = prev && prev.grossQuantity > 0
              ? ((curr.grossQuantity - prev.grossQuantity) / prev.grossQuantity) * 100
              : null
            return (
              <div key={p.account.id} className="flex flex-col gap-0.5">
                <div className="flex justify-between font-mono text-xs">
                  <span className="truncate max-w-[120px]" title={p.account.name}>{p.account.name}</span>
                  {delta !== null && (
                    <span className={delta > 10 ? 'text-primary' : delta < -10 ? 'text-ink/40' : 'text-ink/50'}>
                      {delta > 0 ? '+' : ''}{delta.toFixed(0)}%
                    </span>
                  )}
                </div>
                <div className="relative h-1.5 bg-ink/10">
                  <div
                    className={`absolute top-0 left-0 h-full ${p.riskLevel === 'critical' ? 'bg-primary' : 'bg-ink/40'}`}
                    style={{ width: `${Math.min(100, p.riskPercent ?? 0)}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function ProjectionsPage({ onNavigate }: Props) {
  const accounts = useAccountsStore(s => s.accounts)
  const projections = useProjections(accounts)

  const sorted = [...projections].sort((a, b) => riskSortOrder(a.riskLevel) - riskSortOrder(b.riskLevel))
  const criticalCount = projections.filter(p => p.riskLevel === 'critical').length

  return (
    <div className="bg-background-light text-ink antialiased">
      <div className="max-w-[1100px] mx-auto p-6 md:p-12 border-x border-ink/10 min-h-screen flex flex-col">

        <header className="text-center mb-8">
          <div className="border-y-2 border-ink py-4 mb-2">
            <h1 className="font-display text-5xl md:text-7xl font-black uppercase tracking-tighter">The Copilot Monitor</h1>
          </div>
          <div className="flex justify-between items-center font-mono text-sm uppercase border-b border-ink pb-1 px-1">
            <span>Vol. LXIV ... No. 32,705</span>
            <span className="font-bold flex items-center gap-2">
              <Github className="h-3 w-3 inline" />
              Quota Forecast &amp; Risk Intelligence Report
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
              className="underline underline-offset-4 decoration-primary font-bold"
            >
              Projections
            </button>
            <button
              onClick={() => onNavigate('compare')}
              className="hover:underline underline-offset-4 decoration-primary text-ink/60"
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
          <h2 className="font-display text-3xl font-bold">Quota Forecast Report</h2>
          <p className="font-body italic text-base text-ink/70">
            Six-month usage history and end-of-cycle projections across all monitored accounts.
            {criticalCount > 0 && (
              <span className="text-primary font-bold not-italic ml-2">
                {criticalCount} account{criticalCount > 1 ? 's' : ''} at critical risk.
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
                <div>
                  <h3 className="font-display text-2xl font-bold border-b border-ink/30 pb-1 mb-3">
                    Account Risk Assessment
                  </h3>
                  <table className="w-full font-mono text-sm">
                    <thead>
                      <tr className="border-b-2 border-ink">
                        <th className="text-left pb-1 pr-4 uppercase text-xs text-ink/50">Account</th>
                        <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50">Used</th>
                        <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50">Projected</th>
                        <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50">Limit</th>
                        <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50">Days Left</th>
                        <th className="text-right pb-1 uppercase text-xs text-ink/50">Risk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sorted.map(p => (
                        <tr key={p.account.id} className="border-b border-ink/10">
                          <td className="py-2 pr-4 font-bold max-w-[140px]">
                            <div className="truncate" title={p.account.name}>{p.account.name}</div>
                            <div className="font-normal text-ink/40 text-xs">@{p.account.username}</div>
                          </td>
                          <td className="py-2 pr-4 text-right text-ink/70">
                            {p.isLoading ? '…' : p.unlimited ? '∞' : p.used}
                          </td>
                          <td className={`py-2 pr-4 text-right font-bold ${p.riskLevel === 'critical' ? 'text-primary' : 'text-ink/80'}`}>
                            {p.isLoading ? '…' : p.unlimited ? '∞' : p.projectedAtReset ?? '—'}
                          </td>
                          <td className="py-2 pr-4 text-right text-ink/50">
                            {p.unlimited ? '∞' : p.entitlement > 0 ? p.entitlement : '—'}
                          </td>
                          <td className="py-2 pr-4 text-right text-ink/50">
                            {p.isLoading ? '…' : p.daysUntilReset ?? '—'}
                          </td>
                          <td className={`py-2 text-right ${RISK_CLASS[p.riskLevel]}`}>
                            {p.isLoading ? '…' : RISK_LABEL[p.riskLevel]}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h3 className="font-display text-2xl font-bold border-b border-ink/30 pb-1 mb-3">
                    Six-Month Usage Trend
                  </h3>
                  <TrendChart projections={projections} />
                  <div className="flex flex-wrap gap-4 mt-2">
                    {projections.map((p, i) => {
                      const STROKE_CLASSES = ['opacity-100', 'opacity-50', 'opacity-30', 'opacity-20']
                      return (
                        <div key={p.account.id} className="flex items-center gap-1.5">
                          <div
                            className={`w-4 h-px bg-ink ${STROKE_CLASSES[i % STROKE_CLASSES.length]}`}
                            style={{ height: '2px' }}
                          />
                          <span className="font-mono text-xs text-ink/60">{p.account.name}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-2xl font-bold border-b border-ink/30 pb-1 mb-3">
                    Per-Account Forecast
                  </h3>
                  <div className="flex flex-col gap-4">
                    {sorted.map(p => (
                      <AccountForecastCard key={p.account.id} proj={p} />
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>

          <aside className="md:col-span-4 border-l border-ink/20 pl-8 flex flex-col gap-10">
            <FleetProjectionSidebar projections={projections} />
          </aside>
        </main>

        <footer className="mt-16 pt-8 border-t-2 border-ink grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="font-display italic text-base">
            Forecasts are computed using a linear burn-rate model. Results are indicative only and subject to actual usage patterns.
          </div>
          <div className="font-mono text-xs flex flex-col gap-1 uppercase">
            <span className="font-bold border-b border-ink inline-block pb-1 mb-1">Forecast Parameters</span>
            <span>Model: Linear Extrapolation</span>
            <span>Lookback: 6 Months</span>
            <span>Scenarios: Optimistic/Base/Pessimistic</span>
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
