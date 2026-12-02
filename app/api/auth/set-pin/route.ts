import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { hashPin } from '@/lib/pin'

export const dynamic = 'force-dynamic'

const schema = z.object({ pin: z.string().regex(/^\d{6}$/, 'PIN must be 6 digits') })

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'PIN must be 6 digits.' }, { status: 400 })

  await prisma.user.update({
    where: { id: session.userId },
    data: { pinHash: await hashPin(parsed.data.pin), pinFailedAttempts: 0, pinLockedUntil: null },
  })
  return NextResponse.json({ ok: true })
}
