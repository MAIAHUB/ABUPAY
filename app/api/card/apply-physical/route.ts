import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { applyPhysicalCard } from '@/lib/card/operations'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

const schema = z.object({
  recipient: z.string().min(2).max(120),
  line: z.string().min(3).max(200),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  postcode: z.string().min(4).max(10),
  phone: z.string().min(6).max(20),
})

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Please complete the delivery address.' }, { status: 400 })
  try {
    const card = await applyPhysicalCard(session.userId, parsed.data)
    return NextResponse.json({ id: card.id })
  } catch (e) {
    return errorResponse(e)
  }
}
