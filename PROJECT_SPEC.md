# Project: Portfolio Mockup Generator (local tool)

## Goal
A tool that runs **on my own computer**. I give it a website link. It visits the site, captures screenshots, and shows me **several mockup options** (for example my site inside a laptop frame, a phone frame, or both) that I can use on LinkedIn posts and my portfolio website. I pick one option, tell it what changes I want, and it generates the final image. I do not want to take or edit these screenshots manually anymore.

## Tech stack (use exactly this)
- **Frontend:** React (Vite) + Tailwind CSS
- **Backend:** Node.js + Express
- **Database:** **MySQL** (NOT MongoDB). Use `mysql2` or Prisma. Provide a `schema.sql`.
- **Screenshots and image rendering:** Playwright (Chromium)
- **Mockup frames:** pure HTML/CSS templates (no downloaded image assets), rendered to PNG with Playwright
- Local only. No login, no deployment setup for now. Keep the code simple and readable so I can edit it later.

## User flow
1. I paste a URL and choose the scope:
   - **Single page** (the link I pasted), or
   - **Whole website** (read `/sitemap.xml`, or fall back to following internal links; limit to a max number of pages I set, default 10)
2. The backend captures each page at three viewports:
   - Desktop 1440x900 (2x scale)
   - Tablet 768x1024
   - Mobile 390x844 (3x scale, mobile emulation, touch)
   Before capturing, scroll the page to trigger lazy-loaded images, then scroll back to top.
3. The app shows a **gallery of mockup options** generated from those captures (see "Mockup options").
4. I click one option. A **customize panel** opens where I tell it what I want (see "Customization").
5. I click Generate and get the final PNG. I can preview, download, and re-generate with different settings.
6. Everything is saved to MySQL and disk so I can come back later and see past projects.

## Mockup options (templates)
Each template is an HTML/CSS file that takes the captured images as inputs.
- Laptop + phone side by side, gradient background
- Laptop only, centered
- Phone only (or two phones: home page and inner page)
- Browser window frame (macOS-style title bar with fake URL bar)
- Floating cards (flat screenshots with soft shadows, slightly rotated)
- Dark and light variants of each
Make it easy to add a new template: one file in `server/templates/`, registered in a single list.

## Customization (what I can tell it after choosing)
- Which page to use (when scope was whole website)
- Crop: top of page (above the fold), a specific scroll position, or full page
- Background: gradient preset, solid color, or my own brand color
- Output size presets: LinkedIn post (1200x627), LinkedIn square (1080x1080), Full HD (1920x1080), Behance/portfolio wide (2400x1350), or custom
- Optional text: project title and subtitle under or beside the mockup
- Optional: my logo or watermark in a corner
- Output format: PNG or JPG

## Optional text snapshot
For each captured page, also save a text version: page title, headings in order, visible text, links and buttons. Store as Markdown or JSON and show it in a tab beside the screenshots. (Useful for reviewing content without opening the site.)

## Database (MySQL) - suggested tables
- `projects` (id, name, base_url, scope, created_at)
- `pages` (id, project_id, url, title, text_snapshot, created_at)
- `captures` (id, page_id, viewport, file_path, width, height, created_at)
- `mockups` (id, project_id, page_id, template_key, settings_json, file_path, created_at)
Adjust if needed, but keep it simple and include migrations or a `schema.sql`.

## API (Express)
- `POST /api/projects` body: `{ url, scope, maxPages }` -> starts capture, returns project id
- `GET /api/projects` and `GET /api/projects/:id`
- `GET /api/projects/:id/status` (progress for the UI)
- `GET /api/templates` (list of available mockup templates)
- `POST /api/mockups` body: `{ projectId, pageId, templateKey, settings }` -> returns image
- `GET /api/mockups/:id/download`

## Suggested folder structure
```
mockup-generator/
  client/            # React app
  server/
    index.js
    routes/
    services/        # capture.js, crawl.js, render.js, textSnapshot.js
    templates/       # one HTML/CSS file per mockup style
    db/              # schema.sql, connection
  storage/           # saved screenshots and generated mockups
  README.md
```

## Quality rules
- Handle failures gracefully: unreachable site, timeouts (30s per page), cookie banners or popups blocking the view (try to dismiss common ones), pages that never reach network idle.
- Validate the URL before use.
- Show clear loading and progress states in the UI.
- Mockup images must look sharp (use device scale factor 2 for the final render).
- Add a `.env.example` for MySQL credentials and the storage path.
- Write a short README with setup steps (MySQL setup, `npm install`, `npx playwright install chromium`, how to run client and server).

## Build order (do these step by step, and stop after each so I can test)
1. Backend only: capture one URL at 3 viewports and save the images.
2. Render ONE mockup template (laptop + phone) from those captures to a PNG.
3. MySQL schema and saving projects, pages, captures.
4. React UI: URL input, scope choice, progress, gallery of options.
5. Customize panel and final generation and download.
6. Whole-website mode (sitemap/crawl) and text snapshots.
7. More templates and polish.

## Notes for me to fill in before/while building
- My MySQL details: (host, user, db name)
- Sites I will test with first: (add URLs)
- Brand colors / logo to use as defaults: (add)
- Extra things I want after I pick an option: (add)
