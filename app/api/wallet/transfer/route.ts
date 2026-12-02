import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { authorizePayment } from '@/lib/auth/pin-policy'
import { toSen } from '@/lib/money'
import { transferP2P } from '@/lib/wallet/operations'
import { normalizePhone } from '@/lib/auth/otp'
import { prisma } from '@/lib/db'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

const schema = z.object({
  toPhone: z.string().min(6),
  amount: z.string(),
  pin: z.string().regex(/^\d{6}$/).optional(), // optional when PIN-less applies
  note: z.string().max(140).optional(),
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
    const txn = await transferP2P(session.userId, parsed.data.toPhone, sen, parsed.data.idempotencyKey ?? randomUUID(), parsed.data.note)
    const recipient = await prisma.user.findUnique({ where: { phoneE164: normalizePhone(parsed.data.toPhone) }, select: { name: true } })
    return NextResponse.json({ ref: txn.reference, to: recipient?.name ?? parsed.data.toPhone })
  } catch (e) {
    return errorResponse(e)
  }
}
