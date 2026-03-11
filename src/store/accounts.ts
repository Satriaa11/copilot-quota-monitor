import { create } from 'zustand'
import type { Account } from '@/types'
import { getAllAccounts, saveAccount, deleteAccount } from '@/lib/db'
import { encryptToken, decryptToken } from '@/lib/crypto'
import { fetchGitHubUser } from '@/lib/github'
import { nanoid } from 'nanoid'

const MASTER_PASSWORD_KEY = 'cqm_master_password_session'

interface AccountsState {
  accounts: Account[]
  masterPassword: string | null
  isLoaded: boolean

  loadAccounts: () => Promise<void>
  setMasterPassword: (password: string) => void
  getMasterPassword: () => string | null
  addAccount: (name: string, token: string) => Promise<{ username: string }>
  removeAccount: (id: string) => Promise<void>
  decryptAccountToken: (account: Account) => Promise<string>
}

export const useAccountsStore = create<AccountsState>((set, get) => ({
  accounts: [],
  masterPassword: sessionStorage.getItem(MASTER_PASSWORD_KEY),
  isLoaded: false,

  loadAccounts: async () => {
    const accounts = await getAllAccounts()
    accounts.sort((a, b) => a.addedAt - b.addedAt)
    set({ accounts, isLoaded: true })
  },

  setMasterPassword: (password: string) => {
    sessionStorage.setItem(MASTER_PASSWORD_KEY, password)
    set({ masterPassword: password })
  },

  getMasterPassword: () => get().masterPassword,

  addAccount: async (name: string, token: string) => {
    const password = get().masterPassword
    if (!password) throw new Error('Master password belum diset')

    const userInfo = await fetchGitHubUser(token)
    const { encryptedTokenBase64, aesGcmIvBase64 } = await encryptToken(token, password)

    const account: Account = {
      id: nanoid(),
      name,
      username: userInfo.login,
      encryptedTokenBase64,
      aesGcmIvBase64,
      addedAt: Date.now(),
    }

    await saveAccount(account)
    set(state => ({ accounts: [...state.accounts, account] }))
    return { username: userInfo.login }
  },

  removeAccount: async (id: string) => {
    await deleteAccount(id)
    set(state => ({ accounts: state.accounts.filter(a => a.id !== id) }))
  },

  decryptAccountToken: async (account: Account) => {
    const password = get().masterPassword
    if (!password) throw new Error('Master password belum diset')
    return decryptToken(account.encryptedTokenBase64, account.aesGcmIvBase64, password)
  },
}))
