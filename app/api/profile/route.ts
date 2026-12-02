import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'

export const dynamic = 'force-dynamic'

const schema = z.object({
  name: z.string().min(1).max(80).optional(),
  email: z.string().email().max(120).optional().or(z.literal('')),
  preferredLanguage: z.enum(['en', 'ms', 'bn', 'id', 'ne', 'my']).optional(),
})

export async function PUT(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })

  const d = parsed.data
  try {
    await prisma.user.update({
      where: { id: session.userId },
      data: {
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.email !== undefined ? { email: d.email === '' ? null : d.email } : {}),
        ...(d.preferredLanguage !== undefined ? { preferredLanguage: d.preferredLanguage } : {}),
      },
    })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'That email is already in use.' }, { status: 409 })
  }
}
