import { cookies } from 'next/headers'
import crypto from 'crypto'
import { ADMIN_COOKIE, ADMIN_TTL_SECONDS } from './constants'

// Admin session — mirrors lib/auth/session.ts (HMAC-signed cookie) but with its own cookie
// name + payload, fully separate from the customer phone+PIN session.

export interface AdminSessionPayload {
  adminId: string
  exp: number // unix seconds
}

function secret(): string {
  const s = process.env.SESSION_SECRET
  if (!s) throw new Error('SESSION_SECRET is not set')
  return s
}

function sign(data: string): string {
  return crypto.createHmac('sha256', secret()).update(data).digest('base64url')
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  if (ba.length !== bb.length) return false
  return crypto.timingSafeEqual(ba, bb)
}

export async function createAdminSession(adminId: string): Promise<void> {
  const payload: AdminSessionPayload = {
    adminId,
    exp: Math.floor(Date.now() / 1000) + ADMIN_TTL_SECONDS,
  }
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const token = `${body}.${sign(body)}`
  const jar = await cookies()
  jar.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: ADMIN_TTL_SECONDS,
    path: '/',
  })
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const jar = await cookies()
  const token = jar.get(ADMIN_COOKIE)?.value
  if (!token) return null
  const dot = token.lastIndexOf('.')
  if (dot < 0) return null
  const body = token.slice(0, dot)
  const sig = token.slice(dot + 1)
  if (!safeEqual(sign(body), sig)) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as AdminSessionPayload
    if (!payload.adminId || payload.exp * 1000 < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

export async function clearAdminSession(): Promise<void> {
  const jar = await cookies()
  jar.delete(ADMIN_COOKIE)
}
