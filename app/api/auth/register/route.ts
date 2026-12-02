import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { normalizePhone, createOtp } from '@/lib/auth/otp'
import { isRateLimited, recordFailure } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

const schema = z.object({ phone: z.string().min(6).max(20) })

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid phone number.' }, { status: 400 })

  const phone = normalizePhone(parsed.data.phone)
  if (isRateLimited(`otp:${phone}`)) {
    return NextResponse.json({ error: 'Too many requests. Try again later.' }, { status: 429 })
  }
  recordFailure(`otp:${phone}`) // count sends within the window

  const code = await createOtp(phone, 'REGISTER')
  // Expose the OTP in the response when no SMS provider is wired: always in dev, and in
  // production only when ALLOW_DEV_OTP=true (UAT escape hatch — REMOVE before public launch).
  const exposeCode = process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEV_OTP === 'true'
  if (exposeCode) console.log(`[DEV OTP] ${phone} → ${code}`)

  // In production, hand `code` to the SMS provider here (never return it).
  return NextResponse.json({ phone, ...(exposeCode ? { devCode: code } : {}) })
}
