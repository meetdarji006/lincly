# Deployment Guide — Lincly API

## Overview

The API is deployed to an EC2 instance running:
- **Node.js 20** (via nvm or system package)
- **pnpm 11** (global install)
- **PM2** (process manager, cluster mode)
- **Nginx** (reverse proxy + TLS termination)

---

## CI/CD Workflows

| Workflow | File | Trigger |
|----------|------|---------|
| **CI** | `ci.yml` | Every push / PR |
| **Deploy** | `deploy.yml` | Push to `main` (after CI passes) |
| **Rollback** | `rollback.yml` | Manual (`Actions → Emergency Rollback`) |

### Flow

```
push to any branch  ──►  CI (build-api + security-audit)
                              │
                    passes + branch == main
                              │
                              ▼
                    Deploy (pull → install → migrate → pm2 reload → healthcheck)
                              │
                    healthcheck fails (3 retries × 15 s)
                              │
                              ▼
                    Auto-rollback (pm2 revert → healthcheck)
```

---

## Required GitHub Secrets

Set these under **Settings → Secrets and variables → Actions**:

| Secret | Description | Example |
|--------|-------------|---------|
| `EC2_HOST` | EC2 public IP or hostname | `13.233.x.x` |
| `EC2_USERNAME` | SSH user | `ubuntu` |
| `EC2_SSH_KEY` | Full PEM private key (including headers) | `-----BEGIN RSA PRIVATE KEY-----...` |
| `API_PORT` | Port your API listens on (optional, defaults to 8787) | `8787` |

> **Never commit `.env` or private keys to the repository.**

---

## EC2 Prerequisites

These must be configured on the server before the first deploy.

### 1. Application directory

The workflow expects the repo to be cloned at `~/apps/lincly`:

```bash
mkdir -p ~/apps
cd ~/apps
git clone git@github.com:YOUR_ORG/Linkly-v1.git lincly
cd lincly
cp .env.example apps/api/.env
# Fill in all values in apps/api/.env
chmod 600 apps/api/.env
```

### 2. Node.js & pnpm

```bash
# Install Node 20 via nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20
nvm alias default 20

# Install pnpm globally
npm install -g pnpm@11
```

### 3. PM2

```bash
npm install -g pm2

# First-time startup (run from repo root)
cd ~/apps/lincly
pnpm install --frozen-lockfile
pm2 start apps/api/ecosystem.config.cjs --env production
pm2 save

# Enable PM2 auto-start on reboot
pm2 startup          # follow the printed command
pm2 save
```

### 4. Nginx (reverse proxy)

```nginx
# /etc/nginx/sites-available/lincly-api
server {
    listen 80;
    server_name api.yourdomain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    ssl_certificate     /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;

    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains" always;

    location / {
        proxy_pass         http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection 'upgrade';
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/lincly-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 5. TLS Certificate

```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d api.yourdomain.com
```

### 6. Firewall (UFW)

```bash
sudo ufw allow 22/tcp    # SSH (restrict to your IP if possible)
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw deny 8787/tcp   # Block direct API port — only Nginx should reach it
sudo ufw enable
```

---

## Environment Variables on EC2

The `.env` file lives at `apps/api/.env` on the server. It is **not in git**.

Required variables for production (see `.env.example` for full list):

```bash
NODE_ENV=production
DATABASE_URL=postgresql://...
JWT_SECRET=<32+ random chars>
REFRESH_TOKEN_SECRET=<32+ random chars>
HEALTH_SECRET=<32+ random chars>    # Required — protects /health/internal
ENCRYPTION_KEY=<32+ random chars>   # Required for WhatsApp token encryption
RESEND_API_KEY=re_...
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...
DEMO_REVIEW_OTP_ENABLED=false       # CRITICAL — must be false in prod
```

Generate secrets:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## How to Trigger a Manual Rollback

1. Go to **GitHub → Actions → Emergency Rollback — API**
2. Click **Run workflow**
3. Enter a reason (e.g. "Payments broke after deploy #42")
4. Click **Run workflow**

The workflow will:
- Run `pm2 revert lincly-api` on EC2
- Verify the reverted process passes `/health`
- Post a summary with your reason for audit purposes

---

## Monitoring Deploys

- **GitHub Actions job summary** — each deploy posts a table with commit SHA, actor, timestamp, and status
- **PM2 logs on EC2**: `pm2 logs lincly-api --lines 100`
- **Health endpoint**: `curl https://api.yourdomain.com/health`

---

## Skip DB Migration (Manual Override)

If you need to deploy without running migrations:

1. Go to **Actions → Deploy API to EC2**
2. Click **Run workflow**
3. Set **Skip db:migrate step** to `true`

---

## Troubleshooting

| Symptom | Check |
|---------|-------|
| Deploy fails at healthcheck | `pm2 logs lincly-api` on EC2 — check for startup errors |
| `git reset --hard` fails | Check SSH key has repo access; ensure `git fetch` works |
| `pnpm install` fails | Node version mismatch — run `node -v` on EC2, ensure it's 20+ |
| PM2 not found | `which pm2` — if missing, `npm install -g pm2` |
| Migration fails | Connect to DB and check migration status table; run `pnpm --filter @lincly/api db:migrate` manually |
