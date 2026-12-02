import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { authorizePayment } from '@/lib/auth/pin-policy'
import { toSen } from '@/lib/money'
import { qrPay } from '@/lib/wallet/operations'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

const schema = z.object({
  merchant: z.string().min(1).max(80),
  amount: z.string(),
  pin: z.string().regex(/^\d{6}$/).optional(),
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
    await authorizePayment(session.userId, session.deviceId, sen, parsed.data.pin)
    const txn = await qrPay(session.userId, sen, parsed.data.idempotencyKey ?? randomUUID(), parsed.data.merchant)
    return NextResponse.json({ ref: txn.reference, to: parsed.data.merchant })
  } catch (e) {
    return errorResponse(e)
  }
}
