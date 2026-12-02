'use client'

import { createContext, useContext } from 'react'

export interface ViewerCtx {
  name: string | null
  phoneE164: string
  pinlessEnabled: boolean
  pinlessThreshold: string // sen
}

const Ctx = createContext<ViewerCtx | null>(null)

/** Current user's lightweight client context — seeded from the server layout (no client fetch). */
export const useViewer = () => useContext(Ctx)

/** PIN-less threshold in sen, or null if PIN-less is off (so callers default to requiring a PIN). */
export function usePinlessThreshold(): bigint | null {
  const v = useContext(Ctx)
  if (!v || !v.pinlessEnabled) return null
  try {
    return BigInt(v.pinlessThreshold || '0')
  } catch {
    return null
  }
}

export function ViewerProvider({ value, children }: { value: ViewerCtx; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
