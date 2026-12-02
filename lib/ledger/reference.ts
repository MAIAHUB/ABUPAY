const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no ambiguous 0/O/1/I

/**
 * Human-facing transaction reference, e.g. "TXN-7F3K9Q2M".
 * Uniqueness is enforced by the DB unique constraint on Transaction.reference;
 * idempotency is enforced separately by Transaction.idempotencyKey.
 */
export function reference(prefix = 'TXN'): string {
  let out = ''
  for (let i = 0; i < 8; i++) out += ALPHA[Math.floor(Math.random() * ALPHA.length)]
  return `${prefix}-${out}`
}
