#!/bin/sh
set -e

# Apply migrations (NOT `db push` — never risk data loss on a money ledger).
echo "[entrypoint] Applying database migrations..."
node ./node_modules/prisma/build/index.js migrate deploy

# Seed the system ledger accounts + tier limits (idempotent; required for money movement).
# NODE_ENV=production so the dev demo user is skipped (see prisma/seed.ts).
echo "[entrypoint] Ensuring system ledger accounts + tier limits..."
node prisma/seed.cjs

echo "[entrypoint] Starting AbuPay on :3003"
exec node server.js
