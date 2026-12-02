import bcrypt from 'bcryptjs'
import { prisma } from '../db'

const OTP_TTL_MS = 5 * 60 * 1000 // 5 minutes
const MAX_OTP_ATTEMPTS = 5

/** Normalize a Malaysian-style phone input to E.164 (+60…). Accepts 01x…, 60…, +60…. */
export function normalizePhone(input: string): string {
  let d = input.replace(/[\s-]/g, '')
  if (d.startsWith('+')) return d
  d = d.replace(/\D/g, '')
  if (d.startsWith('0')) return '+60' + d.slice(1)
  if (d.startsWith('60')) return '+' + d
  return '+' + d
}

function generateCode(): string {
  // 6-digit numeric OTP.
  return String(100000 + Math.floor(Math.random() * 900000))
}

/**
 * Create an OTP challenge for a phone. Returns the plaintext code ONLY so the caller can
 * deliver it via SMS. In dev (no SMS provider) the route surfaces it for testing.
 */
export async function createOtp(phoneE164: string, purpose = 'REGISTER'): Promise<string> {
  const code = generateCode()
  await prisma.otpChallenge.create({
    data: {
      phoneE164,
      codeHash: await bcrypt.hash(code, 10),
      purpose,
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    },
  })
  return code
}

/** Verify the latest unconsumed OTP for a phone. Returns true on success and consumes it. */
export async function verifyOtp(phoneE164: string, code: string, purpose = 'REGISTER'): Promise<boolean> {
  const challenge = await prisma.otpChallenge.findFirst({
    where: { phoneE164, purpose, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  })
  if (!challenge) return false
  if (challenge.attempts >= MAX_OTP_ATTEMPTS) return false

  const ok = await bcrypt.compare(code, challenge.codeHash)
  if (!ok) {
    await prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    })
    return false
  }
  await prisma.otpChallenge.update({
    where: { id: challenge.id },
    data: { consumedAt: new Date() },
  })
  return true
}
