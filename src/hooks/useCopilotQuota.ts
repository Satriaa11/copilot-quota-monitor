import { useQuery } from '@tanstack/react-query'
import { fetchCopilotInternalUser, fetchPremiumRequestUsage } from '@/lib/github'
import { useAccountsStore } from '@/store/accounts'
import type { Account, AccountQuota } from '@/types'

const THIRTY_MINUTES = 30 * 60 * 1000

export function useCopilotQuota(account: Account) {
  const decryptAccountToken = useAccountsStore(s => s.decryptAccountToken)

  return useQuery<AccountQuota>({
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
    refetchInterval: THIRTY_MINUTES,
    staleTime: THIRTY_MINUTES,
    retry: (failureCount, error) => {
      if (String(error).includes('401') || String(error).includes('tidak valid')) return false
      return failureCount < 2
    },
  })
}
