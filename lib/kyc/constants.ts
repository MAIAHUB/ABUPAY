/**
 * Single source of truth for the passive-liveness pass threshold (0..1).
 * Used by BOTH the on-device capture gate (FaceLiveness) and the server-side
 * verifier (KycProvider) so a successful capture is never rejected by a stricter
 * server bar. Tune in one place. A certified vendor may override server-side later.
 */
export const LIVENESS_THRESHOLD = 0.6
