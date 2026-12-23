# Mockup Studio

Minimalist monorepo for capturing website viewports and framing them into device mockups.

## Structure

- `apps/web` — Next.js 15 + React 19 + Tailwind CSS v4 frontend (`http://localhost:3000`)
- `apps/api` — TypeScript Express API, Prisma + PostgreSQL, Playwright capture & 2× renderer, Cloudinary/local storage (`http://localhost:4000`)
- `packages/shared` — Shared TypeScript presets, settings normalization, and DTO types

## Prerequisites

- Node.js 20+
- `pnpm`
- Docker Desktop (for PostgreSQL)

## Setup

1. Install workspace dependencies:
   ```bash
   pnpm install
   ```
2. Configure environment variables in `apps/api/.env` (already copied from `apps/api/.env.example`):
   - `DATABASE_URL` points to the Docker Postgres container on port `5433` (`postgresql://mockup:mockup@localhost:5433/mockup_studio?schema=public`).
   - Optional Cloudinary storage: set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `apps/api/.env`. When left blank, images are stored locally under `apps/api/storage/`.
3. Start PostgreSQL and run Prisma migrations:
   ```bash
   pnpm db:up
   pnpm db:migrate
   ```
4. Install Playwright Chromium (if not already installed):
   ```bash
   pnpm setup:browsers
   ```

## Run

Start both the API (`4000`) and Next.js web app (`3000`):
```bash
pnpm dev
```

Then open **http://localhost:3000**.

### Useful Scripts

- `pnpm dev` — run `@mockup/api` and `@mockup/web` in parallel
- `pnpm typecheck` — run `tsc` across all workspace packages
- `pnpm build` — build `@mockup/web` for production
- `pnpm db:up` / `pnpm db:down` — start / stop Docker Postgres
- `pnpm db:studio` — open Prisma Studio

## Deployment (Vercel + AWS EC2)

See [DEPLOY.md](./DEPLOY.md) for the step-by-step guide to deploy `apps/web` on **Vercel** and `apps/api` + PostgreSQL on **AWS EC2** (with Docker Compose and Cloudinary).
# Mockup-Studio
