FROM node:22-bookworm-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable && corepack prepare pnpm@11.6.0 --activate

# Copy workspace manifests & lockfile for reproducible installs
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/tsconfig.json ./packages/shared/
COPY apps/api/package.json apps/api/tsconfig.json ./apps/api/
COPY apps/api/prisma ./apps/api/prisma

RUN pnpm --filter @mockup/api... install --frozen-lockfile --config.dangerously-allow-all-builds=true

# Install Chromium + OS dependencies for Playwright
RUN pnpm --filter @mockup/api exec playwright install --with-deps chromium

# Copy source files
COPY packages/shared/src ./packages/shared/src
COPY apps/api/src ./apps/api/src

RUN mkdir -p /app/apps/api/storage

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

CMD ["sh", "-c", "pnpm --filter @mockup/api db:deploy && pnpm --filter @mockup/api start"]
