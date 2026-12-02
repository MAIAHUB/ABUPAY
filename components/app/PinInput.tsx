'use client'

import { useRef } from 'react'

/**
 * 6-digit PIN field. Calls `onComplete(value)` once the 6th digit is entered (no submit button).
 * The guard resets when the value drops below 6, so clearing the field on a failed attempt lets it
 * fire again on the next complete entry.
 */
export function PinInput({
  value,
  onChange,
  onComplete,
  autoFocus,
  disabled,
  placeholder = '6-digit PIN',
}: {
  value: string
  onChange: (v: string) => void
  onComplete?: (v: string) => void
  autoFocus?: boolean
  disabled?: boolean
  placeholder?: string
}) {
  const fired = useRef(false)

  function handle(raw: string) {
    const v = raw.replace(/\D/g, '').slice(0, 6)
    onChange(v)
    if (v.length < 6) fired.current = false
    else if (!fired.current && onComplete) {
      fired.current = true
      onComplete(v)
    }
  }

  return (
    <input
      // Masked text (not type=password) so browsers don't offer to "save password".
      className="input text-center tracking-[0.4em] font-mono text-lg pin-mask"
      inputMode="numeric"
      type="text"
      maxLength={6}
      placeholder={placeholder}
      value={value}
      disabled={disabled}
      autoFocus={autoFocus}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      data-1p-ignore
      data-lpignore="true"
      onChange={(e) => handle(e.target.value)}
    />
  )
}
