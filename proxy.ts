import { NextRequest, NextResponse } from 'next/server'
import { ADMIN_COOKIE } from '@/lib/admin/constants'

// Next.js 16 renamed middleware.ts → proxy.ts. Coarse gate for the admin back-office: blocks
// obviously-unauthenticated requests to /admin/* and /api/admin/*. Defense-in-depth only — every
// admin page calls getAdmin() and every privileged server action calls requireRole(), which verify
// the signed session against the DB. (A forged/expired cookie passes here but fails getAdmin() →
// redirect to login / 401.) Public exceptions: the login page + its API.
const PUBLIC = new Set(['/admin/login', '/api/admin/login'])

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (PUBLIC.has(pathname)) return NextResponse.next()

  const hasSession = Boolean(req.cookies.get(ADMIN_COOKIE)?.value)
  if (hasSession) return NextResponse.next()

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const url = req.nextUrl.clone()
  url.pathname = '/admin/login'
  url.search = ''
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
