import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { toSen } from '@/lib/money'
import { creditSalaryBatch } from '@/lib/salary/operations'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

/**
 * DEMO ONLY: simulate an employer paying salary into the CURRENT user's wallet, so the
 * salary-credit experience (money-in + "kaching") can be exercised without the admin batch UI.
 * Real employer batch upload lands with the admin dashboard (M7).
 */
const schema = z.object({ amount: z.string(), employer: z.string().max(80).optional() })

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

  const user = await prisma.user.findUnique({ where: { id: session.userId } })
  if (!user) return NextResponse.json({ error: 'User not found.' }, { status: 404 })

  try {
    const result = await creditSalaryBatch(parsed.data.employer || 'Demo Employer Sdn Bhd', [{ phone: user.phoneE164, amountSen: sen }])
    return NextResponse.json(result)
  } catch (e) {
    return errorResponse(e)
  }
}
