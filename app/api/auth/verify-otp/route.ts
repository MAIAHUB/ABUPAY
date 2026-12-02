import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { normalizePhone, verifyOtp } from '@/lib/auth/otp'
import { createSession } from '@/lib/auth/session'
import { ensureUserWallet } from '@/lib/ledger/accounts'

export const dynamic = 'force-dynamic'

const schema = z.object({
  phone: z.string(),
  code: z.string().regex(/^\d{6}$/),
  deviceFingerprint: z.string().min(4).max(128),
  deviceLabel: z.string().max(80).optional(),
  platform: z.string().max(20).optional(),
})

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })

  const phone = normalizePhone(parsed.data.phone)
  const ok = await verifyOtp(phone, parsed.data.code, 'REGISTER')
  if (!ok) return NextResponse.json({ error: 'Code is incorrect or expired.' }, { status: 401 })

  const user = await prisma.user.upsert({
    where: { phoneE164: phone },
    update: {},
    create: { phoneE164: phone },
  })
  await ensureUserWallet(user.id)
  await prisma.kycProfile.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id },
  })

  const device = await prisma.device.upsert({
    where: { userId_fingerprint: { userId: user.id, fingerprint: parsed.data.deviceFingerprint } },
    update: { lastSeenAt: new Date(), status: 'TRUSTED', label: parsed.data.deviceLabel, platform: parsed.data.platform },
    create: {
      userId: user.id,
      fingerprint: parsed.data.deviceFingerprint,
      label: parsed.data.deviceLabel,
      platform: parsed.data.platform,
    },
  })

  await createSession(user.id, device.id)
  return NextResponse.json({ userId: user.id, hasPin: !!user.pinHash })
}
