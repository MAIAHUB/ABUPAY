# AbuPay — Lessons (append-only)

Record corrections, gotchas, and deliberate decisions so we don't repeat mistakes.

## Decisions
- **PIN hashing stays `bcryptjs`** (already wired in `lib/pin.ts`), not Argon2id. Rationale: simplicity-first / minimal new deps; bcrypt is adequate for a 6-digit transaction PIN with attempt lockout. Revisit only if compliance requires Argon2id.
- **Money is integer `sen` as `BigInt`** everywhere in the ledger. Never floats. Currency on every amount.
- **Double-entry ledger** is authoritative; `Wallet.balanceCached` is a read-model only, always recomputable from `Posting` rows.
- **Dev database** is a dedicated Dokploy-hosted `abupay` Postgres — never production data (ledger tests reset data).

## eKYC liveness gating (user-mandated design)
- Liveness is a HARD gate BEFORE the details form. `/api/kyc/liveness` validates the score server-side and records `KycProfile.livenessPassedAt`; below `LIVENESS_THRESHOLD` → 422, user cannot proceed (camera remounts to retry).
- `/api/kyc/submit` does NOT accept a client liveness score — it only validates the session passed liveness within 30 min (else 403 `LIVENESS_REQUIRED`). "The form only validates the session."
- One shared `LIVENESS_THRESHOLD` (`lib/kyc/constants.ts`, 0.6) is used by BOTH the camera capture gate and the server verifier. **Why:** originally the camera captured at ≥0.6 but the server required ≥0.8, so genuine faces scoring 0.6–0.8 were rejected after filling the form. Keep the two in sync via the shared constant.

## Error mapping (M3)
- Insufficient balance is a USER error, not a server fault. `postBalanced` throws `InsufficientFundsError extends LedgerError`; `lib/api.ts` maps it to HTTP 400. Generic `LedgerError` (unbalanced postings, missing account) stays 500 (programmer error). Originally overspend returned 500 — root cause was the API mapper not knowing the ledger's error type.
- All outgoing-money routes (transfer/cashout/qr-pay) share `errorResponse()` for PinError(401/423)/InsufficientFunds(400)/WalletLimit(400)/Operation(400)/unknown(500).

## Gotchas
- **Turbopack stale dev cache**: after several mid-session `prisma generate` regens, the dev server began returning 404 for previously-working routes (register/me/reload) while new routes worked. Fix: stop dev, `Remove-Item .next -Recurse -Force`, restart. The production `next build` was unaffected (proves code correct). Also: Turbopack compiles routes lazily — the first request to a not-yet-compiled route can 404; warm up before smoke tests.
- Local shell PATH lacks node/npm/git/gh — they live at `C:\Program Files\{nodejs,Git\cmd,GitHub CLI}`. Prepend to `$env:PATH` in each PowerShell call. `gh` also needs Git on PATH to clone.
- No Docker / no local Postgres on this machine — DB is remote (Dokploy).
- **ESLint 9 + Next 16:** `next lint` is REMOVED in Next 16. Use a flat `eslint.config.mjs` that imports `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript` directly (they ARE flat-config arrays). Do NOT wrap them in `FlatCompat.extends()` — that double-wraps and throws "Converting circular structure to JSON".
- **Prisma + nullable compound unique:** Postgres treats NULLs as distinct, so a `@@unique([type, ownerId, currency])` with nullable `ownerId` does NOT dedupe system rows and `upsert` can't match them. Fix: `ownerId` is a required polymorphic string with a `"SYSTEM"` sentinel.
- Inherited UI under `components/{layout,home,card}` is timohealth scaffolding, lint-ignored until reworked in M3/M4. Remove from `eslint.config.mjs` ignores as each is rebuilt.
