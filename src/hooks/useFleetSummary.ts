import { useQueries } from '@tanstack/react-query'
import { useAccountsStore } from '@/store/accounts'
import { fetchCopilotInternalUser, fetchPremiumRequestUsage } from '@/lib/github'
import { calcUsagePercent } from '@/lib/utils'
import type { Account, AccountQuota } from '@/types'

const THIRTY_MINUTES = 30 * 60 * 1000

export interface AccountSummary {
  account: Account
  isLoading: boolean
  hasError: boolean
  unlimited: boolean
  used: number
  entitlement: number
  percent: number
  cost: number
}

export interface FleetSummary {
  totalAccounts: number
  loadedCount: number
  loadingCount: number
  errorCount: number
  totalUsed: number
  totalEntitlement: number
  fleetUsagePercent: number
  criticalCount: number
  unlimitedCount: number
  totalCost: number
  perAccount: AccountSummary[]
}

export function useFleetSummary(accounts: Account[]): FleetSummary {
  const decryptAccountToken = useAccountsStore(s => s.decryptAccountToken)

  const results = useQueries({
    queries: accounts.map(account => ({
      queryKey: ['copilot-quota', account.id],
      queryFn: async (): Promise<AccountQuota> => {
        const token = await decryptAccountToken(account)
        const [internalResult, billingResult] = await Promise.allSettled([
          fetchCopilotInternalUser(token),
          fetchPremiumRequestUsage(token, account.username),
        ])
        return {
          account,
          internalData: internalResult.status === 'fulfilled' ? internalResult.value : null,
          billingData: billingResult.status === 'fulfilled' ? billingResult.value : null,
          error: internalResult.status === 'rejected' ? String(internalResult.reason) : null,
          lastUpdated: Date.now(),
        }
      },
      staleTime: THIRTY_MINUTES,
      refetchInterval: THIRTY_MINUTES,
    })),
  })

  const perAccount: AccountSummary[] = results.map((result, i) => {
    const account = accounts[i]
    const data = result.data
    const quota = data?.internalData?.quota_snapshots?.premium_interactions
    const unlimited = quota?.unlimited ?? false
    const used = quota && !unlimited ? quota.entitlement - quota.remaining : 0
    const entitlement = quota && !unlimited ? quota.entitlement : 0
    const percent = entitlement > 0 ? calcUsagePercent(entitlement, quota!.remaining) : 0
    const cost = data?.billingData?.usageItems?.reduce((s, item) => s + item.netAmount, 0) ?? 0

    return {
      account,
      isLoading: result.isLoading,
      hasError: result.isError || !!data?.error,
      unlimited,
      used,
      entitlement,
      percent,
      cost,
    }
  })

  const loaded = perAccount.filter(a => !a.isLoading && !a.hasError)
  const limited = loaded.filter(a => !a.unlimited)
  const totalUsed = limited.reduce((s, a) => s + a.used, 0)
  const totalEntitlement = limited.reduce((s, a) => s + a.entitlement, 0)
  const totalCost = perAccount.reduce((s, a) => s + a.cost, 0)

  return {
    totalAccounts: accounts.length,
    loadedCount: loaded.length,
    loadingCount: perAccount.filter(a => a.isLoading).length,
    errorCount: perAccount.filter(a => a.hasError).length,
    totalUsed,
    totalEntitlement,
    fleetUsagePercent: totalEntitlement > 0 ? (totalUsed / totalEntitlement) * 100 : 0,
    criticalCount: limited.filter(a => a.percent > 85).length,
    unlimitedCount: loaded.filter(a => a.unlimited).length,
    totalCost,
    perAccount,
  }
}
