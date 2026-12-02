import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { authorizePayment } from '@/lib/auth/pin-policy'
import { getPayableRequest, payRequest } from '@/lib/wallet/requests'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

const schema = z.object({ pin: z.string().regex(/^\d{6}$/).optional() })

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const parsed = schema.safeParse(await req.json().catch(() => ({})))
  const { id } = await params

  try {
    const reqRow = await getPayableRequest(session.userId, id)
    await authorizePayment(session.userId, session.deviceId, reqRow.amount, parsed.success ? parsed.data.pin : undefined)
    const txn = await payRequest(session.userId, id)
    return NextResponse.json({ ref: txn.reference })
  } catch (e) {
    return errorResponse(e)
  }
}
