const ALGORITHM = 'AES-GCM'
const KEY_LENGTH = 256
const ITERATIONS = 100_000

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as Uint8Array<ArrayBuffer>, iterations: ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    { name: ALGORITHM, length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  )
}

export async function encryptToken(plaintext: string, password: string): Promise<{ encryptedTokenBase64: string; aesGcmIvBase64: string }> {
  const enc = new TextEncoder()
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await deriveKey(password, salt)
  const encrypted = await crypto.subtle.encrypt(
    { name: ALGORITHM, iv },
    key,
    enc.encode(plaintext)
  )
  const combined = new Uint8Array(salt.length + new Uint8Array(encrypted).length)
  combined.set(salt, 0)
  combined.set(new Uint8Array(encrypted), salt.length)
  return {
    encryptedTokenBase64: btoa(String.fromCharCode(...combined)),
    aesGcmIvBase64: btoa(String.fromCharCode(...iv)),
  }
}

export async function decryptToken(encryptedTokenBase64: string, aesGcmIvBase64: string, password: string): Promise<string> {
  const combined = Uint8Array.from(atob(encryptedTokenBase64), c => c.charCodeAt(0))
  const iv = Uint8Array.from(atob(aesGcmIvBase64), c => c.charCodeAt(0))
  const salt = combined.slice(0, 16)
  const ciphertext = combined.slice(16)
  const key = await deriveKey(password, salt)
  const decrypted = await crypto.subtle.decrypt(
    { name: ALGORITHM, iv },
    key,
    ciphertext
  )
  return new TextDecoder().decode(decrypted)
}
