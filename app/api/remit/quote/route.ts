import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { toSen } from '@/lib/money'
import { quoteForBeneficiary } from '@/lib/remit/operations'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

const schema = z.object({ beneficiaryId: z.string(), amount: z.string() })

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
    const q = await quoteForBeneficiary(session.userId, parsed.data.beneficiaryId, sen)
    return NextResponse.json({
      countryName: q.countryName,
      receiveCurrency: q.receiveCurrency,
      rate: q.rate,
      feeSen: q.feeSen.toString(),
      receiveAmount: q.receiveAmount.toString(),
      sendSen: sen.toString(),
    })
  } catch (e) {
    return errorResponse(e)
  }
}
