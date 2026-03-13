import { useQueries } from '@tanstack/react-query'
import { useAccountsStore } from '@/store/accounts'
import { fetchCopilotInternalUser, fetchPremiumRequestUsage, fetchHistoricalPremiumUsage } from '@/lib/github'
import type { Account, AccountQuota, PremiumRequestUsage } from '@/types'

const THIRTY_MINUTES = 30 * 60 * 1000
const ONE_HOUR = 60 * 60 * 1000
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export type RiskLevel = 'critical' | 'warning' | 'safe' | 'unknown'

export interface MonthlyDataPoint {
  year: number
  month: number
  label: string
  grossQuantity: number
  grossAmount: number
}

export interface ModelUsagePoint {
  model: string
  grossQuantity: number
  grossAmount: number
}

export interface AccountProjection {
  account: Account
  used: number
  entitlement: number
  unlimited: boolean
  isLoading: boolean
  hasError: boolean
  quotaResetDate: string | null
  historicalMonths: MonthlyDataPoint[]
  historyLoading: boolean
  dailyBurnRate: number | null
  projectedAtReset: number | null
  daysElapsed: number | null
  daysUntilReset: number | null
  totalDays: number | null
  timeElapsedPercent: number | null
  historicalAvg: number | null
  riskLevel: RiskLevel
  riskPercent: number | null
  topModel: string | null
  modelBreakdown: ModelUsagePoint[]
}

function getLastNMonths(n: number): { year: number; month: number }[] {
  const result: { year: number; month: number }[] = []
  const now = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    result.push({ year: d.getFullYear(), month: d.getMonth() + 1 })
  }
  return result
}

function calcProjectionMetrics(quotaResetDate: string, used: number) {
  const now = new Date()
  const nextReset = new Date(quotaResetDate)
  const prevReset = new Date(nextReset)
  prevReset.setMonth(prevReset.getMonth() - 1)

  const MS_PER_DAY = 1000 * 60 * 60 * 24
  const totalDays = Math.round((nextReset.getTime() - prevReset.getTime()) / MS_PER_DAY)
  const daysElapsed = Math.max(1, Math.floor((now.getTime() - prevReset.getTime()) / MS_PER_DAY))
  const daysUntilReset = Math.max(0, Math.ceil((nextReset.getTime() - now.getTime()) / MS_PER_DAY))

  if (daysElapsed < 2) return null

  const dailyBurnRate = used / daysElapsed
  const projectedAtReset = Math.round(used + dailyBurnRate * daysUntilReset)
  const timeElapsedPercent = Math.min(100, (daysElapsed / totalDays) * 100)

  return { dailyBurnRate, projectedAtReset, daysElapsed, daysUntilReset, totalDays, timeElapsedPercent }
}

function calcRisk(projected: number | null, entitlement: number): RiskLevel {
  if (projected === null || entitlement === 0) return 'unknown'
  const ratio = projected / entitlement
  if (ratio >= 0.95) return 'critical'
  if (ratio >= 0.80) return 'warning'
  return 'safe'
}

export function useProjections(accounts: Account[]): AccountProjection[] {
  const decryptAccountToken = useAccountsStore(s => s.decryptAccountToken)
  const NUM_MONTHS = 6
  const monthSlots = getLastNMonths(NUM_MONTHS)

  const quotaResults = useQueries({
    queries: accounts.map(account => ({
      queryKey: ['copilot-quota', account.id] as const,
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

  const historicalResults = useQueries({
    queries: accounts.flatMap(account =>
      monthSlots.map(({ year, month }) => ({
        queryKey: ['historical-usage', account.id, year, month] as const,
        queryFn: async (): Promise<PremiumRequestUsage | null> => {
          const token = await decryptAccountToken(account)
          return fetchHistoricalPremiumUsage(token, account.username, year, month)
        },
        staleTime: ONE_HOUR,
        retry: false,
      }))
    ),
  })

  return accounts.map((account, aIdx) => {
    const quotaResult = quotaResults[aIdx]
    const data = quotaResult.data
    const quota = data?.internalData?.quota_snapshots?.premium_interactions
    const unlimited = quota?.unlimited ?? false
    const used = quota && !unlimited ? quota.entitlement - quota.remaining : 0
    const entitlement = quota && !unlimited ? quota.entitlement : 0
    const quotaResetDate = data?.internalData?.quota_reset_date ?? null

    const historicalMonths: MonthlyDataPoint[] = monthSlots.map(({ year, month }, mIdx) => {
      const result = historicalResults[aIdx * NUM_MONTHS + mIdx]
      const items = result?.data?.usageItems ?? []
      return {
        year,
        month,
        label: MONTH_LABELS[month - 1],
        grossQuantity: items.reduce((s, i) => s + i.grossQuantity, 0),
        grossAmount: items.reduce((s, i) => s + i.grossAmount, 0),
      }
    })

    const historyLoading = monthSlots.some((_, mIdx) => historicalResults[aIdx * NUM_MONTHS + mIdx]?.isLoading)

    const completeMonths = historicalMonths.slice(0, -1)
    const last3 = completeMonths.slice(-3)
    const historicalAvg =
      last3.length > 0 ? Math.round(last3.reduce((s, m) => s + m.grossQuantity, 0) / last3.length) : null

    const currentMonthItems = historicalResults[aIdx * NUM_MONTHS + NUM_MONTHS - 1]?.data?.usageItems ?? []
    const modelMap = new Map<string, { grossQuantity: number; grossAmount: number }>()
    for (const item of currentMonthItems) {
      const existing = modelMap.get(item.model) ?? { grossQuantity: 0, grossAmount: 0 }
      modelMap.set(item.model, {
        grossQuantity: existing.grossQuantity + item.grossQuantity,
        grossAmount: existing.grossAmount + item.grossAmount,
      })
    }
    const modelBreakdown = [...modelMap.entries()]
      .map(([model, val]) => ({ model, ...val }))
      .sort((a, b) => b.grossQuantity - a.grossQuantity)
    const topModel = modelBreakdown.length > 0 ? modelBreakdown[0].model : null

    let projMetrics = null
    if (quotaResetDate && entitlement > 0 && !unlimited) {
      projMetrics = calcProjectionMetrics(quotaResetDate, used)
    }

    const riskLevel = projMetrics ? calcRisk(projMetrics.projectedAtReset, entitlement) : 'unknown'
    const riskPercent = projMetrics && entitlement > 0
      ? (projMetrics.projectedAtReset / entitlement) * 100
      : null

    return {
      account,
      used,
      entitlement,
      unlimited,
      isLoading: quotaResult.isLoading,
      hasError: quotaResult.isError || !!data?.error,
      quotaResetDate,
      historicalMonths,
      historyLoading,
      dailyBurnRate: projMetrics?.dailyBurnRate ?? null,
      projectedAtReset: projMetrics?.projectedAtReset ?? null,
      daysElapsed: projMetrics?.daysElapsed ?? null,
      daysUntilReset: projMetrics?.daysUntilReset ?? null,
      totalDays: projMetrics?.totalDays ?? null,
      timeElapsedPercent: projMetrics?.timeElapsedPercent ?? null,
      historicalAvg,
      riskLevel,
      riskPercent,
      topModel,
      modelBreakdown,
    }
  })
}
