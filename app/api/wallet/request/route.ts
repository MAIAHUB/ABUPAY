import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { toSen } from '@/lib/money'
import { createRequest } from '@/lib/wallet/requests'
import { normalizePhone } from '@/lib/auth/otp'
import { prisma } from '@/lib/db'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

const schema = z.object({ payerPhone: z.string().min(6), amount: z.string(), note: z.string().max(140).optional() })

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
    const r = await createRequest(session.userId, parsed.data.payerPhone, sen, parsed.data.note)
    const payer = await prisma.user.findUnique({ where: { phoneE164: normalizePhone(parsed.data.payerPhone) }, select: { name: true } })
    return NextResponse.json({ id: r.id, to: payer?.name ?? parsed.data.payerPhone })
  } catch (e) {
    return errorResponse(e)
  }
}
