import type { UsageItem } from '@/types'

interface Props {
  usageItems: UsageItem[] | null
}

interface ModelData {
  model: string
  quantity: number
  cost: number
}

function groupByModel(items: UsageItem[]): ModelData[] {
  const map = new Map<string, { quantity: number; cost: number }>()
  for (const item of items) {
    const prev = map.get(item.model) ?? { quantity: 0, cost: 0 }
    map.set(item.model, {
      quantity: prev.quantity + item.netQuantity,
      cost: prev.cost + item.netAmount,
    })
  }
  return Array.from(map.entries())
    .map(([model, d]) => ({ model, ...d }))
    .sort((a, b) => b.quantity - a.quantity)
}

const SEGMENT_COLORS = [
  'rgba(17,17,17,1)',
  'rgba(17,17,17,0.65)',
  'rgba(17,17,17,0.45)',
  'rgba(17,17,17,0.28)',
  'rgba(17,17,17,0.16)',
]

function getSegmentColor(index: number): string {
  return SEGMENT_COLORS[Math.min(index, SEGMENT_COLORS.length - 1)]
}

function formatModel(raw: string): string {
  return raw
    .replace(/-(\d)/g, ' $1')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim()
    .slice(0, 20)
}

export function ModelUsagePanel({ usageItems }: Props) {
  const isUnavailable = usageItems === null
  const models = usageItems ? groupByModel(usageItems) : []
  const totalQuantity = models.reduce((s, m) => s + m.quantity, 0)
  const isEmpty = !isUnavailable && (models.length === 0 || totalQuantity === 0)

  const maxCost = models.length > 0 ? Math.max(...models.map(m => m.cost)) : 0
  const hasCost = maxCost > 0

  return (
    <div className="mt-3 pt-3 border-t border-ink/10 grid grid-cols-12 gap-4">
      <div className="col-span-3">
        <p className="font-mono text-xs uppercase text-ink/40 tracking-wider">Tier 2 Analysis</p>
      </div>

      <div className="col-span-9 flex flex-col gap-4">
        {isUnavailable ? (
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-ink/20 shrink-0" />
            <p className="font-mono text-xs text-ink/40 italic">
              Billing data unavailable — endpoint returned no response for this account
            </p>
          </div>
        ) : isEmpty ? (
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-ink/20 shrink-0" />
            <p className="font-mono text-xs text-ink/40 italic">
              No premium requests billed this cycle
            </p>
          </div>
        ) : (
          <>
            <div>
              <div className="flex justify-between font-mono text-xs uppercase text-ink/50 mb-1">
                <span>Model Usage Breakdown</span>
                <span>{totalQuantity.toLocaleString()} req</span>
              </div>

              <div className="flex h-4 border border-ink/20 overflow-hidden">
                {models.map((m, i) => (
                  <div
                    key={m.model}
                    title={`${m.model}: ${m.quantity} req (${((m.quantity / totalQuantity) * 100).toFixed(1)}%)`}
                    style={{
                      width: `${(m.quantity / totalQuantity) * 100}%`,
                      backgroundColor: getSegmentColor(i),
                      flexShrink: 0,
                    }}
                  />
                ))}
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                {models.map((m, i) => {
                  const pct = ((m.quantity / totalQuantity) * 100).toFixed(0)
                  return (
                    <div key={m.model} className="flex items-center gap-1.5">
                      <div
                        className="w-2.5 h-2.5 shrink-0"
                        style={{ backgroundColor: getSegmentColor(i) }}
                      />
                      <span className="font-mono text-xs text-ink/70">{formatModel(m.model)}</span>
                      <span className="font-mono text-xs text-ink/40">{pct}%</span>
                      <span className="font-mono text-xs text-ink/30">({m.quantity})</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {hasCost && (
              <div>
                <div className="flex justify-between font-mono text-xs uppercase text-ink/50 mb-1.5">
                  <span>Cost by Model</span>
                  <span>Total: ${models.reduce((s, m) => s + m.cost, 0).toFixed(2)}</span>
                </div>

                <div className="flex flex-col gap-2">
                  {models
                    .slice()
                    .sort((a, b) => b.cost - a.cost)
                    .map((m, i) => (
                      <div key={m.model} className="grid grid-cols-12 items-center gap-2">
                        <span
                          className="col-span-4 font-mono text-xs text-ink/70 truncate"
                          title={m.model}
                        >
                          {formatModel(m.model)}
                        </span>
                        <div className="col-span-6 relative h-3 bg-ink/8 border border-ink/15">
                          <div
                            className="absolute top-0 left-0 h-full"
                            style={{
                              width: `${(m.cost / maxCost) * 100}%`,
                              backgroundColor: getSegmentColor(i),
                            }}
                          />
                        </div>
                        <span className="col-span-2 font-mono text-xs text-ink/60 text-right">
                          ${m.cost.toFixed(2)}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
