import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Account } from '@/types'

interface AppDB extends DBSchema {
  accounts: {
    key: string
    value: Account
  }
}

let dbPromise: Promise<IDBPDatabase<AppDB>> | null = null

function getDB(): Promise<IDBPDatabase<AppDB>> {
  if (!dbPromise) {
    dbPromise = openDB<AppDB>('copilot-quota-monitor', 1, {
      upgrade(db) {
        db.createObjectStore('accounts', { keyPath: 'id' })
      },
    })
  }
  return dbPromise
}

export async function getAllAccounts(): Promise<Account[]> {
  const db = await getDB()
  return db.getAll('accounts')
}

export async function saveAccount(account: Account): Promise<void> {
  const db = await getDB()
  await db.put('accounts', account)
}

export async function deleteAccount(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('accounts', id)
}
