import { NextResponse } from 'next/server'
import { PinError } from './auth/pin-guard'
import { WalletLimitError } from './wallet/limits'
import { OperationError } from './wallet/operations'
import { InsufficientFundsError } from './ledger/post'
import { CardError } from './card/operations'

/** Map known domain errors to HTTP responses; log + 500 for the unexpected. */
export function errorResponse(e: unknown): NextResponse {
  if (e instanceof PinError) {
    if (e.code === 'LOCKED') return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 423 })
    if (e.code === 'NO_PIN') return NextResponse.json({ error: 'Set a PIN first.' }, { status: 400 })
    if (e.code === 'REQUIRED') return NextResponse.json({ error: 'PIN required for this amount.', code: 'PIN_REQUIRED' }, { status: 401 })
    return NextResponse.json({ error: 'Incorrect PIN.' }, { status: 401 })
  }
  if (e instanceof InsufficientFundsError) {
    return NextResponse.json({ error: 'Insufficient balance.' }, { status: 400 })
  }
  if (e instanceof WalletLimitError || e instanceof OperationError || e instanceof CardError) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
  console.error('[api] unexpected error:', e)
  return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 })
}
