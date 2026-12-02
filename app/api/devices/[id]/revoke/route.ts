import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'

export const dynamic = 'force-dynamic'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const { id } = await params
  if (id === session.deviceId) return NextResponse.json({ error: 'You cannot revoke the device you are using.' }, { status: 400 })

  const row = await prisma.device.findUnique({ where: { id } })
  if (!row || row.userId !== session.userId) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  await prisma.device.update({ where: { id }, data: { status: 'REVOKED', revokedAt: new Date() } })
  return NextResponse.json({ ok: true })
}
