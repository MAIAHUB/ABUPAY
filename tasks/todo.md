# AbuPay — Work Queue

Operating model: simplicity first · root-cause (no laziness) · minimal blast radius · verify before done.

## Now
- [x] Setup: clone timohealth → abupay, npm install, `.env`/`.env.example`
- [x] Setup: strip medical/clinic domain; rebrand to AbuPay; operating-model files
- [x] M1 code: ledger schema (`prisma/schema.prisma`), money primitives (`lib/ledger/*`), money helpers (`lib/money.ts`), seed, ledger test suite (`tests/`)
- [x] M1 verify (no-DB): `prisma validate` ✓ · `prisma generate` ✓ · `tsc --noEmit` ✓ · `npm run lint` ✓ · `npm run build` ✓
- [x] Dokploy Postgres wired (`sslmode=disable` required) → `db:migrate` (init) + `db:seed` ✓
- [x] **M1 DONE:** 7 ledger tests GREEN vs real Postgres (reload, balance integrity, unbalanced-reject, idempotency, no-negative, reversal, concurrent-overdraw). Added `withWriteConflictRetry` (P2034) for safe concurrent money ops.

## In progress
- [x] M2 backend: brand palette (deep teal/navy), auth schema (Device/KycProfile/KycDocument/TierLimit/OtpChallenge), `lib/auth/{session,otp,viewer}.ts`, `lib/kyc/provider.ts` (Mock + interface), 6 auth routes, tier-limit seed
- [x] M2 backend VERIFIED: migrate ✓ tsc ✓ lint ✓ build ✓ + runtime smoke (register→verify-otp→set-pin→me, login ok, wrong-PIN→401)
- [x] M2 UI: onboarding wizard (`/onboarding`), login (`/login`), authed home (`/app`, session-guarded → 307), eKYC page (`/app/kyc`) with `@vladmandic/human` face-liveness (lazy, ssr:false), Basic→Standard upgrade
- [x] M2 VERIFIED: pages render (onboarding/login 200, /app 307→login, /app/kyc 200); runtime flow register→otp→pin→kyc(APPROVED)→upgrade→STANDARD ✓
- [ ] M2 deferred (optional): face-LOGIN (auth via face), real object storage for KYC docs, DB/Redis-backed rate limit, SMS provider for OTP

## M3 — DONE (verified)
- [x] Ledger-backed ops: reload (FPX/DuitNow), P2P transfer, QR pay, cash out — all via `postBalanced`; PIN guard (lockout) on outgoing; MAX_BALANCE tier check on credits; idempotency keys.
- [x] Notifications (model + money-in events) + activities feed (derived from postings on the wallet account).
- [x] Mobile UI: bottom tab bar (Home·Card·Scan·Send·Profile), balance card, quick-action modals (reload/transfer/cashout), scan-&-pay, activity, notifications, tab placeholders.
- [x] "Kaching" money-in chime (Web Audio) via NotificationProvider poll (15s) + immediate refresh after ops.
- [x] Root-cause fix: insufficient funds now `InsufficientFundsError` → HTTP 400 (was 500).
- [x] Verified: smoke (reload/transfer/wrong-PIN 401/overspend 400/cashout/activities/notifs), 7 ledger tests, lint, build, all pages 200.
- [ ] Deferred to M6: Request money + Auto Debit (Request currently shows "coming soon").

## M4 — DONE (verified)
- [x] `Card` model + `CardProcessor` interface (Mock vault). SECURITY: only token + last4/BIN/expiry stored; full PAN/CVV recomputed on demand, never persisted/logged.
- [x] Ops + routes: issue virtual, apply physical (REQUESTED), freeze/unfreeze, usage preferences (toggles + per-txn/daily limits), PIN-gated reveal (auto-hide 25s, `Cache-Control: no-store`), list.
- [x] Card tab UI (card face, show/hide, freeze, limits modal, share, apply physical) + monthly account statement (print/Save-as-PDF). Fixed leftover CR80 print CSS → general print rules; tab bar `print:hidden`.
- [x] Verified: smoke (issue/reveal wrong-PIN 401 + correct 16-digit PAN ending last4/CVV3, duplicate 400, freeze, prefs RM500=50000 sen, apply-physical 2 cards) + tsc/lint/build + pages 200.
- [ ] Deferred: card-linked ledger transactions (CARD_PURCHASE) — "Latest card transactions" shows empty state until a card-spend flow exists; real PDF lib (currently browser print).

## M5 — DONE (verified)
- [x] Schema: Employer, SalaryBatch+SalaryItem, RemittanceBeneficiary, Remittance (+ FX corridors BD/ID/NP/PH/IN).
- [x] Salary: `creditSalaryBatch` (matched → SALARY_CREDIT money-in + kaching; unmatched flagged) + demo endpoint `/api/demo/salary` (credit self).
- [x] Remittance: add beneficiary, FX quote, send (Standard-gated; one balanced txn: debit wallet send+fee, credit float send, credit fees income; fast-forward PAID_OUT), history.
- [x] Send tab UI (recipients, add-recipient, send flow with live quote + PIN, history).
- [x] Verified: salary RM2000→200000 sen; remit blocked on BASIC (400) → Standard; quote RM100→2580.00 BDT + RM5 fee; send PAID_OUT; balance 189500 sen exact; pages 200; tsc/lint/build.
- [ ] Deferred: ANNUAL_REMITTANCE limit enforcement; real partner async status pipeline (currently fast-forwarded); employer-funding ledger via EMPLOYER_FUNDING_CLEARING (currently sourced from float).

## M6 — DONE (verified)
- [x] Schema: DuitNowId, DuitNowFavourite, PointsTxn + User.pinlessEnabled/pinlessThreshold.
- [x] Profile tab + sub-pages: My Profile (edit name/email/language), My DuitNow (register/primary/delete), Favourites, Set Security (change PIN), PIN-less Payment (config), Devices (list/revoke), Points & Rebates, T&C, Help, Logout.
- [x] PIN-less: stored config + server enforcement via `authorizePayment` across transfer/cashout/qr-pay (remittance always PIN). Exposed in `/me`.
- [x] Points: earn 1/RM on reload; balance + history.
- [x] Verified: profile update, DuitNow id (primary), favourite, points=100, pinless RM20 no-PIN→200 / RM100 no-PIN→401, change-PIN→login, devices; all 9 pages 200; tsc/lint/build.
- [ ] Deferred: **Request money**, **Auto Debit** (standalone flows); client payment modals still prompt PIN even under the pinless threshold (server allows it — skipping the client prompt for small amounts is a UX follow-up).

## Deferred features — DONE (verified)
- [x] **QR**: real camera scanner (`qr-scanner`) + **My QR** (receive, encodes `ABUPAY:<phone>`). Scan a person-QR → pay via transfer; merchant QR → qr-pay. Pay sheet honours PIN-less.
- [x] **Request money**: create request (notifies payer), incoming/outgoing inbox at `/app/requests`, pay (transfer) / decline. Wired into Home "Request" action.
- [x] **Auto Debit**: recurring mandates (`/app/autodebit`) — create, pause/resume/cancel, "run now" (demo) → ledger AUTO_DEBIT.
- [x] **Client PIN-skip UX**: payment modals (transfer/cashout/scan/request) hide the PIN field when amount ≤ pinless threshold (config from `/me`); server still enforces.
- [x] Verified: request RM30 → A 3000/B 7000/PAID; auto-debit RM25 → 8000→5500; pages 200; tsc/lint/build.

## Rebrand → AbuPay — DONE (verified)
- [x] Logo: `public/abupay-{logo,white}.png` + `<Logo>` component swapped into top bar, onboarding, login, landing, card face (white), statement. Favicon/metadata → AbuPay.
- [x] Palette from logo (sampled via sharp): `primary` royal blue `#082789`, `accent` gold `#C78F13`. Removed dead `medical`/`card` tokens; themeColor `#061B5E`.
- [x] All "moneé" → "AbuPay" (grep zero); QR payload prefix `MONEE:` → `ABUPAY:` (both generator + parser).
- [x] Cleanup: removed orphaned `components/{layout,home,card}/*`; dropped their eslint ignores.
- [x] Verified: tsc/lint/build green; pages 200; logo assets serve (200).

## Homepage tweaks — DONE (verified)
- [x] Quick actions trimmed 5→4 (removed Request; `grid-cols-4`); action + Scan labels `text-[11px]`→`text-xs` to match bottom tab bar.
- [x] Request-money create moved to `/app/requests` (button + `RequestMoneyModal`); reachable via Profile → Money Requests. No feature lost.
- [x] `BalanceCard` client island: hide/show (eye) toggle, tier-limit usage bar (`X of Y limit` via `getLimit`), wallet/DuitNow ID line (primary DuitNow or masked phone).
- [x] `HomeBanners`: 2 Unsplash promo banners in `public/banners/` (remittance-bd.jpg → /app/remittance, salary.jpg → /app/activity), horizontal snap-scroll.
- [x] Verified: tsc/lint/build green; banners serve 200; /app + /app/requests 200; request-create works.

### Home banner/action revisions (round 2)
- [x] Banners: replaced photos with **single-character illustrations recolored to brand royal blue** (Popsy "blue" → `#082789`/`#2A49C0`): `public/banners/send.svg` (digital-nomad → /app/remittance) + `salary.svg` (work-from-home → /app/activity).
- [x] Layout: banners now a **2-column grid aligned with the other cards** (removed `-mx-5` edge-bleed); brand-tinted tiles.
- [x] Action row: **Scan → Request** (Scan already in bottom bar). Row = Reload · Transfer · Request · Cash out. Extracted shared `components/app/RequestMoneyModal.tsx` (used by Home action + Requests page).
- [x] Verified: tsc/lint/build green; SVG banners serve 200; old jpgs 404; /app + /app/requests 200.

### Auth illustrations (round 3)
- [x] Added brand-blue character illustrations (Popsy "blue" recolored to `#082789`/`#2A49C0`) to auth/splash: `public/illustrations/welcome.svg` (success → /login), `onboarding.svg` (presentation → /onboarding = signup), `splash.svg` (digital-nomad → / landing). Smaller logo (h-10) paired with the hero illustration on login/onboarding.
- [x] Banner tiles bg changed `bg-primary-50` → `bg-white` (per user).
- [x] Verified: lint green; illustration SVGs serve 200; /, /login, /onboarding render 200.

### Money-in sound (round 4)
- [x] Replaced synthesized "kaching" with a real **cash-register sound** file `public/sounds/cash-in.ogg` (Wikimedia Commons "Cash register", CC). `lib/client/sound.ts` plays the file; synth chime kept as fallback (iOS Safari can't play OGG / autoplay-blocked).
- [x] Verified: lint green; asset serves 200 (audio/ogg). NOTE: no ffmpeg locally → OGG only (fine for Android/Chrome target; add MP3 for iOS later). User to confirm the sound suits.

## UX polish round (Card / Scan / global + perf) — DONE (verified)
- [x] Card = classic bank card: cardholder shows **user's name** (never stale "MONEÉ"), logo `h-5`→`h-7`, EMV chip + contactless + "AbuPay · Debit", balance-card height. Reveal PIN auto-submits.
- [x] Shared `components/app/PinInput.tsx` — auto-submits on 6th digit (no button) for login, transfer, cash-out, QR pay, request pay, card reveal. Buttons kept for set/change-PIN + PIN-less.
- [x] Scan: full-screen `fixed inset-0` camera, **auto-starts on mount**, frame overlay + "My QR" toggle (uses viewer context, no fetch).
- [x] Headers standardized: `BackHeader` = centered AbuPay logo + back chevron, **no page titles**; tab pages keep `AppTopBar`. Requests/Auto-debit actions moved to full-width buttons.
- [x] Branded route transition: `app/loading.tsx` + `app/app/loading.tsx` (pulsing AbuPay logo).
- [x] Perf: `ViewerProvider` seeded from server layout (kills duplicate `/me` fetches in ActionBar/scan/requests/card); `getViewer` wrapped in React `cache()` + reads `LedgerAccount.balanceCached` (single indexed read, no groupBy).
- [x] Verified: tsc/lint/build green; cached balance correct (/me=5000); 10 authed pages render 200.
- Note: prod (`npm start`) is materially faster than Turbopack dev — remaining latency is the remote Dokploy DB.

## Mobile app — FEATURE COMPLETE + rebranded to AbuPay. Remaining: M6.5 (APK), on hold.

## M7 — Admin back-office — DONE (build-verified; live smoke pending)
- [x] Framework: ported ALI-GEO's custom Tailwind DashboardShell (no shadcn) → `components/admin/{AdminShell,AdminHeader,AdminSidebar,DataTable,Modal,StatusBadge,EmptyState,PageHeader}`, in AbuPay brand. globals: `.table` + `.animate-scale-in`.
- [x] Auth/RBAC: separate `AdminUser` model (+`AdminRole`/`AdminStatus` enums, migration `20260618000000_admin_panel`); email+password session (`lib/admin/{session,auth,passwords}`, cookie `abupay-admin-session`); `proxy.ts` gate on `/admin/*` + `/api/admin/*`; first SUPER_ADMIN seeded from `ADMIN_EMAIL`/`ADMIN_PASSWORD`. RBAC matrix enforced via `requireRole()` + sidebar filtering.
- [x] Surfaces (`app/admin/(authed)/**`): Dashboard (reconcile + queues), KYC review/override (approve/reject/revoke), AML/remittance review, Users (freeze/unfreeze/suspend + device revoke), Transactions (+ manual adjustment via SUSPENSE), Audit log, Salary (pay-one-worker + CSV batch → `creditSalaryBatch`), Tier-limit editor (effective-dated), Admins (SUPER_ADMIN).
- [x] AML: `lib/remit/operations.ts` routes sends ≥ `REMIT_AML_THRESHOLD_SEN` (default RM5k) to COMPLIANCE_REVIEW (funds reserved in REMITTANCE_PAYABLE); admin approve→PAID_OUT / reject→REFUNDED via `postBalanced`. Sub-threshold unchanged.
- [x] KYC stays auto-approve at signup (instant Standard); admin queue is monitor+override.
- [x] Verified: tsc ✓ eslint ✓ next build ✓ (13 /admin routes; Proxy recognized).
- [ ] Live smoke (after deploy + set ADMIN_EMAIL/PASSWORD): login, dashboard reconcile parity, KYC approve, AML round-trip, salary to a real worker, tier edit, freeze/RBAC.

## Next
- [ ] M3: Home/Wallet (reload, transfer, DuitNow QR, activities, notifications, "kaching")
- [ ] M4: Card tab (virtual/physical, show/hide, statement)
- [ ] M5: migrant features (salary batch credit, cross-border remittance)
- [ ] M6: Profile & misc (My DuitNow, security, PIN-less, devices, points)
- [ ] M6.5: Capacitor APK (PWA-first, native camera/biometric/push)
- [ ] M7: admin dashboard (KYC queue, AML, reconciliation, RBAC)

## Done
- Cloned timohealth as fork base; confirmed reusable layout/card/qr/session/format primitives.
