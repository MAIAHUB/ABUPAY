import { Prisma, PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

/**
 * Retry a serializable transaction on a transient Postgres write-conflict / deadlock
 * (surfaced by Prisma as P2034). Safe because a conflicted transaction commits nothing,
 * and money operations are guarded by an idempotency key so re-running is a no-op if it
 * had in fact succeeded. Non-transient failures (e.g. insufficient balance) are re-thrown.
 */
export async function withWriteConflictRetry<T>(fn: () => Promise<T>, maxRetries = 5): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn()
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2034' &&
        attempt < maxRetries
      ) {
        continue
      }
      throw e
    }
  }
}
