FROM node:24-slim AS builder
WORKDIR /app
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# NEXT_PUBLIC_* vars are inlined into the JS bundle at build time, not runtime.
# Dokploy passes them in via --build-arg when set in the project's Environment tab.
ARG NEXT_PUBLIC_APP_URL=http://localhost:3003
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}

COPY package*.json ./
COPY prisma ./prisma
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build
# Precompile prisma/seed.ts into a self-contained CJS file so the runtime
# image can run it with plain `node` (no tsx/esbuild needed at runtime).
RUN npx esbuild prisma/seed.ts \
      --bundle \
      --platform=node \
      --target=node20 \
      --format=cjs \
      --outfile=prisma/seed.cjs \
      --external:@prisma/client \
      --external:.prisma/client \
      --external:bcryptjs

FROM node:24-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3003
# Bind to all interfaces so Docker network traffic (Traefik → app) reaches us.
# The standalone server.js otherwise defaults to 'localhost' and is unreachable
# from outside the container.
ENV HOSTNAME=0.0.0.0

RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Standalone Next.js bundle
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Prisma client + schema (needed by `prisma db push` and runtime queries)
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma
COPY --from=builder /app/prisma ./prisma

# Seed support: bcryptjs (referenced by the pre-bundled prisma/seed.cjs at runtime)
COPY --from=builder /app/node_modules/bcryptjs ./node_modules/bcryptjs
COPY --from=builder /app/package.json ./package.json

COPY entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh

EXPOSE 3003
CMD ["./entrypoint.sh"]
