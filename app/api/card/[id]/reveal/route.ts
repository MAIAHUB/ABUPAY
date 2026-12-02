import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { assertPin } from '@/lib/auth/pin-guard'
import { revealCard } from '@/lib/card/operations'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

const schema = z.object({ pin: z.string().regex(/^\d{6}$/) })

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Enter your 6-digit PIN.' }, { status: 400 })

  const { id } = await params
  try {
    await assertPin(session.userId, parsed.data.pin)
    const secure = await revealCard(session.userId, id)
    return NextResponse.json(
      {
        pan: secure.pan,
        cvv: secure.cvv,
        expiry: `${String(secure.expiryMonth).padStart(2, '0')}/${String(secure.expiryYear).slice(-2)}`,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (e) {
    return errorResponse(e)
  }
}
