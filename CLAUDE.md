# AbuPay — Claude project rules

Mobile-first e-wallet for migrant workers in Malaysia. Core jobs: monthly **salary credit** from employers, and **remittance** to family/friends abroad — plus reload, DuitNow transfer/QR pay, card, cash-out, requests. Operator holds a **BNM e-money license**, so money movement must be regulator-grade.

Forked from `timohealth` (Ali AI family Next.js skeleton). Reuse its chrome/primitives; replace its medical domain.

## Stack pins (do not drift without user approval)
- Next.js 16 (App Router) · React 18 · TypeScript
- Tailwind CSS 3 · Inter font (next/font/google)
- Prisma 5 · PostgreSQL 16 (Dokploy-hosted)
- `bcryptjs` (PIN hashing) · `qrcode` + `qr-scanner` (DuitNow QR) · `react-hot-toast` · `lucide-react` · `zustand`/`zod` available
- Deploy target: **Dokploy** via `Dockerfile` + `docker-compose.yml`. **Not Vercel.**
- Mobile packaging: **Capacitor** (Android APK) — backend stays hosted.

## Money rules (non-negotiable)
- **Double-entry ledger is authoritative.** `LedgerAccount` + `Transaction` (journal header) + `Posting` (debit/credit). Per transaction, per currency: `sum(DEBIT) == sum(CREDIT)`.
- Amounts are integer **sen** stored as `BigInt`. **No floats, ever.** Currency on every amount. FX stores both send & receive legs + locked rate.
- Balance is **derived** from postings. `Wallet.balanceCached` is a non-authoritative read-model, updated inside the same DB transaction as the postings.
- All postings for one Transaction commit in a single `prisma.$transaction`. Use `postBalanced()` in `lib/db.ts` — it asserts balance before commit.
- **Idempotency:** every money mutation carries a unique `idempotencyKey` on `Transaction` (dedupes retried API calls and rail webhooks).
- **No negative balance** on `USER_WALLET` accounts: app-level check + DB conditional update.
- Invariant: `sum(USER_WALLET) + in-flight == FLOAT_SETTLEMENT` (1:1 trust-account backing).

## UI/UX rules (Ali AI family consistency)
- Reuse primitives from `app/globals.css`: `.card`, `.card-flat`, `.btn`, `.btn-primary`, `.btn-outline`, `.badge-*`, `.input`, `.section-label`.
- Brand: **AbuPay** (operator: Aleey Innovation). Logo wordmark in `public/abupay-logo.png` (color) + `public/abupay-white.png` (white, for dark surfaces) — use the `<Logo>` component (`components/app/Logo.tsx`). Palette from the logo: `primary` = royal blue (`#082789`), `accent` = gold (`#C78F13`) — see `tailwind.config.ts`.
- Layout chrome: `<AppHeader>`, `<BottomTabBar>` (mobile tabs: **Home · Card · Scan(center) · Remittance · Profile**). Max content width `max-w-3xl` on mobile screens.
- Buttons `rounded-lg`; cards `rounded-2xl`, `shadow-sm`, `border-gray-200`, `p-6`. Font: **Inter**. Lucide icons.

## Architecture rules
- App Router only. Server Components by default — `'use client'` only when state/effects/browser APIs are needed.
- Prisma access goes through `lib/db.ts` singleton (never instantiate `PrismaClient` elsewhere). All money movement goes through `lib/ledger/*` (never write `Posting`/balance directly from a route).
- API routes under `app/api/**/route.ts` using `NextRequest`/`NextResponse`.
- Server-side validation with `zod`. Money-mutating pages/routes enforce session + (where required) PIN/step-up.

## Security & compliance
- PIN stored only as bcrypt hash; plaintext PIN never logged. Attempt lockout via rate limit.
- **Never store:** full card PAN, CVV, track data, card PIN (only a processor token + last4/BIN/expiry); raw transaction PIN; floats; plaintext PII beyond regulatory need (ID numbers tokenized/encrypted; KYC docs in object storage, never Postgres).
- Append-only `AuditLog` for sensitive actions (KYC decisions, tier changes, freezes, manual ledger adjustments). Maker-checker on manual adjustments/refunds.
- eKYC/face libs must be permissive OSS (MIT/Apache-2.0) — `@vladmandic/human` (recommended), face-api.js, MediaPipe/tfjs. Wrap behind `lib/kyc/provider.ts` for a certified vendor swap before go-live.

## Operating model (user-mandated)
- Plan mode default for tasks ≥ 3 steps · subagents for explore/design · verify before done · fix root causes.
- Maintain `tasks/todo.md` (queue) and `tasks/lessons.md` (append-only corrections/decisions).
- **Verify before done:** `npm run lint` + `npm run build` + run the app + ledger tests against real Postgres (never mock the DB).

## Useful commands (PATH note: prepend `C:\Program Files\nodejs;C:\Program Files\Git\cmd` in PowerShell)
```bash
npm install
npm run db:migrate            # create/apply migrations (needs DATABASE_URL)
npm run db:seed               # seed system ledger accounts + demo data
npm run dev                   # http://localhost:3003
npm test                      # ledger + domain tests (real DB)
```
