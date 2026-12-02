import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { getFavourites } from '@/lib/duitnow/favourites'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const favourites = await getFavourites(session.userId)
  return NextResponse.json({ favourites })
}

const schema = z.object({
  nickname: z.string().min(1).max(40),
  proxyType: z.enum(['MOBILE', 'PASSPORT', 'NRIC', 'ARMY', 'ACCOUNT']),
  proxyValue: z.string().min(3).max(40),
  bankCode: z.string().max(20).optional(),
})

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid favourite.' }, { status: 400 })
  const created = await prisma.duitNowFavourite.create({ data: { userId: session.userId, ...parsed.data } })
  return NextResponse.json({ id: created.id })
}

export async function DELETE(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 })
  const row = await prisma.duitNowFavourite.findUnique({ where: { id } })
  if (!row || row.userId !== session.userId) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  await prisma.duitNowFavourite.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
