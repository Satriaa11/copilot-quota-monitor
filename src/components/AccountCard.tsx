import { useQueryClient } from '@tanstack/react-query'
import { RefreshCw, Trash2, AlertCircle, Clock, Zap } from 'lucide-react'
import { useCopilotQuota } from '@/hooks/useCopilotQuota'
import { useAccountsStore } from '@/store/accounts'
import { QuotaRadialChart } from '@/components/QuotaRadialChart'
import { Button } from '@/components/ui/button'
import { formatPlanName, getDaysUntilReset, getUsageColor, calcUsagePercent } from '@/lib/utils'
import type { Account } from '@/types'

interface Props {
  account: Account
}

export function AccountCard({ account }: Props) {
  const removeAccount = useAccountsStore(s => s.removeAccount)
  const { data, isLoading, error, isFetching } = useCopilotQuota(account)
  const queryClient = useQueryClient()

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['copilot-quota', account.id] })
  }

  const handleDelete = () => {
    if (confirm(`Hapus akun "${account.name}"?`)) {
      removeAccount(account.id)
    }
  }

  const quota = data?.internalData?.quota_snapshots?.premium_interactions
  const daysUntilReset = data?.internalData?.quota_reset_date
    ? getDaysUntilReset(data.internalData.quota_reset_date)
    : null
  const plan = data?.internalData?.copilot_plan

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4 hover:border-zinc-700 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold text-zinc-100 truncate">{account.name}</h3>
          <p className="text-sm text-zinc-500 truncate">@{account.username}</p>
          {plan && (
            <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded-full bg-blue-900/40 text-blue-400 border border-blue-900/60">
              {formatPlanName(plan)}
            </span>
          )}
        </div>
        <div className="flex gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleRefresh}
            disabled={isFetching}
            className="h-7 w-7"
            title="Refresh"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDelete}
            className="h-7 w-7 text-zinc-600 hover:text-red-400"
            title="Hapus akun"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <div className="flex flex-col items-center gap-2">
            <RefreshCw className="h-6 w-6 text-zinc-600 animate-spin" />
            <p className="text-sm text-zinc-600">Memuat data...</p>
          </div>
        </div>
      )}

      {!isLoading && (error ?? data?.error) && (
        <div className="flex items-start gap-2 p-3 bg-red-900/20 border border-red-900/40 rounded-lg">
          <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 shrink-0" />
          <p className="text-sm text-red-400">{String(error ?? data?.error)}</p>
        </div>
      )}

      {!isLoading && quota && (
        <div className="flex flex-col items-center gap-4">
          <QuotaRadialChart snapshot={quota} size={130} />

          {!quota.unlimited && (
            <div className="w-full space-y-2">
              <div className="flex justify-between text-xs text-zinc-400">
                <span>Terpakai</span>
                <span className="font-mono font-medium text-zinc-200">
                  {quota.entitlement - quota.remaining} / {quota.entitlement}
                </span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${calcUsagePercent(quota.entitlement, quota.remaining)}%`,
                    backgroundColor: getUsageColor(calcUsagePercent(quota.entitlement, quota.remaining)),
                  }}
                />
              </div>
              <div className="flex justify-between text-xs text-zinc-500">
                <span className="flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  Sisa: {quota.remaining} requests
                </span>
                {daysUntilReset !== null && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Reset {daysUntilReset}h lagi
                  </span>
                )}
              </div>
            </div>
          )}

          {quota.unlimited && (
            <p className="text-sm text-green-400 text-center">Premium requests tidak terbatas</p>
          )}
        </div>
      )}

      {data?.lastUpdated && (
        <p className="text-[10px] text-zinc-700 text-center">
          Update: {new Date(data.lastUpdated).toLocaleTimeString('id-ID')}
        </p>
      )}
    </div>
  )
}
