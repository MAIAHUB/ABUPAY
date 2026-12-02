import type { StatusTone } from '@/components/admin/StatusBadge'

// Single source of truth so the same status reads the same colour on every admin surface.
const SUCCESS = new Set(['APPROVED', 'SETTLED', 'PAID_OUT', 'COMPLETED', 'CREDITED', 'ACTIVE', 'STANDARD'])
const WARNING = new Set([
  'PENDING', 'IN_REVIEW', 'COMPLIANCE_REVIEW', 'HELD', 'PROCESSING', 'PARTNER_PROCESSING',
  'SUBMITTED_TO_PARTNER', 'FUNDS_RESERVED', 'PARTIALLY_FAILED', 'QUOTED', 'DRAFT', 'FUNDED',
  'LOCKED', 'FROZEN', 'UNMATCHED', 'AUTHORIZED',
])
const DANGER = new Set(['REJECTED', 'FAILED', 'EXPIRED', 'SUSPENDED', 'CLOSED', 'DISABLED'])
const NEUTRAL = new Set(['REVERSED', 'REFUNDED', 'UNVERIFIED', 'EXPIRED'])
const INFO = new Set(['BASIC'])

/** Map any domain status string to a badge tone. Unknown → neutral. */
export function tone(status: string | null | undefined): StatusTone {
  if (!status) return 'neutral'
  const s = status.toUpperCase()
  if (SUCCESS.has(s)) return 'success'
  if (DANGER.has(s)) return 'danger'
  if (WARNING.has(s)) return 'warning'
  if (INFO.has(s)) return 'info'
  if (NEUTRAL.has(s)) return 'neutral'
  return 'neutral'
}
