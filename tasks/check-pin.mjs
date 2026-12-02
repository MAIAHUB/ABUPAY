// Diagnose why a phone+PIN login fails. Reads the user row and tests the PIN
// against the stored bcrypt hash — no writes.
//
// Usage (from repo root, with DATABASE_URL set to the LIVE db):
//   DATABASE_URL="postgresql://..." node tasks/check-pin.mjs 0194440004 444444
//
// Or inside the Dokploy app container (DATABASE_URL already set there):
//   node tasks/check-pin.mjs 0194440004 444444
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const [, , rawPhone = '0194440004', testPin = '444444'] = process.argv

function normalizePhone(input) {
  let d = input.replace(/[\s-]/g, '')
  if (d.startsWith('+')) return d
  d = d.replace(/\D/g, '')
  if (d.startsWith('0')) return '+60' + d.slice(1)
  if (d.startsWith('60')) return '+' + d
  return '+' + d
}

const prisma = new PrismaClient()
const phone = normalizePhone(rawPhone)

const user = await prisma.user.findUnique({
  where: { phoneE164: phone },
  select: { id: true, phoneE164: true, name: true, pinHash: true, pinFailedAttempts: true, pinLockedUntil: true, createdAt: true },
})

console.log(`\nPhone "${rawPhone}" normalized -> ${phone}`)
if (!user) {
  console.log('❌ No user with that phone. (Different number, or never registered.)')
  await prisma.$disconnect(); process.exit(0)
}

const locked = user.pinLockedUntil && user.pinLockedUntil > new Date()
const pinOk = user.pinHash ? await bcrypt.compare(testPin, user.pinHash) : false

console.log({
  id: user.id,
  name: user.name,
  hasPinHash: !!user.pinHash,
  failedAttempts: user.pinFailedAttempts,
  lockedUntil: user.pinLockedUntil,
  lockedNow: locked,
  createdAt: user.createdAt,
})
console.log(`\nPIN "${testPin}" matches stored hash? ${pinOk ? '✅ YES' : '❌ NO'}`)
if (!user.pinHash) console.log('→ Cause: PIN was never set (onboarding didn\'t finish set-pin).')
else if (locked) console.log('→ Cause: account is locked from failed attempts (login returns 423, not "wrong PIN").')
else if (!pinOk) console.log('→ Cause: the stored PIN is NOT 444444 — a different PIN was set at onboarding.')
else console.log('→ PIN is correct; login should succeed.')

await prisma.$disconnect()
