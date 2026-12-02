import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { updatePreferences, type CardPreferences } from '@/lib/card/operations'
import { toSen } from '@/lib/money'
import { errorResponse } from '@/lib/api'

export const dynamic = 'force-dynamic'

const schema = z.object({
  onlineEnabled: z.boolean().optional(),
  contactlessEnabled: z.boolean().optional(),
  overseasEnabled: z.boolean().optional(),
  ecommerceEnabled: z.boolean().optional(),
  perTxnLimit: z.string().nullable().optional(), // RM string, or null to clear
  dailyLimit: z.string().nullable().optional(),
})

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })

  const prefs: CardPreferences = {}
  const d = parsed.data
  if (d.onlineEnabled !== undefined) prefs.onlineEnabled = d.onlineEnabled
  if (d.contactlessEnabled !== undefined) prefs.contactlessEnabled = d.contactlessEnabled
  if (d.overseasEnabled !== undefined) prefs.overseasEnabled = d.overseasEnabled
  if (d.ecommerceEnabled !== undefined) prefs.ecommerceEnabled = d.ecommerceEnabled
  try {
    if (d.perTxnLimit !== undefined) prefs.perTxnLimit = d.perTxnLimit === null || d.perTxnLimit === '' ? null : toSen(d.perTxnLimit)
    if (d.dailyLimit !== undefined) prefs.dailyLimit = d.dailyLimit === null || d.dailyLimit === '' ? null : toSen(d.dailyLimit)
  } catch {
    return NextResponse.json({ error: 'Enter a valid limit amount.' }, { status: 400 })
  }

  const { id } = await params
  try {
    await updatePreferences(session.userId, id, prefs)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return errorResponse(e)
  }
}
