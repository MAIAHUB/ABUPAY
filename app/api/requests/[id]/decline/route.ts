import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth/session'
import { declineRequest } from '@/lib/wallet/requests'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const { id } = await params
  try {
    await declineRequest(session.userId, id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return errorResponse(e)
  }
}
