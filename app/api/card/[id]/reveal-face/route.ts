import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { kycProvider } from '@/lib/kyc/provider'
import { revealCard } from '@/lib/card/operations'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

// Reveal card details gated by a face/liveness check (alternative to the PIN gate).
// CAVEAT: this proves a live face is present, NOT that it matches the enrolled identity (the mock
// provider doesn't face-match). Acceptable for now; real face-match is a follow-up. PIN remains a
// fallback (client offers it if the camera fails).
const schema = z.object({ livenessScore: z.number().min(0).max(1) })

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid liveness payload.' }, { status: 400 })

  const liveness = await kycProvider.livenessCheck({
    selfieStorageKey: `card-reveal/${session.userId}/${Date.now()}`,
    clientScore: parsed.data.livenessScore,
  })
  if (!liveness.live) {
    return NextResponse.json({ error: 'Face check failed. Try again in good lighting.', score: liveness.score }, { status: 422 })
  }

  const { id } = await params
  try {
    const secure = await revealCard(session.userId, id)
    return NextResponse.json(
      { pan: secure.pan, cvv: secure.cvv, expiry: `${String(secure.expiryMonth).padStart(2, '0')}/${String(secure.expiryYear).slice(-2)}` },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (e) {
    return errorResponse(e)
  }
}
