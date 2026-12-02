import { cookies } from 'next/headers'

const COOKIE = 'timo-patient-session'
const TTL_SECONDS = 60 * 30 // 30 minutes

export async function setPatientSession(accessCode: string) {
  const jar = await cookies()
  jar.set(COOKIE, accessCode, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: TTL_SECONDS,
    path: '/',
  })
}

export async function getPatientSession(): Promise<string | null> {
  const jar = await cookies()
  return jar.get(COOKIE)?.value ?? null
}

export async function clearPatientSession() {
  const jar = await cookies()
  jar.delete(COOKIE)
}
