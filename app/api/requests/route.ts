import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth/session'
import { getRequests } from '@/lib/wallet/requests'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  return NextResponse.json(await getRequests(session.userId))
}
