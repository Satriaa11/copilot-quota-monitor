import type { CopilotInternalUser, PremiumRequestUsage } from '@/types'

const GITHUB_API = 'https://api.github.com'
const GITHUB_PROXY = '/proxy/github'

function makeHeaders(token: string) {
  return {
    Authorization: `token ${token}`,
    Accept: 'application/json',
    'X-GitHub-Api-Version': '2022-11-28',
  }
}

export async function fetchGitHubUser(token: string): Promise<{ login: string; name: string | null; avatar_url: string }> {
  const res = await fetch(`${GITHUB_API}/user`, { headers: makeHeaders(token) })
  if (!res.ok) {
    const remaining = res.headers.get('X-RateLimit-Remaining')
    if (res.status === 401) throw new Error('Token tidak valid atau sudah expired')
    if (res.status === 403 && remaining === '0') throw new Error('Rate limit tercapai')
    throw new Error(`GitHub API error: ${res.status}`)
  }
  return res.json() as Promise<{ login: string; name: string | null; avatar_url: string }>
}

export async function fetchCopilotInternalUser(token: string): Promise<CopilotInternalUser> {
  const res = await fetch(`${GITHUB_PROXY}/copilot_internal/user`, {
    headers: {
      ...makeHeaders(token),
      'Editor-Version': 'vscode/1.96.2',
      'User-Agent': 'GitHubCopilotChat/0.26.7',
    },
  })
  if (!res.ok) {
    if (res.status === 401) throw new Error('Token tidak valid')
    if (res.status === 404) throw new Error('Akun tidak memiliki Copilot aktif')
    if (res.status === 403) throw new Error('Tidak ada akses Copilot')
    throw new Error(`Copilot API error: ${res.status}`)
  }
  return res.json() as Promise<CopilotInternalUser>
}

export async function fetchPremiumRequestUsage(token: string, username: string): Promise<PremiumRequestUsage | null> {
  const now = new Date()
  const params = new URLSearchParams({
    year: String(now.getFullYear()),
    month: String(now.getMonth() + 1),
  })
  const res = await fetch(
    `${GITHUB_PROXY}/users/${username}/settings/billing/premium_request/usage?${params}`,
    { headers: makeHeaders(token) }
  )
  if (res.status === 404 || res.status === 422) return null
  if (!res.ok) return null
  return res.json() as Promise<PremiumRequestUsage>
}

export async function fetchHistoricalPremiumUsage(
  token: string,
  username: string,
  year: number,
  month: number,
): Promise<PremiumRequestUsage | null> {
  const params = new URLSearchParams({ year: String(year), month: String(month) })
  const res = await fetch(
    `${GITHUB_PROXY}/users/${username}/settings/billing/premium_request/usage?${params}`,
    { headers: makeHeaders(token) }
  )
  if (res.status === 404 || res.status === 422) return null
  if (!res.ok) return null
  return res.json() as Promise<PremiumRequestUsage>
}
