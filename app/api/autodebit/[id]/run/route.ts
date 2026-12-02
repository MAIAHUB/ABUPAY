import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth/session'
import { runMandate } from '@/lib/wallet/autodebit'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

/** Demo: execute one charge now. A scheduler would call this when nextRunAt is due. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const { id } = await params
  try {
    const txn = await runMandate(session.userId, id)
    return NextResponse.json({ ref: txn.reference })
  } catch (e) {
    return errorResponse(e)
  }
}
