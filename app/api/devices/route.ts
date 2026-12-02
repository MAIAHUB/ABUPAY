import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth/session'
import { getDevices } from '@/lib/devices'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const devices = await getDevices(session.userId, session.deviceId)
  return NextResponse.json({ devices })
}
