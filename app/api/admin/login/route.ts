import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { verifyPassword } from '@/lib/admin/passwords'
import { createAdminSession } from '@/lib/admin/session'

export const dynamic = 'force-dynamic'

const schema = z.object({ email: z.string().email(), password: z.string().min(1) })

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })

  const email = parsed.data.email.trim().toLowerCase()
  const admin = await prisma.adminUser.findUnique({ where: { email } })
  // Generic message — never reveal whether the email exists or the account is disabled.
  const invalid = NextResponse.json({ error: 'Email or password is incorrect.' }, { status: 401 })
  if (!admin || admin.status === 'DISABLED') return invalid
  if (!(await verifyPassword(parsed.data.password, admin.passwordHash))) return invalid

  await createAdminSession(admin.id)
  await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } })
  return NextResponse.json({ ok: true, mustResetPassword: admin.mustResetPassword })
}
