import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth/session'
import { issueVirtualCard } from '@/lib/card/operations'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

export async function POST() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  try {
    const card = await issueVirtualCard(session.userId)
    return NextResponse.json({ id: card.id })
  } catch (e) {
    return errorResponse(e)
  }
}
