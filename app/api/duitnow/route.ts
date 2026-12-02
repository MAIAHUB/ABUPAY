import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { getDuitNowIds } from '@/lib/duitnow'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const ids = await getDuitNowIds(session.userId)
  return NextResponse.json({ ids })
}

const schema = z.object({
  proxyType: z.enum(['MOBILE', 'PASSPORT', 'NRIC', 'ARMY']),
  proxyValue: z.string().min(3).max(40),
})

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid DuitNow ID.' }, { status: 400 })

  const existing = await prisma.duitNowId.findUnique({ where: { proxyType_proxyValue: { proxyType: parsed.data.proxyType, proxyValue: parsed.data.proxyValue } } })
  if (existing) return NextResponse.json({ error: 'That DuitNow ID is already registered.' }, { status: 409 })

  const count = await prisma.duitNowId.count({ where: { userId: session.userId } })
  const created = await prisma.duitNowId.create({
    data: { userId: session.userId, proxyType: parsed.data.proxyType, proxyValue: parsed.data.proxyValue, isPrimary: count === 0 },
  })
  return NextResponse.json({ id: created.id })
}

export async function DELETE(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 })
  const row = await prisma.duitNowId.findUnique({ where: { id } })
  if (!row || row.userId !== session.userId) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  await prisma.duitNowId.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
