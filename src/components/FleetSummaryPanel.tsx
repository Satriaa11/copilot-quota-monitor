import { useFleetSummary } from '@/hooks/useFleetSummary'
import type { Account } from '@/types'

interface Props {
  accounts: Account[]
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

function fleetStatus(criticalCount: number, fleetPct: number): string {
  if (criticalCount > 0) return 'CRITICAL'
  if (fleetPct > 60) return 'WARNING'
  return 'NOMINAL'
}

export function FleetSummaryPanel({ accounts }: Props) {
  const s = useFleetSummary(accounts)

  if (accounts.length === 0) return null

  const status = fleetStatus(s.criticalCount, s.fleetUsagePercent)
  const statusColor = status === 'CRITICAL' ? 'text-primary' : status === 'WARNING' ? 'text-ink/70' : 'text-ink/50'

  const r = 14
  const circum = 2 * Math.PI * r

  const donutSegments = s.perAccount
    .filter(a => !a.isLoading && !a.unlimited && a.used > 0)
    .sort((a, b) => b.used - a.used)
    .reduce<{ account: Account; used: number; percent: number; dashLen: number; offset: number; color: string }[]>(
      (acc, a, i) => {
        const frac = s.totalEntitlement > 0 ? a.used / s.totalEntitlement : 0
        const dashLen = frac * circum
        const offset = acc.reduce((sum, seg) => sum + seg.dashLen, 0)
        acc.push({ account: a.account, used: a.used, percent: a.percent, dashLen, offset, color: getDonutColor(a.percent, i) })
        return acc
      },
      []
    )

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h3 className="font-display text-2xl font-bold border-b border-ink mb-4">Fleet Health</h3>

        <div className="relative w-40 h-40 mx-auto mb-4">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
            <circle
              cx="18" cy="18" r={r} fill="none"
              stroke="rgba(17,17,17,0.08)" strokeWidth="2.5"
            />
            {s.loadingCount === s.totalAccounts ? (
              <circle
                cx="18" cy="18" r={r} fill="none"
                stroke="rgba(17,17,17,0.15)" strokeWidth="2.5"
                strokeDasharray={`${circum * 0.3} ${circum * 0.7}`}
                strokeDashoffset="0"
              />
            ) : (
              donutSegments.map(seg => (
                <circle
                  key={seg.account.id}
                  cx="18" cy="18" r={r} fill="none"
                  stroke={seg.color}
                  strokeWidth="2.5"
                  strokeDasharray={`${seg.dashLen} ${circum - seg.dashLen}`}
                  strokeDashoffset={-seg.offset}
                />
              ))
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            {s.loadingCount > 0 && s.loadedCount === 0 ? (
              <span className="font-mono text-xs uppercase text-ink/40">Loading…</span>
            ) : (
              <>
                <span className="font-mono text-xs uppercase text-ink/40">Fleet</span>
                <span className="font-display font-bold text-2xl leading-none">
                  {s.fleetUsagePercent.toFixed(0)}%
                </span>
                <span className={`font-mono text-xs uppercase mt-0.5 ${statusColor}`}>{status}</span>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 font-mono text-xs">
          <div className="border-b border-dotted border-ink/20 pb-2">
            <div className="text-ink/40 uppercase mb-0.5">Used / Entitlement</div>
            <div className="font-bold text-base">{s.totalUsed} <span className="font-normal text-ink/50">/ {s.totalEntitlement}</span></div>
          </div>
          <div className="border-b border-dotted border-ink/20 pb-2">
            <div className="text-ink/40 uppercase mb-0.5">Critical Accts</div>
            <div className={`font-bold text-base ${s.criticalCount > 0 ? 'text-primary' : ''}`}>
              {s.criticalCount}
              <span className="font-normal text-ink/50 text-xs ml-1">of {s.totalAccounts}</span>
            </div>
          </div>
          <div className="border-b border-dotted border-ink/20 pb-2">
            <div className="text-ink/40 uppercase mb-0.5">Unlimited Seats</div>
            <div className="font-bold text-base">{s.unlimitedCount}</div>
          </div>
          <div className="border-b border-dotted border-ink/20 pb-2">
            <div className="text-ink/40 uppercase mb-0.5">Total Cost</div>
            <div className="font-bold text-base">
              {s.totalCost > 0 ? `$${s.totalCost.toFixed(2)}` : <span className="text-ink/30 font-normal">—</span>}
            </div>
          </div>
        </div>
      </div>

      <div>
        <h3 className="font-display text-xl font-bold border-b border-ink mb-3">Cost Ledger</h3>
        <div className="flex flex-col gap-3">
          {s.perAccount.map(a => (
            <div key={a.account.id} className="flex flex-col gap-1">
              <div className="flex justify-between items-end">
                <span className="font-mono text-sm truncate max-w-[130px]" title={a.account.name}>
                  {a.account.name}
                </span>
                <span className="font-mono text-xs text-ink/50 shrink-0">
                  {a.isLoading ? '…' : a.unlimited ? '∞' : `${a.used}/${a.entitlement}`}
                </span>
              </div>
              {!a.isLoading && !a.unlimited && a.entitlement > 0 && (
                <div className="relative h-1.5 bg-ink/10 border border-ink/20">
                  <div
                    className={`absolute top-0 left-0 h-full transition-all ${a.percent > 85 ? 'bg-primary' : 'bg-ink/50'}`}
                    style={{ width: `${Math.min(a.percent, 100)}%` }}
                  />
                </div>
              )}
              <div className="flex justify-between font-mono text-xs text-ink/40">
                <span className="uppercase">{a.hasError ? 'error' : a.unlimited ? 'unlimited plan' : `${a.percent}%`}</span>
                <span>{a.cost > 0 ? `$${a.cost.toFixed(2)}` : '—'}</span>
              </div>
            </div>
          ))}
          {s.totalAccounts === 0 && (
            <div className="text-center italic text-sm font-mono text-ink/40">No active ledgers</div>
          )}
        </div>
      </div>
    </div>
  )
}
