'use client'

const KEY = 'abupay-device-id'

/** Stable per-browser device id, persisted in localStorage. Used for device binding. */
export function getDeviceFingerprint(): string {
  if (typeof window === 'undefined') return 'ssr'
  let id = localStorage.getItem(KEY)
  if (!id) {
    id = (crypto.randomUUID?.() ?? `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    localStorage.setItem(KEY, id)
  }
  return id
}

/** Short human-readable device label from the user agent. */
export function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'web'
  return navigator.userAgent.slice(0, 60)
}
