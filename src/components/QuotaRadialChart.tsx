import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts'
import { calcUsagePercent, getUsageColor } from '@/lib/utils'
import type { QuotaSnapshot } from '@/types'

interface Props {
  snapshot: QuotaSnapshot
  size?: number
}

export function QuotaRadialChart({ snapshot, size = 120 }: Props) {
  if (snapshot.unlimited) {
    return (
      <div className="flex items-center justify-center" style={{ width: size, height: size }}>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-400">∞</div>
          <div className="text-xs text-zinc-500">unlimited</div>
        </div>
      </div>
    )
  }

  const percent = calcUsagePercent(snapshot.entitlement, snapshot.remaining)
  const color = getUsageColor(percent)
  const data = [{ value: percent }]

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart
          cx="50%"
          cy="50%"
          innerRadius="65%"
          outerRadius="90%"
          data={data}
          startAngle={90}
          endAngle={-270}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar
            background={{ fill: '#27272a' }}
            dataKey="value"
            fill={color}
            cornerRadius={4}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-xl font-bold" style={{ color }}>{percent}%</span>
        <span className="text-[10px] text-zinc-500">used</span>
      </div>
    </div>
  )
}
