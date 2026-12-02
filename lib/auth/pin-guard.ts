import { prisma } from '../db'
import { verifyPin } from '../pin'

const MAX_PIN_ATTEMPTS = 5
const LOCK_MS = 15 * 60 * 1000

export class PinError extends Error {
  constructor(public code: 'NO_PIN' | 'LOCKED' | 'INVALID' | 'REQUIRED') {
    super(code)
    this.name = 'PinError'
  }
}

/**
 * Verify a user's transaction PIN, applying lockout. Throws PinError on failure.
 * Used to authorize outgoing money operations (transfer, cash out, QR pay).
 */
export async function assertPin(userId: string, pin: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user?.pinHash) throw new PinError('NO_PIN')
  if (user.pinLockedUntil && user.pinLockedUntil > new Date()) throw new PinError('LOCKED')

  if (!(await verifyPin(pin, user.pinHash))) {
    const attempts = user.pinFailedAttempts + 1
    await prisma.user.update({
      where: { id: userId },
      data: {
        pinFailedAttempts: attempts,
        pinLockedUntil: attempts >= MAX_PIN_ATTEMPTS ? new Date(Date.now() + LOCK_MS) : null,
      },
    })
    throw new PinError('INVALID')
  }

  if (user.pinFailedAttempts > 0 || user.pinLockedUntil) {
    await prisma.user.update({ where: { id: userId }, data: { pinFailedAttempts: 0, pinLockedUntil: null } })
  }
}
