import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { toSen } from '@/lib/money'

export const dynamic = 'force-dynamic'

const schema = z.object({
  enabled: z.boolean(),
  threshold: z.string().optional(), // RM string; required when enabling
})

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })

  let thresholdSen = 0n
  if (parsed.data.enabled) {
    try {
      thresholdSen = toSen(parsed.data.threshold ?? '0')
    } catch {
      return NextResponse.json({ error: 'Enter a valid limit amount.' }, { status: 400 })
    }
    if (thresholdSen <= 0n) return NextResponse.json({ error: 'Set a limit greater than zero.' }, { status: 400 })
  }

  await prisma.user.update({
    where: { id: session.userId },
    data: { pinlessEnabled: parsed.data.enabled, pinlessThreshold: thresholdSen },
  })
  return NextResponse.json({ ok: true })
}
