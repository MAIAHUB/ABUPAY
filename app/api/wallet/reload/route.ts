import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { assertPin } from '@/lib/auth/pin-guard'
import { toSen } from '@/lib/money'
import { reload } from '@/lib/wallet/operations'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

const schema = z.object({
  amount: z.string(),
  rail: z.enum(['FPX', 'DUITNOW', 'CARD']).default('DUITNOW'),
  pin: z.string().regex(/^\d{6}$/),
  idempotencyKey: z.string().optional(),
})

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })

  let sen: bigint
  try {
    sen = toSen(parsed.data.amount)
  } catch {
    return NextResponse.json({ error: 'Enter a valid amount.' }, { status: 400 })
  }

  try {
    await assertPin(session.userId, parsed.data.pin)
    const txn = await reload(session.userId, sen, parsed.data.idempotencyKey ?? randomUUID(), parsed.data.rail)
    return NextResponse.json({ ref: txn.reference, to: 'Your MegaPay wallet' })
  } catch (e) {
    return errorResponse(e)
  }
}
