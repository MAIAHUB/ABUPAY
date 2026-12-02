// Shared admin constants with NO `next/headers` import, so `middleware.ts` can import the
// cookie name safely (middleware must not pull in server-only request APIs).
export const ADMIN_COOKIE = 'abupay-admin-session'
export const ADMIN_TTL_SECONDS = 60 * 60 * 8 // 8 hours
