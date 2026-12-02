# Dokploy deployment guide — AbuPay

Deploy the AbuPay e-wallet to **`https://wallet.maia.com.my`** on Dokploy.

- **Repo:** `https://github.com/aleeywanbadrulhisam/abupay`
- **Target domain:** `wallet.maia.com.my`
- **Stack:** Docker Compose — Postgres 16 + Next.js 16 app (one Dokploy project)
- **Container port:** `3003`

> The repo is already deploy-prepped: `entrypoint.sh` runs **`prisma migrate deploy`** then seeds **system ledger accounts + tier limits** (idempotent, required for money movement); `docker-compose.yml` uses `abupay-*` names + `sslmode=disable` for the internal DB; the prod build skips the dev demo user.

---

## ⚠️ Known gap to decide BEFORE go-live — OTP delivery
Onboarding sends a 6-digit OTP, but **no SMS provider is wired yet**. In production the register endpoint does **not** return the code (it only does in dev), so a real user can't finish sign-up. Pick one before/at deploy:
- **(Demo/UAT)** add a temporary `ALLOW_DEV_OTP=true` env var + a 3-line guard in `app/api/auth/register/route.ts` to return `devCode` in the response. Remove before public launch.
- **(Production)** integrate an SMS gateway (e.g. Twilio / a MY provider) in `lib/auth/otp.ts` `createOtp()` where the code is currently `console.log`-ed.

Other stubs that are demo-grade until wired: **eKYC** (mock auto-approve via `lib/kyc/provider.ts`), **card processor** (mock vault), **reload/transfer rails & remittance payout** (ledger-only, no real bank rails).

---

## ① Generate secrets (do NOT commit — paste only into Dokploy)
```bash
openssl rand -hex 32      # SESSION_SECRET (64 hex)
openssl rand -base64 24   # POSTGRES_PASSWORD (strip +/=)
```

## ② DNS — point the subdomain at the Dokploy host
Add an **A record** where `maia.com.my` DNS lives:

| Type | Name | Value | TTL |
|---|---|---|---|
| A | `wallet` | _Dokploy server IP_ | 300 |

If Cloudflare: **proxy OFF (grey cloud)** for the first deploy so Let's Encrypt can verify; flip on after SSL issues. Verify: `dig +short wallet.maia.com.my` → server IP.

## ③ Dokploy — create the project
1. **Create Project** → `abupay`.
2. **+ Add Service → Compose**.
3. Provider **GitHub**, repo **`aleeywanbadrulhisam/abupay`**, branch **`main`**.
4. Compose file: **`docker-compose.yml`**, build path **`/`**. Save.
   (Install the Dokploy GitHub App scoped to this repo if prompted.)

## ④ Environment variables (Compose service → Environment)
```
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://wallet.maia.com.my

POSTGRES_USER=abupay
POSTGRES_PASSWORD=<your generated POSTGRES_PASSWORD>
POSTGRES_DB=abupay

SESSION_SECRET=<your generated SESSION_SECRET>

# Admin back-office (M7): seeds the first SUPER_ADMIN on first boot (idempotent; never overwrites
# an existing admin's password). Set both to enable the /admin login.
ADMIN_EMAIL=admin@abupay.my
ADMIN_PASSWORD=<your generated admin password>

# Optional: remittances at/above this many sen go to AML compliance review (default 500000 = RM5,000).
# REMIT_AML_THRESHOLD_SEN=500000

# Optional, demo/UAT only — lets onboarding return the OTP (see Known gap). Remove for production.
# ALLOW_DEV_OTP=true
```
The admin panel lives at **`/admin`** (separate email+password login + RBAC). After first deploy, sign in with `ADMIN_EMAIL`/`ADMIN_PASSWORD` (you'll be prompted to change it).
`DATABASE_URL` is built by `docker-compose.yml` from the `POSTGRES_*` vars (internal `postgres` host, `sslmode=disable`) — don't set it here. `NEXT_PUBLIC_APP_URL` is inlined at build time (Dokploy passes it as a `--build-arg`).

## ⑤ Domain & SSL
Service → **Domains → Add Domain**: host `wallet.maia.com.my`, path `/`, **container port `3003`**, HTTPS **on**, certificate **Let's Encrypt**. Save. (HTTPS is required — the eKYC selfie + Scan QR camera need a secure context.)

## ⑥ Deploy
**Deployments → Deploy.** First build ~3–5 min. On container start, `entrypoint.sh`:
1. `prisma migrate deploy` → creates the schema on the fresh Postgres,
2. seeds **system ledger accounts + tier limits** (no demo user in prod),
3. starts Next.js on `:3003`.
Green health check (`/api/health`) = live. No manual seed step needed.

## ⑦ Verify (post-deploy)
| # | Check | Expected |
|---|---|---|
| 1 | `https://wallet.maia.com.my/api/health` | `200` ok |
| 2 | `/` landing | AbuPay logo + royal-blue theme |
| 3 | `/onboarding` | register → OTP (needs `ALLOW_DEV_OTP` or SMS) → set PIN → Home |
| 4 | Home → **Reload** | balance rises + **cash-counter "kaching"** + activity row |
| 5 | **eKYC** (`/app/kyc`) | camera prompts (HTTPS) → liveness → Standard upgrade |
| 6 | **Scan** tab | full-screen camera opens immediately |
| 7 | Transfer / Request / Cash out | PIN auto-submits; ledger updates |

## ⑧ After deploy
- **Auto-deploy:** enable on `main` — every `git push` rebuilds.
- **Backups:** schedule daily snapshots of the **`abupay_pg_data`** volume (it holds the money ledger).
- **Migrations:** already `migrate deploy` — new local `prisma migrate dev` migrations apply automatically on the next deploy.
- **Before public launch:** wire SMS OTP + a certified eKYC vendor + real card/FPX/DuitNow/remittance providers; confirm BNM tier ceilings in `TierLimit`; remove `ALLOW_DEV_OTP`.

## ⑨ Troubleshooting
| Symptom | Fix |
|---|---|
| **502 Bad Gateway** (Traefik reaches the domain but not the app) | The app is on two networks (`default` for Postgres + `dokploy-network` for Traefik). Traefik must be told which one to use, or it picks the unreachable `default` IP. Fixed in `docker-compose.yml` via the `traefik.docker.network=dokploy-network` label. Do **not** add `Host()`/router labels — the Dokploy UI Domain already creates that router; a second one conflicts. Confirm the UI Domain still points at container port **3003**. |
| `/api/health` 503 / db down | Postgres didn't start — check `abupay-postgres` logs; if stale volume w/ wrong password, remove `abupay_pg_data` and redeploy. |
| Prisma `P1011`/`P1017` at start | Internal DB URL must include `sslmode=disable` (already set in compose). |
| Camera never prompts (eKYC/Scan) | Must be `https://`; `next.config.js` already sends `Permissions-Policy: camera=(self)`. |
| Can't receive OTP | Expected until SMS is wired — see Known gap (set `ALLOW_DEV_OTP` for UAT). |
| Build fails on `prisma generate` | Needs OpenSSL — Dockerfile installs it in both stages. |
| Logo/images cached stale | Purge Cloudflare cache for `wallet.maia.com.my`. |

## Files relevant to deploy
| File | Purpose |
|---|---|
| `Dockerfile` | Multi-stage → standalone Next.js bundle (`node:24-slim`); pre-bundles `prisma/seed.cjs` |
| `docker-compose.yml` | Postgres + app, `abupay-*` names, `sslmode=disable`, healthchecks |
| `entrypoint.sh` | `migrate deploy` → seed system accounts → `node server.js` |
| `prisma/seed.ts` | System ledger accounts + tier limits (always); demo user (dev only) |
| `app/api/health/route.ts` | Liveness probe |
