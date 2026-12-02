/**
 * eKYC provider abstraction. The app-side capture/liveness (built with permissive OSS:
 * @vladmandic/human / MediaPipe) feeds these calls. For production, swap `kycProvider` for a
 * BNM-certified vendor adapter — the rest of the app depends only on this interface.
 */
import { LIVENESS_THRESHOLD } from './constants'

export interface DocVerifyInput {
  docType: string // PASSPORT_BIO | ID_FRONT | WORK_PERMIT …
  storageKey: string // object-storage key (bytes never touch Postgres)
}

export interface LivenessInput {
  selfieStorageKey: string
  /** Optional client-side liveness score (0..1) from @vladmandic/human, for cross-check. */
  clientScore?: number
}

export interface FaceMatchInput {
  idStorageKey: string
  selfieStorageKey: string
}

export interface KycProvider {
  verifyDocument(input: DocVerifyInput): Promise<{ ok: boolean; reason?: string }>
  livenessCheck(input: LivenessInput): Promise<{ live: boolean; score: number }>
  faceMatch(input: FaceMatchInput): Promise<{ match: boolean; score: number }>
}

/**
 * Development mock — approves with high scores so onboarding can be exercised end-to-end.
 * NEVER use in production. Tracked in tasks/todo.md for vendor integration before go-live.
 */
export class MockKycProvider implements KycProvider {
  async verifyDocument(): Promise<{ ok: boolean; reason?: string }> {
    return { ok: true }
  }
  async livenessCheck(input: LivenessInput): Promise<{ live: boolean; score: number }> {
    const score = input.clientScore ?? 0.97
    return { live: score >= LIVENESS_THRESHOLD, score }
  }
  async faceMatch(): Promise<{ match: boolean; score: number }> {
    return { match: true, score: 0.95 }
  }
}

export const kycProvider: KycProvider = new MockKycProvider()
