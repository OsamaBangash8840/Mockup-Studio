# Mockup Studio

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma)](https://www.prisma.io/)
[![Playwright](https://img.shields.io/badge/Playwright-Chromium-2EAD33?logo=playwright)](https://playwright.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-CDN-3448C5?logo=cloudinary)](https://cloudinary.com/)

Turn any live website URL into crisp, 2× Retina device mockups for portfolios, case studies, and LinkedIn posts — without manually taking screenshots or framing them in Figma.

Built as a **pnpm + TypeScript monorepo** with a minimalist **Next.js 15** studio UI, an **Express 5 + Playwright + Prisma** backend on **PostgreSQL 16**, and **Cloudinary** image storage (with automatic local disk fallback).

---

## Features

- **Multi-Viewport & Multi-Screen Capture**
  - Captures **Desktop**, **Tablet**, and **Mobile** (`3×` touch emulation) viewports in a single job.
  - Selectable Laptop presets (`MacBook 15" 1440×900`, `MacBook Air 13" 1280×800`, `Full HD 1920×1080`, `Studio Display 1680×1050`) and Mobile presets (`iPhone 15 390×844`, `iPhone Pro Max 430×932`, `Compact 375×667`, `Pixel 412×915`).
  - Automatically dismisses common cookie/consent popups, triggers lazy-loaded images, and slices tall pages into **up to 8 distinct section-by-section screens** per device.
- **11 Pure HTML/CSS Mockup Templates**
  - `Framed`, `Browser`, `Laptop + Phone`, `All devices` (Laptop + Tablet + Phone), `Laptop`, `3D Laptop`, `Tablet`, `Phone`, `3D Phone`, `Two phones`, and `3D Card`.
  - Unobstructed phone top styles (`Clean`, `Top bezel`, `Status bar`) so cameras and Dynamic Islands sit above the viewport and never cover your site's header.
  - Customizable backgrounds (presets + custom solid color), aspect-ratio sizes (`4:3`, `LinkedIn`, `1:1`, `16:9`, `Wide`), light/dark frames, padding, corner radius, scale, shadows, and optional title/subtitle captions.
- **1:1 Live Preview & Crisp 2× Export**
  - Live studio preview renders the exact HTML/CSS template returned by the API; exporting runs that same HTML through headless Chromium at `deviceScaleFactor: 2` (`PNG` or `JPG`).
- **Production-Ready Backend**
  - Async background capture queue with real-time progress polling, concurrency limiting (`MAX_CONCURRENT_CAPTURES`), per-IP rate limiting (`CAPTURE_RATE_LIMIT`), and DNS-resolving **SSRF protection** (blocking `localhost`, private networks, and AWS EC2 metadata `169.254.169.254`).

---

## Architecture & Monorepo Structure

```text
Browser (HTTPS)
   │
   ▼
Vercel — apps/web (Next.js 15, rewrites /api/* and /storage/*)
   │
   ▼
AWS EC2 — Docker Compose
   ├── apps/api (Node 22 + Express 5 + Playwright Chromium, shm_size: 1gb)
   │      ├──► postgres (PostgreSQL 16 on private Docker network)
   │      └──► Cloudinary CDN (uploads & fl_attachment direct downloads)
```

| Workspace | Path | Description |
| :--- | :--- | :--- |
| **`@mockup/web`** | [`apps/web`](./apps/web) | Next.js 15 App Router + React 19 + Tailwind CSS v4 studio UI |
| **`@mockup/api`** | [`apps/api`](./apps/api) | Express 5 REST API, Prisma ORM, Playwright capture/render engine, Cloudinary/local storage |
| **`@mockup/shared`** | [`packages/shared`](./packages/shared) | Shared TypeScript device/background/size presets, settings normalizer, and DTOs |

---

## Tech Stack

- **Monorepo & Language:** pnpm Workspaces, TypeScript 5, Node.js 22
- **Frontend:** Next.js 15, React 19, Tailwind CSS v4, Geist / Geist Mono
- **Backend:** Express 5, Zod, `tsx`, `cors`
- **Database & ORM:** PostgreSQL 16, Prisma 6
- **Browser Engine:** Playwright (Headless Chromium)
- **Media & Infra:** Cloudinary SDK v2 (with local disk fallback), Docker & Docker Compose, optional Caddy reverse proxy

---

## API Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check and active storage provider (`cloudinary` or `local`) |
| `GET` | `/api/catalog` | Returns templates, device/background/size presets, and frame styles |
| `GET` | `/api/projects` | Lists saved projects with status, progress, and counts |
| `POST` | `/api/projects` | Validates URL, queues async 3-viewport capture (`202 Accepted`) |
| `GET` | `/api/projects/:id` | Returns project details, captured screens, and exported mockups |
| `DELETE` | `/api/projects/:id` | Deletes project, DB rows, and associated stored images |
| `POST` | `/api/mockups/preview` | Returns live HTML/CSS for the studio preview iframe |
| `POST` | `/api/mockups` | Renders a 2× PNG/JPG via Playwright, stores it, and saves a `Mockup` record |
| `GET` | `/api/mockups/:id/download` | Redirects to Cloudinary (`fl_attachment`) or streams local file |
| `DELETE` | `/api/mockups/:id` | Deletes a single exported mockup |

---

## Database Schema

Defined in [`apps/api/prisma/schema.prisma`](./apps/api/prisma/schema.prisma):

- **`Project`** — URL, name, capture status (`pending` → `capturing` → `ready` / `failed`), progress %, error message, viewport presets.
- **`Page`** — Captured page URL and title belonging to a `Project`.
- **`Capture`** — Individual viewport screen (`desktop` / `tablet` / `mobile`, `screenIndex`, `scrollY`, dimensions, storage provider/key/URL).
- **`Mockup`** — Rendered export (`templateKey`, normalized `settings` JSON, dimensions, format, storage provider/key/URL).

---

## Adding a New Mockup Template

1. Create a new TypeScript file in [`apps/api/src/templates/`](./apps/api/src/templates/) using `defineTemplate(...)` and helpers from [`shared.ts`](./apps/api/src/templates/shared.ts).
2. Import and add it to the `TEMPLATES` array in [`apps/api/src/templates/index.ts`](./apps/api/src/templates/index.ts).

It automatically appears in `/api/catalog`, the studio sidebar, and the 2× Playwright exporter.

---

## Local Setup

### Prerequisites

- **Node.js 20+**
- **pnpm** (`npm i -g pnpm`)
- **Docker Desktop** (for local PostgreSQL)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/OsamaBangash8840/Mockup-Studio.git
   cd Mockup-Studio
   ```
2. Install workspace dependencies:
   ```bash
   pnpm install
   ```
3. Configure environment variables:
   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env.local
   ```
   - `apps/api/.env` defaults to `DATABASE_URL=postgresql://mockup:mockup@localhost:5433/mockup_studio?schema=public` (matching `docker-compose.yml`).
   - Add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` if you want Cloudinary storage locally; leave them blank to store images in `apps/api/storage/`.
4. Start PostgreSQL and apply Prisma migrations:
   ```bash
   pnpm db:up
   pnpm db:migrate
   ```
5. Install Playwright Chromium:
   ```bash
   pnpm setup:browsers
   ```
6. Start both the API (`http://localhost:4000`) and Next.js web app (`http://localhost:3000`):
   ```bash
   pnpm dev
   ```

---

## Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Run `@mockup/api` and `@mockup/web` in parallel |
| `pnpm dev:api` | Run only the Express API (`port 4000`) |
| `pnpm dev:web` | Run only the Next.js frontend (`port 3000`) |
| `pnpm typecheck` | Run TypeScript typechecking across all packages |
| `pnpm build` | Build `@mockup/web` for production |
| `pnpm db:up` / `pnpm db:down` | Start / stop the local Docker PostgreSQL container |
| `pnpm db:migrate` | Run Prisma migrations (`prisma migrate dev`) |
| `pnpm db:studio` | Open Prisma Studio |
| `pnpm setup:browsers` | Install Playwright Chromium |

---

## Deployment (Vercel + AWS EC2)

The project is configured for a split production deployment:
- **Frontend (`apps/web`)** on **Vercel** (`API_URL` pointing to the EC2 backend)
- **Backend (`apps/api`) + PostgreSQL** on **AWS EC2** via [`docker-compose.prod.yml`](./docker-compose.prod.yml) and [`apps/api/Dockerfile`](./apps/api/Dockerfile) (with optional automatic HTTPS via [`Caddyfile`](./Caddyfile))
- **Images** on **Cloudinary**

See **[DEPLOY.md](./DEPLOY.md)** for the full step-by-step deployment guide.
