import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { KycStatus } from '@prisma/client'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'
import { kycProvider } from '@/lib/kyc/provider'

export const dynamic = 'force-dynamic'

const schema = z.object({
  // On-device liveness score from @vladmandic/human. A certified vendor would instead
  // run liveness server-side on the uploaded frame; the gate decision stays server-side either way.
  livenessScore: z.number().min(0).max(1),
})

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid liveness payload.' }, { status: 400 })

  const selfieKey = `kyc/${session.userId}/selfie-${Date.now()}`
  const liveness = await kycProvider.livenessCheck({ selfieStorageKey: selfieKey, clientScore: parsed.data.livenessScore })

  // HARD GATE: below threshold → cannot proceed to the form.
  if (!liveness.live) {
    await prisma.auditLog.create({
      data: {
        actorType: 'USER',
        actorId: session.userId,
        action: 'KYC_LIVENESS_FAIL',
        entityType: 'KycProfile',
        after: { score: liveness.score },
      },
    })
    return NextResponse.json({ error: 'Liveness check failed. Please retry in good lighting.', score: liveness.score }, { status: 422 })
  }

  // Record the pass server-side. The form step validates THIS, not a client-sent score.
  const profile = await prisma.kycProfile.upsert({
    where: { userId: session.userId },
    create: { userId: session.userId, status: KycStatus.IN_REVIEW, livenessScore: liveness.score, livenessPassedAt: new Date() },
    update: { status: KycStatus.IN_REVIEW, livenessScore: liveness.score, livenessPassedAt: new Date() },
  })

  await prisma.kycDocument.create({
    data: { kycProfileId: profile.id, docType: 'SELFIE_LIVENESS', storageKey: selfieKey, verificationStatus: 'VERIFIED' },
  })

  return NextResponse.json({ ok: true })
}
