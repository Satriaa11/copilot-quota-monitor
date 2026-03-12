import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { useAccountsStore } from '@/store/accounts'
import { fetchHistoricalPremiumUsage } from '@/lib/github'
import type { Account } from '@/types'

const ONE_HOUR = 60 * 60 * 1000
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export interface DailyMeteredPoint {
  day: number
  label: string
  grossQuantity: number
  grossAmount: number
  pricePerUnit: number
}

export interface MeteredUsageData {
  dailyPoints: DailyMeteredPoint[]
  year: number
  month: number
  monthLabel: string
  isLoading: boolean
  totalGrossQuantity: number
  totalGrossAmount: number
  avgPricePerUnit: number
}

export function useMeteredUsage(accounts: Account[]): MeteredUsageData {
  const decryptAccountToken = useAccountsStore(s => s.decryptAccountToken)
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const results = useQueries({
    queries: accounts.map(account => ({
      queryKey: ['historical-usage', account.id, year, month] as const,
      queryFn: async () => {
        const token = await decryptAccountToken(account)
        return fetchHistoricalPremiumUsage(token, account.username, year, month)
      },
      staleTime: ONE_HOUR,
      retry: false,
    })),
  })

  const data = useMemo<MeteredUsageData>(() => {
    const isLoading = results.some(r => r.isLoading)
    const monthLabel = MONTH_LABELS[month - 1]

    const dayMap = new Map<number, { grossQuantity: number; grossAmount: number }>()
    for (const result of results) {
      const items = result.data?.usageItems ?? []
      for (const item of items) {
        if (item.sku !== 'Copilot Premium Request') continue
        if (item.day == null) continue
        const existing = dayMap.get(item.day) ?? { grossQuantity: 0, grossAmount: 0 }
        dayMap.set(item.day, {
          grossQuantity: existing.grossQuantity + item.grossQuantity,
          grossAmount: existing.grossAmount + item.grossAmount,
        })
      }
    }

    const dailyPoints: DailyMeteredPoint[] = Array.from(dayMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([day, val]) => ({
        day,
        label: `${monthLabel} ${day}`,
        grossQuantity: val.grossQuantity,
        grossAmount: val.grossAmount,
        pricePerUnit: val.grossQuantity > 0 ? val.grossAmount / val.grossQuantity : 0,
      }))

    const totalGrossQuantity = dailyPoints.reduce((s, p) => s + p.grossQuantity, 0)
    const totalGrossAmount = dailyPoints.reduce((s, p) => s + p.grossAmount, 0)
    const avgPricePerUnit = totalGrossQuantity > 0 ? totalGrossAmount / totalGrossQuantity : 0

    return { dailyPoints, year, month, monthLabel, isLoading, totalGrossQuantity, totalGrossAmount, avgPricePerUnit }
  }, [results, year, month])

  return data
}
