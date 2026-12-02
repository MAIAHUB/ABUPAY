import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { assertPin } from '@/lib/auth/pin-guard'
import { toSen } from '@/lib/money'
import { sendRemittance } from '@/lib/remit/operations'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

const schema = z.object({
  beneficiaryId: z.string(),
  amount: z.string(),
  pin: z.string().regex(/^\d{6}$/),
  purpose: z.string().max(80).optional(),
  sourceOfFunds: z.string().max(80).optional(),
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
    const rem = await sendRemittance(session.userId, parsed.data.beneficiaryId, sen, {
      purpose: parsed.data.purpose,
      sourceOfFunds: parsed.data.sourceOfFunds,
    })
    return NextResponse.json({ reference: rem.reference, status: rem.status })
  } catch (e) {
    return errorResponse(e)
  }
}
