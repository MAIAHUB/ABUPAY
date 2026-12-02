import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { assertPin } from '@/lib/auth/pin-guard'
import { hashPin } from '@/lib/pin'
import { errorResponse } from '@/lib/api'
import { notify } from '@/lib/notify'

export const dynamic = 'force-dynamic'

const schema = z.object({
  oldPin: z.string().regex(/^\d{6}$/),
  newPin: z.string().regex(/^\d{6}$/),
})

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'PINs must be 6 digits.' }, { status: 400 })
  if (parsed.data.oldPin === parsed.data.newPin) {
    return NextResponse.json({ error: 'New PIN must be different.' }, { status: 400 })
  }

  try {
    await assertPin(session.userId, parsed.data.oldPin)
    await prisma.user.update({ where: { id: session.userId }, data: { pinHash: await hashPin(parsed.data.newPin) } })
    await notify({ userId: session.userId, type: 'SECURITY', title: 'PIN changed', body: 'Your wallet PIN was updated.' })
    return NextResponse.json({ ok: true })
  } catch (e) {
    return errorResponse(e)
  }
}
