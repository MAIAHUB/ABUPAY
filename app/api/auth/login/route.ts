import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { normalizePhone } from '@/lib/auth/otp'
import { createSession } from '@/lib/auth/session'
import { verifyPin } from '@/lib/pin'

export const dynamic = 'force-dynamic'

const MAX_PIN_ATTEMPTS = 5
const LOCK_MS = 15 * 60 * 1000

const schema = z.object({
  phone: z.string(),
  pin: z.string().regex(/^\d{6}$/),
  deviceFingerprint: z.string().min(4).max(128),
  deviceLabel: z.string().max(80).optional(),
  platform: z.string().max(20).optional(),
})

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })

  const phone = normalizePhone(parsed.data.phone)
  const user = await prisma.user.findUnique({ where: { phoneE164: phone } })
  // Generic message — never reveal whether the phone exists.
  const invalid = NextResponse.json({ error: 'Phone or PIN is incorrect.' }, { status: 401 })
  if (!user || !user.pinHash) return invalid

  if (user.pinLockedUntil && user.pinLockedUntil > new Date()) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 423 })
  }

  if (!(await verifyPin(parsed.data.pin, user.pinHash))) {
    const attempts = user.pinFailedAttempts + 1
    await prisma.user.update({
      where: { id: user.id },
      data: {
        pinFailedAttempts: attempts,
        pinLockedUntil: attempts >= MAX_PIN_ATTEMPTS ? new Date(Date.now() + LOCK_MS) : null,
      },
    })
    return invalid
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { pinFailedAttempts: 0, pinLockedUntil: null },
  })

  const device = await prisma.device.upsert({
    where: { userId_fingerprint: { userId: user.id, fingerprint: parsed.data.deviceFingerprint } },
    update: { lastSeenAt: new Date(), label: parsed.data.deviceLabel, platform: parsed.data.platform },
    create: {
      userId: user.id,
      fingerprint: parsed.data.deviceFingerprint,
      label: parsed.data.deviceLabel,
      platform: parsed.data.platform,
    },
  })

  await createSession(user.id, device.id)
  return NextResponse.json({ ok: true })
}
