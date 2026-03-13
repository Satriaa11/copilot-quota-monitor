import { useMemo } from 'react'
import { useProjections } from './useProjections'
import type { AccountProjection } from './useProjections'
import type { Account } from '@/types'

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export interface MonthRecord {
  year: number
  month: number
  label: string
  shortLabel: string
  totalRequests: number
  totalCost: number
  accounts: {
    account: Account
    requests: number
    cost: number
    isLoading: boolean
  }[]
  deltaRequests: number | null
  deltaCost: number | null
}

export interface HistoryData {
  projections: AccountProjection[]
  months: MonthRecord[]
  totalRequests: number
  totalCost: number
  peakMonth: MonthRecord | null
  avgMonthlyRequests: number
  avgWeeklyRequests: number
  avgDailyRequests: number
  isLoading: boolean
  hasAccounts: boolean
}

export function useHistory(accounts: Account[]): HistoryData {
  const projections = useProjections(accounts)

  const data = useMemo<HistoryData>(() => {
    const hasAccounts = accounts.length > 0
    const isLoading = projections.some(p => p.isLoading || p.historyLoading)

    type MonthKey = string
    const monthMap = new Map<MonthKey, {
      year: number
      month: number
      totalRequests: number
      totalCost: number
      accounts: MonthRecord['accounts']
    }>()

    for (const proj of projections) {
      for (const m of proj.historicalMonths) {
        const key: MonthKey = `${m.year}-${String(m.month).padStart(2, '0')}`
        if (!monthMap.has(key)) {
          monthMap.set(key, {
            year: m.year,
            month: m.month,
            totalRequests: 0,
            totalCost: 0,
            accounts: [],
          })
        }
        const entry = monthMap.get(key)!
        entry.totalRequests += m.grossQuantity
        entry.totalCost += m.grossAmount
        entry.accounts.push({
          account: proj.account,
          requests: m.grossQuantity,
          cost: m.grossAmount,
          isLoading: proj.historyLoading,
        })
      }
    }

    const sortedKeys = Array.from(monthMap.keys()).sort()
    const chronological = sortedKeys.map(key => monthMap.get(key)!)

    const chronologicalRecords: MonthRecord[] = chronological.map((entry, i) => {
      const prev = i > 0 ? chronological[i - 1] : null
      const deltaRequests =
        prev && prev.totalRequests > 0
          ? ((entry.totalRequests - prev.totalRequests) / prev.totalRequests) * 100
          : null
      const deltaCost =
        prev && prev.totalCost > 0
          ? ((entry.totalCost - prev.totalCost) / prev.totalCost) * 100
          : null

      return {
        year: entry.year,
        month: entry.month,
        label: `${MONTH_LABELS[entry.month - 1]} ${entry.year}`,
        shortLabel: MONTH_LABELS[entry.month - 1],
        totalRequests: entry.totalRequests,
        totalCost: entry.totalCost,
        accounts: entry.accounts,
        deltaRequests,
        deltaCost,
      }
    })

    const months = [...chronologicalRecords].reverse()

    const totalRequests = chronologicalRecords.reduce((s, m) => s + m.totalRequests, 0)
    const totalCost = chronologicalRecords.reduce((s, m) => s + m.totalCost, 0)
    const avgMonthlyRequests =
      chronologicalRecords.length > 0 ? Math.round(totalRequests / chronologicalRecords.length) : 0
    const WEEKS_PER_YEAR = 52.1775
    const DAYS_PER_MONTH = 30.4375
    const avgWeeklyRequests = Math.round(avgMonthlyRequests * 12 / WEEKS_PER_YEAR)
    const avgDailyRequests = Math.round(avgMonthlyRequests / DAYS_PER_MONTH)
    const peakMonth =
      chronologicalRecords.length > 0
        ? chronologicalRecords.reduce((best, m) => (m.totalRequests > best.totalRequests ? m : best))
        : null

    return {
      projections,
      months,
      totalRequests,
      totalCost,
      peakMonth,
      avgMonthlyRequests,
      avgWeeklyRequests,
      avgDailyRequests,
      isLoading,
      hasAccounts,
    }
  }, [projections, accounts])

  return data
}
