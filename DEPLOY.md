# Deploying Mockup Studio (Vercel + AWS EC2)

Architecture:
- **Frontend (`apps/web`)** → **Vercel** (Next.js 15, proxies `/api/*` and `/storage/*` to EC2)
- **Backend (`apps/api`) + PostgreSQL** → **AWS EC2** (Docker Compose, Playwright Chromium)
- **Images** → **Cloudinary** (free tier works great; `fl_attachment` redirects bypass Vercel's 4.5 MB response limit)

---

## 1. Push the monorepo to GitHub

If this folder is not a Git repository yet:

```bash
git init
git add .
git commit -m "Initial monorepo setup"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

---

## 2. Launch an AWS EC2 instance

1. Open **AWS Console → EC2 → Launch instance**.
2. **OS**: Ubuntu Server 24.04 LTS (64-bit x86).
3. **Instance type**:
   - `t3.small` (2 GB RAM) is recommended for Playwright Chromium.
   - If using `t3.micro` / `t2.micro` (1 GB RAM), add a 2 GB swap file on the instance (commands below).
4. **Storage**: 20 GB gp3 (Chromium + Docker images need ~4–5 GB).
5. **Security Group (Inbound rules)**:
   - `SSH` (TCP `22`) → My IP
   - `Custom TCP` (`4000`) → `0.0.0.0/0` (or `80` & `443` if using a custom domain + Caddy)
6. **PostgreSQL (`5432`)** is **not** exposed publicly — it stays internal inside Docker.

SSH into your EC2 instance:

```bash
ssh -i /path/to/key.pem ubuntu@<EC2_PUBLIC_IP>
```

---

## 3. Install Docker & clone on EC2

```bash
# Optional: only needed on 1 GB RAM instances (t3.micro / t2.micro)
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# Install Docker + Compose plugin
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
newgrp docker

# Clone your repo
git clone https://github.com/<your-username>/<your-repo>.git mockup-studio
cd mockup-studio
```

---

## 4. Configure `.env` & start the API + Postgres

1. Create a free account at [cloudinary.com](https://cloudinary.com) and copy your **Cloud Name**, **API Key**, and **API Secret**.
2. Copy `.env.production.example` to `.env` on EC2 and fill it in:

```bash
cp .env.production.example .env
nano .env
```

Set at minimum:
- `POSTGRES_PASSWORD` (strong password)
- `CORS_ORIGIN=https://<your-vercel-app>.vercel.app`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

3. Build and start Postgres + the Playwright API:

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Verify it is healthy:

```bash
docker compose -f docker-compose.prod.yml ps
curl http://localhost:4000/api/health
# Expected: {"ok":true,"storage":"cloudinary"}
```

*(Note: Production mode blocks `localhost`, private networks, and `169.254.169.254` EC2 metadata URLs automatically to protect your server.)*

---

## 5. Deploy `apps/web` to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
2. Set **Root Directory** to `apps/web` (leave Framework Preset as **Next.js** — Vercel auto-detects `pnpm` monorepos).
3. Add the **Environment Variable**:
   - **Name**: `API_URL`
   - **Value**: `http://<EC2_PUBLIC_IP>:4000` (or `https://api.yourdomain.com` if you set up HTTPS below)
4. Click **Deploy**.
5. Once Vercel gives you the live URL (e.g. `https://mockup-studio.vercel.app`), make sure `CORS_ORIGIN` in EC2 `.env` matches it, and restart the API if you changed it:

```bash
docker compose -f docker-compose.prod.yml up -d api
```

---

## 6. Optional: Custom domain + HTTPS on EC2 (Caddy)

If you have a domain (e.g. `api.yourdomain.com`):
1. Point an `A` DNS record for `api.yourdomain.com` to `<EC2_PUBLIC_IP>`.
2. Open ports `80` and `443` in your EC2 Security Group.
3. Set `API_DOMAIN=api.yourdomain.com` in EC2 `.env`.
4. Start Caddy alongside the API:

```bash
docker compose -f docker-compose.prod.yml --profile https up -d --build
```

5. Update `API_URL=https://api.yourdomain.com` in Vercel and redeploy.
