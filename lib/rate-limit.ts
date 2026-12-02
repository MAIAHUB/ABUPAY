/**
 * Lightweight in-memory sliding-window rate limiter, keyed by an arbitrary string
 * (e.g. phone number, IP, or `${ip}:${action}`). Sufficient for a single-instance dev/MVP.
 *
 * NOTE: replace with a DB- or Redis-backed limiter before multi-instance production,
 * so limits hold across processes. Tracked for M2 (auth/OTP/PIN throttling).
 */
const WINDOW_MS = 15 * 60 * 1000 // 15 minutes
const MAX_FAILED = 5

type Bucket = { failures: number[] }
const buckets = new Map<string, Bucket>()

function prune(b: Bucket, now: number) {
  const cutoff = now - WINDOW_MS
  b.failures = b.failures.filter((t) => t > cutoff)
}

/** True if the key has hit the failure ceiling within the window. */
export function isRateLimited(key: string, max = MAX_FAILED): boolean {
  const now = Date.now()
  const b = buckets.get(key)
  if (!b) return false
  prune(b, now)
  return b.failures.length >= max
}

/** Record one failed attempt for the key. */
export function recordFailure(key: string): void {
  const now = Date.now()
  const b = buckets.get(key) ?? { failures: [] }
  prune(b, now)
  b.failures.push(now)
  buckets.set(key, b)
}

/** Clear the key's failures (call on a successful attempt). */
export function clearFailures(key: string): void {
  buckets.delete(key)
}
