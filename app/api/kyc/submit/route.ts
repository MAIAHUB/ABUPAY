import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { IdType, KycStatus } from '@prisma/client'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { kycProvider } from '@/lib/kyc/provider'

export const dynamic = 'force-dynamic'

// Liveness must have been passed (via /api/kyc/liveness) within this window for this session.
const LIVENESS_VALID_MS = 30 * 60 * 1000

const schema = z.object({
  fullName: z.string().min(2).max(120),
  nationality: z.string().min(2).max(3), // ISO-3166 alpha-3
  dateOfBirth: z.string(), // ISO date
  idType: z.nativeEnum(IdType),
  idNumber: z.string().min(3).max(40),
  workPermitType: z.string().max(40).optional(),
  // NOTE: no liveness score here — liveness is gated and recorded server-side beforehand.
})

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  // Validate the SESSION has passed liveness — do not trust any client-sent score here.
  const existing = await prisma.kycProfile.findUnique({ where: { userId: session.userId } })
  const passedRecently =
    existing?.livenessPassedAt && Date.now() - existing.livenessPassedAt.getTime() <= LIVENESS_VALID_MS
  if (!passedRecently) {
    return NextResponse.json({ error: 'Complete the face check first.', code: 'LIVENESS_REQUIRED' }, { status: 403 })
  }

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Please complete all fields.' }, { status: 400 })
  const d = parsed.data

  const dob = new Date(d.dateOfBirth)
  if (Number.isNaN(dob.getTime())) return NextResponse.json({ error: 'Invalid date of birth.' }, { status: 400 })

  const idKey = `kyc/${session.userId}/id-${Date.now()}`
  const match = await kycProvider.faceMatch({ idStorageKey: idKey, selfieStorageKey: `kyc/${session.userId}/selfie` })
  const docOk = await kycProvider.verifyDocument({ docType: 'PASSPORT_BIO', storageKey: idKey })

  const approved = match.match && docOk.ok // liveness already validated above
  const status = approved ? KycStatus.APPROVED : KycStatus.REJECTED

  const profile = await prisma.kycProfile.update({
    where: { userId: session.userId },
    data: {
      status,
      fullName: d.fullName,
      nationality: d.nationality,
      dateOfBirth: dob,
      idType: d.idType,
      idNumberHash: await bcrypt.hash(d.idNumber, 10),
      workPermitType: d.workPermitType,
      faceMatchScore: match.score,
      reviewedAt: new Date(),
      rejectionReason: approved ? null : 'Document or face match failed',
    },
  })

  await prisma.kycDocument.create({
    data: { kycProfileId: profile.id, docType: 'PASSPORT_BIO', storageKey: idKey, verificationStatus: docOk.ok ? 'VERIFIED' : 'FAILED' },
  })

  // Adopt the verified full name as the user's display name (greeting, recipient/sender labels)
  // when they haven't set one. updateMany guards on name=null so we never clobber a chosen name.
  await prisma.user.updateMany({ where: { id: session.userId, name: null }, data: { name: d.fullName } })

  await prisma.auditLog.create({
    data: {
      actorType: 'USER',
      actorId: session.userId,
      action: 'KYC_SUBMIT',
      entityType: 'KycProfile',
      entityId: profile.id,
      after: { status, faceMatchScore: match.score },
    },
  })

  return NextResponse.json({ status })
}
