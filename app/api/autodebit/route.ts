import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { toSen } from '@/lib/money'
import { createMandate, getMandates } from '@/lib/wallet/autodebit'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  return NextResponse.json({ mandates: await getMandates(session.userId) })
}

const schema = z.object({ billerName: z.string().min(2).max(80), amount: z.string(), frequency: z.enum(['WEEKLY', 'MONTHLY']) })

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Please complete the auto-debit details.' }, { status: 400 })

  let sen: bigint
  try {
    sen = toSen(parsed.data.amount)
  } catch {
    return NextResponse.json({ error: 'Enter a valid amount.' }, { status: 400 })
  }
  try {
    const m = await createMandate(session.userId, parsed.data.billerName, sen, parsed.data.frequency)
    return NextResponse.json({ id: m.id })
  } catch (e) {
    return errorResponse(e)
  }
}
