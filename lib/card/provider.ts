import crypto from 'crypto'

/**
 * Card processor abstraction. SECURITY: the app stores only the returned token + last4/BIN/expiry.
 * Full PAN/CVV live in the processor's vault and are fetched transiently via reveal() — never
 * persisted or logged. Swap MockCardProcessor for a real PCI-DSS processor adapter before go-live.
 */
export interface IssuedCard {
  processorCardToken: string
  bin: string
  panLast4: string
  expiryMonth: number
  expiryYear: number
  network: string
}

export interface CardSecure {
  pan: string // full 16-digit PAN
  cvv: string
  expiryMonth: number
  expiryYear: number
}

export interface CardProcessor {
  issue(params: { cardholderName: string; currentYear: number }): Promise<IssuedCard>
  reveal(token: string, stored: { bin: string; panLast4: string; expiryMonth: number; expiryYear: number }): Promise<CardSecure>
}

/** Deterministic numeric string derived from a seed (mock vault). */
function digits(seed: string, n: number): string {
  const hex = crypto.createHash('sha256').update(seed).digest('hex')
  let out = ''
  for (const c of hex) {
    if (out.length >= n) break
    out += (parseInt(c, 16) % 10).toString()
  }
  return out.padEnd(n, '0').slice(0, n)
}

const TEST_BIN = '457896' // VISA-style test BIN

export class MockCardProcessor implements CardProcessor {
  async issue(params: { cardholderName: string; currentYear: number }): Promise<IssuedCard> {
    const token = `tok_${crypto.randomUUID()}`
    return {
      processorCardToken: token,
      bin: TEST_BIN,
      panLast4: digits(token + ':last4', 4),
      expiryMonth: (parseInt(digits(token + ':mm', 2), 10) % 12) + 1,
      expiryYear: params.currentYear + 4,
      network: 'VISA',
    }
  }

  async reveal(token: string, stored: { bin: string; panLast4: string; expiryMonth: number; expiryYear: number }): Promise<CardSecure> {
    // Reconstruct the same fake PAN deterministically from the token (simulates a vault lookup).
    const middle = digits(token + ':mid', 6)
    return {
      pan: `${stored.bin}${middle}${stored.panLast4}`,
      cvv: digits(token + ':cvv', 3),
      expiryMonth: stored.expiryMonth,
      expiryYear: stored.expiryYear,
    }
  }
}

export const cardProcessor: CardProcessor = new MockCardProcessor()
