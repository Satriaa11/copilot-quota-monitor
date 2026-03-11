import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPlanName(plan: string): string {
  const map: Record<string, string> = {
    pro: 'Copilot Pro',
    pro_plus: 'Copilot Pro+',
    business: 'Copilot Business',
    enterprise: 'Copilot Enterprise',
  }
  return map[plan] ?? plan
}

export function getDaysUntilReset(resetDateStr: string): number {
  const reset = new Date(resetDateStr)
  const now = new Date()
  return Math.max(0, Math.ceil((reset.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
}

export function calcUsagePercent(entitlement: number, remaining: number): number {
  if (entitlement === 0) return 0
  return Math.round(((entitlement - remaining) / entitlement) * 100)
}

export function getUsageColor(percent: number): string {
  if (percent >= 90) return '#ef4444'
  if (percent >= 70) return '#f97316'
  if (percent >= 50) return '#eab308'
  return '#22c55e'
}
