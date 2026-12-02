import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { MY_BANKS } from '@/lib/banks/malaysia'
import { listBankAccounts, addBankAccount, deleteBankAccount } from '@/lib/bank-accounts'

export const dynamic = 'force-dynamic'

const addSchema = z.object({
  bankCode: z.string().refine((c) => MY_BANKS.some((b) => b.code === c), 'Unknown bank'),
  accountNo: z.string().min(5).max(20).regex(/^[0-9\s]+$/, 'Digits only'),
  accountName: z.string().min(2).max(120),
})

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  return NextResponse.json({ accounts: await listBankAccounts(session.userId) })
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const parsed = addSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid bank account.' }, { status: 400 })
  return NextResponse.json({ account: await addBankAccount(session.userId, parsed.data) })
}

export async function DELETE(req: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 })
  await deleteBankAccount(session.userId, id)
  return NextResponse.json({ ok: true })
}
