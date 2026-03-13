import { Github } from 'lucide-react'
import {
  ComposedChart, Bar, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useAccountsStore } from '@/store/accounts'
import { useHistory } from '@/hooks/useHistory'
import type { MonthRecord } from '@/hooks/useHistory'
import { useMeteredUsage } from '@/hooks/useMeteredUsage'
import type { MeteredUsageData } from '@/hooks/useMeteredUsage'
import type { AccountProjection } from '@/hooks/useProjections'
import type { Page } from '@/App'

interface Props {
  onNavigate: (page: Page) => void
}

function deltaLabel(delta: number | null): { text: string; cls: string } {
  if (delta === null) return { text: '—', cls: 'text-ink/30 italic' }
  if (delta > 5) return { text: `+${delta.toFixed(0)}%`, cls: 'text-primary font-bold' }
  if (delta < -5) return { text: `${delta.toFixed(0)}%`, cls: 'text-ink/50' }
  return { text: `${delta > 0 ? '+' : ''}${delta.toFixed(0)}%`, cls: 'text-ink/50' }
}

function MonthlyBarsChart({ months }: { months: MonthRecord[] }) {
  if (months.length === 0) return null

  const displayed = [...months].reverse()
  const maxReq = Math.max(1, ...displayed.map(m => m.totalRequests))

  const W = 540
  const H = 120
  const PAD = { top: 8, right: 8, bottom: 24, left: 44 }
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const barW = Math.floor(innerW / displayed.length) - 4

  const gridFractions = [0, 0.5, 1]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-label="Monthly usage bar chart">
      {gridFractions.map(f => {
        const y = PAD.top + innerH - f * innerH
        return (
          <g key={f}>
            <line
              x1={PAD.left} y1={y} x2={PAD.left + innerW} y2={y}
              stroke="rgba(17,17,17,0.08)" strokeWidth={0.5}
            />
            <text x={PAD.left - 4} y={y + 3} textAnchor="end" fontSize={9} fill="rgba(17,17,17,0.35)">
              {Math.round(f * maxReq)}
            </text>
          </g>
        )
      })}

      {displayed.map((m, i) => {
        const barH = maxReq > 0 ? (m.totalRequests / maxReq) * innerH : 0
        const x = PAD.left + i * (innerW / displayed.length) + 2
        const y = PAD.top + innerH - barH
        return (
          <g key={`${m.year}-${m.month}`}>
            <rect
              x={x} y={y} width={barW} height={barH}
              fill="rgba(17,17,17,0.75)"
            />
            <text
              x={x + barW / 2} y={H - 4}
              textAnchor="middle" fontSize={9} fill="rgba(17,17,17,0.45)"
            >
              {m.shortLabel}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function MonthlyLogTable({ months }: { months: MonthRecord[] }) {
  return (
    <table className="w-full font-mono text-sm">
      <thead>
        <tr className="border-b-2 border-ink">
          <th className="text-left pb-1 pr-4 uppercase text-xs text-ink/50">Month</th>
          <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50">Requests</th>
          <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50">MoM Δ</th>
          <th className="text-right pb-1 pr-4 uppercase text-xs text-ink/50">Cost (USD)</th>
          <th className="text-right pb-1 uppercase text-xs text-ink/50">Accounts</th>
        </tr>
      </thead>
      <tbody>
        {months.map(m => {
          const reqDelta = deltaLabel(m.deltaRequests)
          const costDelta = deltaLabel(m.deltaCost)
          return (
            <tr key={`${m.year}-${m.month}`} className="border-b border-ink/10 hover:bg-ink/[0.02]">
              <td className="py-2 pr-4 font-bold">{m.label}</td>
              <td className="py-2 pr-4 text-right">
                {m.totalRequests.toLocaleString()}
              </td>
              <td className={`py-2 pr-4 text-right ${reqDelta.cls}`}>
                {reqDelta.text}
              </td>
              <td className={`py-2 pr-4 text-right ${costDelta.cls}`}>
                {m.totalCost > 0 ? `$${m.totalCost.toFixed(2)}` : '—'}
              </td>
              <td className="py-2 text-right text-ink/50">
                {m.accounts.length}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function AccountHistorySection({ proj }: { proj: AccountProjection }) {
  const months = [...proj.historicalMonths].reverse()

  return (
    <div className="border border-ink/20 p-4">
      <div className="flex items-baseline justify-between mb-3">
        <div>
          <p className="font-display font-bold text-lg leading-tight">{proj.account.name}</p>
          <p className="font-mono text-xs text-ink/40 uppercase">@{proj.account.username}</p>
          {proj.topModel && (
            <p className="font-mono text-xs text-ink/50 mt-0.5">
              Top model: <span className="font-bold text-ink/70">{proj.topModel}</span>
            </p>
          )}
        </div>
        {proj.historyLoading && (
          <span className="font-mono text-xs text-ink/30 italic">Loading…</span>
        )}
      </div>

      <div className="mb-4">
          <p className="font-mono text-xs uppercase text-ink/40 border-b border-ink/20 pb-1 mb-2">
            Model Usage — Current Month
          </p>
          {proj.historyLoading ? (
            <p className="font-mono text-xs text-ink/30 italic py-2">Loading…</p>
          ) : proj.modelBreakdown.length === 0 ? (
            <p className="font-mono text-xs text-ink/30 italic py-2">No premium request data for this period.</p>
          ) : (
            <table className="w-full font-mono text-xs">
              <thead>
                <tr className="border-b border-ink/20">
                  <th className="text-left pb-1 pr-3 text-ink/40 uppercase font-normal">Model</th>
                  <th className="text-right pb-1 pr-3 text-ink/40 uppercase font-normal">Included Req.</th>
                  <th className="text-right pb-1 text-ink/40 uppercase font-normal">Gross Amt</th>
                </tr>
              </thead>
              <tbody>
                {proj.modelBreakdown.map((m, i) => (
                  <tr key={m.model} className={`border-b border-ink/8 ${i === 0 ? 'font-bold' : ''}`}>
                    <td className="py-1 pr-3 text-ink/80">
                      {i === 0 && <span className="text-primary mr-1">▲</span>}
                      {m.model}
                    </td>
                    <td className="py-1 pr-3 text-right">{m.grossQuantity.toLocaleString()}</td>
                    <td className="py-1 text-right text-ink/60">${m.grossAmount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      <p className="font-mono text-xs uppercase text-ink/40 border-b border-ink/20 pb-1 mb-2">
        Monthly History
      </p>
      <table className="w-full font-mono text-xs">
        <thead>
          <tr className="border-b border-ink/20">
            <th className="text-left pb-1 pr-3 text-ink/40 uppercase font-normal">Month</th>
            <th className="text-right pb-1 pr-3 text-ink/40 uppercase font-normal">Requests</th>
            <th className="text-right pb-1 text-ink/40 uppercase font-normal">Gross Amt</th>
          </tr>
        </thead>
        <tbody>
          {months.map(m => (
            <tr key={`${m.year}-${m.month}`} className="border-b border-ink/8">
              <td className="py-1 pr-3 text-ink/70">{m.label}</td>
              <td className="py-1 pr-3 text-right font-bold">{m.grossQuantity.toLocaleString()}</td>
              <td className="py-1 text-right text-ink/50">
                {m.grossAmount > 0 ? `$${m.grossAmount.toFixed(2)}` : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DailyMeteredChart({ metered }: { metered: MeteredUsageData }) {
  return (
    <div>
      <h3 className="font-display text-2xl font-bold border-b border-ink/30 pb-1 mb-3">
        Daily Premium Request Breakdown
      </h3>
      <p className="font-body italic text-sm text-ink/50 mb-3">
        Per-day Copilot Premium Request usage for {metered.monthLabel} {metered.year} across all accounts.
      </p>

      {metered.isLoading ? (
        <div className="h-[200px] flex items-center justify-center font-mono text-xs text-ink/30 italic animate-pulse bg-ink/5">
          Loading daily data…
        </div>
      ) : metered.dailyPoints.length === 0 ? (
        <div className="h-[200px] flex items-center justify-center font-mono text-xs text-ink/30 italic border border-dashed border-ink/20">
          No daily metered usage data available for this month.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="border border-ink/20 p-3">
              <p className="font-mono text-xs uppercase text-ink/40 mb-0.5">Total Units</p>
              <p className="font-mono text-xl font-bold">{metered.totalGrossQuantity.toLocaleString()}</p>
            </div>
            <div className="border border-ink/20 p-3">
              <p className="font-mono text-xs uppercase text-ink/40 mb-0.5">Gross Amount</p>
              <p className="font-mono text-xl font-bold">${metered.totalGrossAmount.toFixed(2)}</p>
            </div>
            <div className="border border-ink/20 p-3">
              <p className="font-mono text-xs uppercase text-ink/40 mb-0.5">Avg Price / Unit</p>
              <p className="font-mono text-xl font-bold">${metered.avgPricePerUnit.toFixed(4)}</p>
            </div>
          </div>

          <div className="border border-ink/10 p-4 bg-white/50">
            <ResponsiveContainer width="100%" height={200}>
              <ComposedChart
                data={metered.dailyPoints}
                margin={{ top: 10, right: 50, bottom: 10, left: -10 }}
              >
                <CartesianGrid strokeDasharray="2 2" stroke="rgba(17,17,17,0.08)" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={{ stroke: 'rgba(17,17,17,0.2)' }}
                  tickLine={false}
                  tick={{ fontSize: 9, fill: 'rgba(17,17,17,0.5)', fontFamily: 'monospace' }}
                  dy={6}
                />
                <YAxis
                  yAxisId="qty"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fill: 'rgba(17,17,17,0.5)', fontFamily: 'monospace' }}
                  width={38}
                />
                <YAxis
                  yAxisId="amt"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fill: 'rgba(17,17,17,0.5)', fontFamily: 'monospace' }}
                  tickFormatter={(v: number) => `$${v.toFixed(2)}`}
                  width={46}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-background-light)',
                    border: '1px solid rgba(17,17,17,0.2)',
                    borderRadius: '0',
                    fontFamily: 'monospace',
                    fontSize: '11px',
                  }}
                  labelFormatter={(day) => `${metered.monthLabel} ${day}`}
                  formatter={(value, name) => {
                    if (name === 'grossQuantity') return [(value as number).toLocaleString(), 'Units']
                    if (name === 'grossAmount') return [`$${(value as number).toFixed(4)}`, 'Gross Amt']
                    return [value as number, name as string]
                  }}
                />
                <Bar
                  yAxisId="qty"
                  dataKey="grossQuantity"
                  name="grossQuantity"
                  fill="rgba(17,17,17,0.75)"
                  radius={[2, 2, 0, 0]}
                />
                <Line
                  yAxisId="amt"
                  type="monotone"
                  dataKey="grossAmount"
                  name="grossAmount"
                  stroke="#ec1313"
                  strokeWidth={1.5}
                  dot={{ r: 2.5, fill: '#ec1313', stroke: '#ec1313' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  )
}

function HistorySidebar({
  months,
  totalRequests,
  totalCost,
  peakMonth,
  avgMonthlyRequests,
  avgWeeklyRequests,
  avgDailyRequests,
  isLoading,
}: {
  months: MonthRecord[]
  totalRequests: number
  totalCost: number
  peakMonth: MonthRecord | null
  avgMonthlyRequests: number
  avgWeeklyRequests: number
  avgDailyRequests: number
  isLoading: boolean
}) {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h3 className="font-display text-2xl font-bold border-b border-ink mb-4">Six-Month Summary</h3>
        {isLoading ? (
          <p className="font-mono text-xs text-ink/30 italic">Loading…</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-4 font-mono text-xs">
            <div className="border-b border-dotted border-ink/20 pb-2">
              <div className="text-ink/40 uppercase mb-0.5">Total Requests</div>
              <div className="font-bold text-base">{totalRequests.toLocaleString()}</div>
            </div>
            <div className="border-b border-dotted border-ink/20 pb-2">
              <div className="text-ink/40 uppercase mb-0.5">Total Cost</div>
              <div className="font-bold text-base">
                {totalCost > 0 ? `$${totalCost.toFixed(2)}` : <span className="text-ink/30 font-normal">—</span>}
              </div>
            </div>
            <div className="border-b border-dotted border-ink/20 pb-2">
              <div className="text-ink/40 uppercase mb-0.5">Avg / Month</div>
              <div className="font-bold text-base">{avgMonthlyRequests.toLocaleString()}</div>
            </div>
            <div className="border-b border-dotted border-ink/20 pb-2">
              <div className="text-ink/40 uppercase mb-0.5">Peak Month</div>
              <div className="font-bold text-base">
                {peakMonth ? peakMonth.shortLabel : <span className="text-ink/30 font-normal">—</span>}
              </div>
              {peakMonth && (
                <div className="text-ink/30 text-xs">{peakMonth.totalRequests.toLocaleString()} req</div>
              )}
            </div>
            <div className="border-b border-dotted border-ink/20 pb-2">
              <div className="text-ink/40 uppercase mb-0.5">Avg / Week</div>
              <div className="font-bold text-base">{avgWeeklyRequests.toLocaleString()}</div>
            </div>
            <div className="border-b border-dotted border-ink/20 pb-2">
              <div className="text-ink/40 uppercase mb-0.5">Avg / Day</div>
              <div className="font-bold text-base">{avgDailyRequests.toLocaleString()}</div>
            </div>
          </div>
        )}
      </div>

      <div>
        <h3 className="font-display text-xl font-bold border-b border-ink mb-3">Usage Bars</h3>
        <MonthlyBarsChart months={months} />
      </div>

      <div className="border-y border-ink py-6">
        <h3 className="font-display font-bold italic text-xl mb-2">The Ledger's Note</h3>
        <p className="font-body text-base mb-4 leading-tight italic">
          "Historical data is sourced directly from the GitHub Copilot billing API. Figures reflect net premium request consumption."
        </p>
        <div className="space-y-1">
          <div className="flex justify-between text-sm font-mono uppercase">
            <span>Lookback Window</span>
            <span>6 Months</span>
          </div>
          <div className="flex justify-between text-sm font-mono uppercase">
            <span>Granularity</span>
            <span>Monthly</span>
          </div>
          <div className="flex justify-between text-sm font-mono uppercase">
            <span>Source</span>
            <span>GitHub API</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function HistoryPage({ onNavigate }: Props) {
  const accounts = useAccountsStore(s => s.accounts)
  const history = useHistory(accounts)
  const metered = useMeteredUsage(accounts)

  return (
    <div className="bg-background-light text-ink antialiased">
      <div className="max-w-[1100px] mx-auto p-6 md:p-12 border-x border-ink/10 min-h-screen flex flex-col">

        <header className="text-center mb-8">
          <div className="border-y-2 border-ink py-4 mb-2">
            <h1 className="font-display text-5xl md:text-7xl font-black uppercase tracking-tighter">The Copilot Monitor</h1>
          </div>
          <div className="flex justify-between items-center font-mono text-sm uppercase border-b border-ink pb-1 px-1">
            <span>Vol. LXIV ... No. 32,706</span>
            <span className="font-bold flex items-center gap-2">
              <Github className="h-3 w-3 inline" />
              Usage History &amp; Cost Ledger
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
            <button className="underline underline-offset-4 decoration-primary font-bold">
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
          <h2 className="font-display text-3xl font-bold">Six-Month Usage Chronicle</h2>
          <p className="font-body italic text-base text-ink/70">
            A month-by-month accounting of premium request consumption and associated costs across all monitored accounts.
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
                    Fleet Monthly Totals
                  </h3>
                  {history.isLoading && history.months.length === 0 ? (
                    <p className="font-mono text-sm text-ink/30 italic py-4">Loading historical data…</p>
                  ) : (
                    <MonthlyLogTable months={history.months} />
                  )}
                </div>

                <DailyMeteredChart metered={metered} />

                <div>
                  <h3 className="font-display text-2xl font-bold border-b border-ink/30 pb-1 mb-3">
                    Per-Account Chronicle
                  </h3>
                  <div className="flex flex-col gap-4">
                    {history.projections.map(proj => (
                      <AccountHistorySection key={proj.account.id} proj={proj} />
                    ))}
                  </div>
                </div>

                <div className="mt-4 border-t border-ink pt-4 grid grid-cols-2 gap-8">
                  <div>
                    <h4 className="font-display font-bold uppercase text-sm mb-2">Editorial: Usage Patterns</h4>
                    <p className="font-body text-base leading-relaxed">
                      Month-over-month deltas reveal consumption trends. Sustained upward deltas warrant quota expansion planning before the next billing cycle.
                    </p>
                  </div>
                  <div className="bg-paper-darker p-4 border border-ink/20">
                    <h4 className="font-mono font-bold uppercase text-sm mb-2">Data Integrity Notice</h4>
                    <p className="font-mono text-sm leading-snug">
                      HISTORICAL DATA SOURCED FROM GITHUB BILLING API.<br />
                      FIGURES REFLECT NET PREMIUM REQUEST CONSUMPTION.<br />
                      CURRENT MONTH MAY BE INCOMPLETE.
                    </p>
                  </div>
                </div>
              </>
            )}
          </section>

          <aside className="md:col-span-4 border-l border-ink/20 pl-8 flex flex-col gap-10">
            <HistorySidebar
              months={history.months}
              totalRequests={history.totalRequests}
              totalCost={history.totalCost}
              peakMonth={history.peakMonth}
              avgMonthlyRequests={history.avgMonthlyRequests}
              avgWeeklyRequests={history.avgWeeklyRequests}
              avgDailyRequests={history.avgDailyRequests}
              isLoading={history.isLoading}
            />
          </aside>
        </main>

        <footer className="mt-16 pt-8 border-t-2 border-ink grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="font-display italic text-base">
            Historical data is retrieved from the GitHub Copilot usage API. All figures represent net premium request consumption over the reported period.
          </div>
          <div className="font-mono text-xs flex flex-col gap-1 uppercase">
            <span className="font-bold border-b border-ink inline-block pb-1 mb-1">Archive Parameters</span>
            <span>Lookback: 6 Months</span>
            <span>Granularity: Monthly</span>
            <span>Source: GitHub Copilot API</span>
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
