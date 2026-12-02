import { NextResponse } from 'next/server'
import { getViewer } from '@/lib/auth/viewer'

export const dynamic = 'force-dynamic'

export async function GET() {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  // BigInt is not JSON-serializable — expose balance as a sen string.
  return NextResponse.json({
    ...viewer,
    balance: viewer.balance.toString(),
  })
}
