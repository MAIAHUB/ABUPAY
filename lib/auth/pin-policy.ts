import { prisma } from '../db'
import { assertPin, PinError } from './pin-guard'

/**
 * Authorize an outgoing payment. If PIN-less is enabled and the amount is within the user's
 * threshold on a TRUSTED device, no PIN is required. Otherwise the PIN is verified (with lockout).
 */
export async function authorizePayment(userId: string, deviceId: string, amountSen: bigint, pin?: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new PinError('NO_PIN')

  if (user.pinlessEnabled && amountSen > 0n && amountSen <= user.pinlessThreshold) {
    const device = await prisma.device.findUnique({ where: { id: deviceId } })
    if (device && device.userId === userId && device.status === 'TRUSTED') return // PIN-less allowed
  }

  if (!pin) throw new PinError('REQUIRED')
  await assertPin(userId, pin)
}
