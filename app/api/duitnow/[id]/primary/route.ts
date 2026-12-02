import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'

export const dynamic = 'force-dynamic'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const { id } = await params
  const row = await prisma.duitNowId.findUnique({ where: { id } })
  if (!row || row.userId !== session.userId) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  await prisma.$transaction([
    prisma.duitNowId.updateMany({ where: { userId: session.userId }, data: { isPrimary: false } }),
    prisma.duitNowId.update({ where: { id }, data: { isPrimary: true } }),
  ])
  return NextResponse.json({ ok: true })
}
