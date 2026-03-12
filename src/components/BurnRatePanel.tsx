interface Props {
  used: number
  entitlement: number
  quotaResetDate: string
}

interface BurnRateMetrics {
  dailyBurnRate: number
  projectedTotal: number
  daysElapsed: number
  daysUntilReset: number
  totalDays: number
  timeElapsedPercent: number
  insufficientData: boolean
}

function calcBurnRateMetrics(quotaResetDate: string, used: number): BurnRateMetrics {
  const now = new Date()
  const nextReset = new Date(quotaResetDate)

  const prevReset = new Date(nextReset)
  prevReset.setMonth(prevReset.getMonth() - 1)

  const MS_PER_DAY = 1000 * 60 * 60 * 24
  const totalDays = Math.round((nextReset.getTime() - prevReset.getTime()) / MS_PER_DAY)
  const daysElapsed = Math.max(1, Math.floor((now.getTime() - prevReset.getTime()) / MS_PER_DAY))
  const daysUntilReset = Math.max(0, Math.ceil((nextReset.getTime() - now.getTime()) / MS_PER_DAY))

  const dailyBurnRate = used / daysElapsed
  const projectedTotal = Math.round(used + dailyBurnRate * daysUntilReset)

  return {
    dailyBurnRate,
    projectedTotal,
    daysElapsed,
    daysUntilReset,
    totalDays,
    timeElapsedPercent: Math.min(100, (daysElapsed / totalDays) * 100),
    insufficientData: daysElapsed < 3,
  }
}

export function BurnRatePanel({ used, entitlement, quotaResetDate }: Props) {
  const m = calcBurnRateMetrics(quotaResetDate, used)
  const quotaUsedPercent = Math.min(100, (used / entitlement) * 100)
  const projectedPercent = Math.min(110, (m.projectedTotal / entitlement) * 100)
  const isOverProjected = m.projectedTotal > entitlement
  const isPaceOk = quotaUsedPercent <= m.timeElapsedPercent + 10

  return (
    <div className="mt-3 pt-3 border-t border-ink/10 grid grid-cols-12 gap-4">
      <div className="col-span-3">
        <p className="font-mono text-xs uppercase text-ink/40 tracking-wider">Tier 1 Analysis</p>
      </div>

      <div className="col-span-9 flex flex-col gap-3">
        {m.insufficientData ? (
          <p className="font-mono text-sm text-ink/40 italic">
            Insufficient data — &lt;3 days elapsed in cycle
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <div className="flex justify-between font-mono text-xs uppercase text-ink/50 mb-1">
                  <span>Time Elapsed</span>
                  <span>{m.daysElapsed}/{m.totalDays} days</span>
                </div>
                <div className="relative h-3 bg-ink/10 border border-ink/20">
                  <div
                    className="absolute top-0 left-0 h-full bg-ink/40"
                    style={{ width: `${m.timeElapsedPercent}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-mono text-xs uppercase text-ink/50 mb-1">
                  <span>Quota Used</span>
                  <span>{quotaUsedPercent.toFixed(0)}%</span>
                </div>
                <div className="relative h-3 bg-ink/10 border border-ink/20">
                  <div
                    className={`absolute top-0 left-0 h-full transition-all ${isPaceOk ? 'bg-ink/40' : 'bg-primary/70'}`}
                    style={{ width: `${quotaUsedPercent}%` }}
                  />
                  <div
                    className="absolute top-0 h-full w-px bg-ink/30"
                    style={{ left: `${m.timeElapsedPercent}%` }}
                    title="Time elapsed marker"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase text-ink/40 mb-0.5">Burn Rate</p>
                <p className="font-mono text-base font-bold">
                  {m.dailyBurnRate.toFixed(1)}
                  <span className="font-normal text-xs text-ink/50 ml-1">req/day</span>
                </p>
              </div>

              <div>
                <p className="font-mono text-xs uppercase text-ink/40 mb-0.5">Days Until Reset</p>
                <p className="font-mono text-base font-bold">
                  {m.daysUntilReset}
                  <span className="font-normal text-xs text-ink/50 ml-1">days</span>
                </p>
              </div>

              <div className="text-right">
                <p className="font-mono text-xs uppercase text-ink/40 mb-0.5">Projected at Reset</p>
                <p className={`font-mono text-base font-bold ${isOverProjected ? 'text-primary' : ''}`}>
                  {m.projectedTotal}
                  <span className={`font-normal text-xs ml-1 ${isOverProjected ? 'text-primary/70' : 'text-ink/50'}`}>
                    / {entitlement} {isOverProjected ? '— OVER LIMIT' : '— on track'}
                  </span>
                </p>

                <div className="relative h-2 bg-ink/10 border border-ink/20 mt-1.5 w-32 ml-auto">
                  <div
                    className={`absolute top-0 left-0 h-full ${isOverProjected ? 'bg-primary' : 'bg-ink/40'}`}
                    style={{ width: `${Math.min(100, projectedPercent)}%` }}
                  />
                  {isOverProjected && (
                    <div className="absolute top-0 right-0 h-full w-px bg-primary" />
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
