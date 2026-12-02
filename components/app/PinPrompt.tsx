'use client'

import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Modal } from './Modal'
import { PinInput } from './PinInput'
import { Processing } from './Processing'

interface RequestOpts<T> {
  title?: string
  subtitle?: string
  submit: (pin: string) => Promise<T> // throw on failure (e.g. wrong PIN) to keep the popup open
}

interface PinPromptCtx {
  requestPin: <T>(opts: RequestOpts<T>) => Promise<T | null>
  isPinOpen: boolean // callers hide their own modal while the PIN popup is showing
}

const Ctx = createContext<PinPromptCtx | null>(null)

/** A single, bank-style PIN popup used by every payment flow. Call `requestPin({ submit })`. */
export function usePinPrompt(): PinPromptCtx {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('usePinPrompt must be used within PinPromptProvider')
  return ctx
}

export function PinPromptProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('Enter your PIN')
  const [subtitle, setSubtitle] = useState<string | undefined>(undefined)
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The in-flight request: how to validate the PIN, and how to resolve the caller's promise.
  const pending = useRef<{ submit: (pin: string) => Promise<unknown>; resolve: (v: unknown) => void } | null>(null)

  const requestPin = useCallback(<T,>(opts: RequestOpts<T>): Promise<T | null> => {
    return new Promise<T | null>((resolve) => {
      pending.current = { submit: opts.submit as (pin: string) => Promise<unknown>, resolve: resolve as (v: unknown) => void }
      setTitle(opts.title ?? 'Enter your PIN')
      setSubtitle(opts.subtitle)
      setPin('')
      setError(null)
      setBusy(false)
      setOpen(true)
    })
  }, [])

  function finish(value: unknown) {
    const p = pending.current
    pending.current = null
    setOpen(false)
    setPin('')
    setBusy(false)
    setError(null)
    p?.resolve(value)
  }

  // Hold the "processing" animation for at least this long so it reads as a real moment,
  // even when the API responds instantly.
  const MIN_PROCESSING_MS = 1500

  async function onComplete(value: string) {
    if (!pending.current) return
    setBusy(true)
    setError(null)
    const startedAt = Date.now()
    try {
      const result = await pending.current.submit(value)
      const elapsed = Date.now() - startedAt
      if (elapsed < MIN_PROCESSING_MS) await new Promise((r) => setTimeout(r, MIN_PROCESSING_MS - elapsed))
      finish(result)
    } catch (e) {
      setError((e as Error).message || 'Incorrect PIN. Try again.')
      setPin('') // clear so it can auto-submit again
      setBusy(false)
    }
  }

  return (
    <Ctx.Provider value={{ requestPin, isPinOpen: open }}>
      {children}
      <Modal title={busy ? 'Processing' : title} open={open} onClose={busy ? () => {} : () => finish(null)}>
        {busy ? (
          <Processing label="Processing your payment…" />
        ) : (
          // Wrap in a form so the browser doesn't warn about a password field outside a form.
          <form onSubmit={(e) => e.preventDefault()} className="space-y-3 text-center">
            <span className="grid place-items-center w-11 h-11 rounded-full bg-primary-50 text-primary-600 mx-auto">
              <ShieldCheck className="w-5 h-5" />
            </span>
            {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
            <PinInput value={pin} onChange={setPin} onComplete={onComplete} autoFocus disabled={busy} />
            {error && <p className="text-sm text-red-600">{error}</p>}
          </form>
        )}
      </Modal>
    </Ctx.Provider>
  )
}
