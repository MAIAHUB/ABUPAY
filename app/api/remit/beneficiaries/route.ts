import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { addBeneficiary, getBeneficiaries } from '@/lib/remit/operations'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  return NextResponse.json({ beneficiaries: await getBeneficiaries(session.userId) })
}

const schema = z.object({
  fullName: z.string().min(2).max(120),
  country: z.string().length(2),
  payoutMethod: z.enum(['BANK', 'CASH_PICKUP', 'WALLET']).optional(),
  bankName: z.string().max(80).optional(),
  accountNo: z.string().max(40).optional(),
  relationship: z.string().max(40).optional(),
})

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Please complete the beneficiary details.' }, { status: 400 })
  try {
    const b = await addBeneficiary(session.userId, { ...parsed.data, country: parsed.data.country.toUpperCase() })
    return NextResponse.json({ id: b.id })
  } catch (e) {
    return errorResponse(e)
  }
}
