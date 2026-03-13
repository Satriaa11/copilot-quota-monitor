export interface Account {
  id: string
  name: string
  username: string
  encryptedTokenBase64: string
  aesGcmIvBase64: string
  addedAt: number
}

export interface QuotaSnapshot {
  entitlement: number
  remaining: number
  unlimited: boolean
}

export interface CopilotInternalUser {
  quota_snapshots: {
    premium_interactions: QuotaSnapshot
    completions?: QuotaSnapshot
    chat?: QuotaSnapshot
  }
  quota_reset_date: string
  quota_reset_date_utc?: string
  copilot_plan: 'pro' | 'pro_plus' | 'business' | 'enterprise' | string
}

export interface UsageItem {
  day?: number
  product: string
  sku: string
  model: string
  unitType: string
  pricePerUnit: number
  grossQuantity: number
  grossAmount: number
  discountQuantity: number
  discountAmount: number
  netQuantity: number
  netAmount: number
}

export interface PremiumRequestUsage {
  timePeriod: { year: number; month: number }
  user: string
  usageItems: UsageItem[]
}

export interface AccountQuota {
  account: Account
  internalData: CopilotInternalUser | null
  billingData: PremiumRequestUsage | null
  error: string | null
  lastUpdated: number
}

export interface AddAccountForm {
  name: string
  token: string
}
