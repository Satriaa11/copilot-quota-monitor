import { useQueryClient } from '@tanstack/react-query'
import { Trash2, AlertCircle, RefreshCw } from 'lucide-react'
import { useCopilotQuota } from '@/hooks/useCopilotQuota'
import { useAccountsStore } from '@/store/accounts'
import { calcUsagePercent } from '@/lib/utils'
import { BurnRatePanel } from '@/components/BurnRatePanel'
import { ModelUsagePanel } from '@/components/ModelUsagePanel'
import type { Account } from '@/types'

interface Props {
  account: Account
  period?: 'weekly' | 'monthly'
}

function calcWeeklyValues(used: number, entitlement: number, quotaResetDate: string) {
  const now = new Date()
  const nextReset = new Date(quotaResetDate)
  const prevReset = new Date(nextReset)
  prevReset.setMonth(prevReset.getMonth() - 1)
  const MS_PER_DAY = 1000 * 60 * 60 * 24
  const totalDays = Math.max(7, Math.round((nextReset.getTime() - prevReset.getTime()) / MS_PER_DAY))
  const daysElapsed = Math.max(1, Math.floor((now.getTime() - prevReset.getTime()) / MS_PER_DAY))
  const weeklyUsed = Math.round((used / daysElapsed) * 7)
  const weeklyEntitlement = Math.round(entitlement / (totalDays / 7))
  return { weeklyUsed, weeklyEntitlement }
}

export function AccountCard({ account, period = 'monthly' }: Props) {
  const removeAccount = useAccountsStore(s => s.removeAccount)
  const { data, isLoading, error, isFetching } = useCopilotQuota(account)
  const queryClient = useQueryClient()

  const handleDelete = () => {
    if (confirm(`Hapus akun "${account.name}"?`)) {
      removeAccount(account.id)
    }
  }

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['copilot-quota', account.id] })
  }

  const quota = data?.internalData?.quota_snapshots?.premium_interactions

  let percentage = 0
  let used = 0
  let total = 300

  if (quota && !quota.unlimited) {
    used = quota.entitlement - quota.remaining
    total = quota.entitlement
    percentage = calcUsagePercent(total, quota.remaining)
  }

  let displayUsed = used
  let displayTotal = total
  let displayPercentage = percentage

  if (period === 'weekly' && quota && !quota.unlimited && data?.internalData?.quota_reset_date) {
    const w = calcWeeklyValues(used, total, data.internalData.quota_reset_date)
    displayUsed = w.weeklyUsed
    displayTotal = w.weeklyEntitlement
    displayPercentage = displayTotal > 0 ? (displayUsed / displayTotal) * 100 : 0
  }

  const isCritical = displayPercentage > 85

  return (
    <div className="group relative flex flex-col">
      <div className="grid grid-cols-12 gap-4 items-center">
        <div className="col-span-3">
          <div className="flex items-start gap-2">
            <h3 className="font-display font-bold text-xl uppercase leading-tight truncate" title={account.name}>
              {account.name} <br/>
              <span className="font-mono text-sm font-normal opacity-60 flex items-center gap-2">
                ID: {account.id.substring(0, 6).toUpperCase()}
                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                  <button onClick={handleRefresh} disabled={isFetching} className="text-ink/40 hover:text-ink transition-colors" title="Refresh">
                    <RefreshCw className={`h-3 w-3 ${isFetching ? 'animate-spin' : ''}`} />
                  </button>
                  <button onClick={handleDelete} className="text-ink/40 hover:text-primary transition-colors" title="Hapus akun">
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </span>
            </h3>
          </div>
        </div>
        
        {isLoading ? (
          <div className="col-span-9 flex items-center font-mono text-sm opacity-50">
            <span className="material-symbols-outlined animate-spin text-sm mr-2" style={{ animation: "spin 1s linear infinite" }}>refresh</span> Loading telemetry...
          </div>
        ) : error || data?.error ? (
          <div className="col-span-9 flex items-center gap-2 font-mono text-sm text-primary border border-primary/20 bg-primary/5 p-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="truncate">{String(error ?? data?.error)}</span>
          </div>
        ) : quota ? (
          quota.unlimited ? (
            <div className="col-span-9 font-mono text-base italic opacity-70">
              Infinite Entitlement Granted
            </div>
          ) : (
            <div className="col-span-9">
              <div className="grid grid-cols-9 gap-4 items-center">
                <div className="col-span-7">
                  <div className="relative h-8 bullet-graph-bg border border-ink">
                    <div 
                      className={`absolute top-2 left-0 h-4 ${isCritical ? 'bg-primary' : 'bg-ink'} transition-all duration-1000`} 
                      style={{ width: `${Math.min(displayPercentage, 100)}%` }}
                    ></div>
                    <div className="absolute top-0 left-[85%] h-full w-0.5 bg-primary"></div>
                  </div>
                  <div className="flex justify-between font-mono text-xs mt-1 uppercase">
                    <span>0</span>
                    <span>{Math.round(displayTotal * 0.5)}</span>
                    <span>{Math.round(displayTotal * 0.75)}</span>
                    <span>{displayTotal}</span>
                  </div>
                </div>
                <div className="col-span-2 text-right">
                  <div className={`font-mono text-xl font-bold ${isCritical ? 'text-primary' : ''}`}>
                    {displayUsed}
                  </div>
                  <div className={`font-mono text-xs uppercase ${isCritical ? 'text-primary/70' : 'text-ink/50'}`}>
                    {isCritical
                      ? 'Critical Limit'
                      : period === 'weekly' ? 'Req / Week' : 'Seats Used'}
                  </div>
                </div>
              </div>
              {data?.internalData?.quota_reset_date && (
                <BurnRatePanel
                  used={used}
                  entitlement={total}
                  quotaResetDate={data.internalData.quota_reset_date}
                />
              )}
            </div>
          )
        ) : (
          <div className="col-span-9 flex items-center font-mono text-sm opacity-50">
            No quota data available
          </div>
        )}
      </div>

      {data && !isLoading && (
        <ModelUsagePanel usageItems={data.billingData?.usageItems ?? null} />
      )}
    </div>
  )
}
