import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { MandateStatus } from '@prisma/client'
import { getSession } from '@/lib/auth/session'
import { setMandateStatus } from '@/lib/wallet/autodebit'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

const schema = z.object({ status: z.nativeEnum(MandateStatus) })

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
  const { id } = await params
  try {
    await setMandateStatus(session.userId, id, parsed.data.status)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return errorResponse(e)
  }
}
