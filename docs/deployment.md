# Deployment (zero-cost)

Target shape: frontend on GitHub Pages (free), backend on a free Render web
service (optional — the frontend also works standalone in demo mode).

## 1. Frontend — GitHub Pages

1. Push to `main`. The `pages.yml` workflow builds `frontend/` and deploys
   via GitHub Actions.
2. One-time repo setting: **Settings → Pages → Build and deployment →
   Source: GitHub Actions**. Without this, the deploy job cannot publish.
3. Expected URL for this repo: https://honeyyy17.github.io/CloudOPsAI/
   (verify after the first successful workflow run — do not assume it is
   live before then).
4. Optional: set repository variable `VITE_API_URL`
   (Settings → Secrets and variables → Actions → Variables) to your deployed
   backend URL, then re-run the workflow. Leave it unset/empty for demo mode.

The app uses hash routing, so GitHub Pages needs no rewrite rules and deep
links do not 404.

## 2. Backend — Render free tier (optional)

1. Create your **own** free Render account at render.com. Nothing in this
   repo signs you up or bills you; the free plan is the only plan referenced.
2. New → Blueprint → connect this repository; Render reads `render.yaml`.
3. Confirm the free plan, then deploy. Health check: `/api/health`.
4. Set `CORS_ORIGINS` to include your Pages origin
   (`https://honeyyy17.github.io`) if it differs from the default.
5. Copy the service URL into the GitHub repo variable `VITE_API_URL` and
   re-run the Pages workflow.

### Free-tier limitations (honest list)

- **Cold starts:** free services sleep when idle; first request can take
  ~30–60s. The frontend should show a loading/demo state meanwhile.
- **Ephemeral filesystem:** default SQLite data resets on redeploy/restart.
  For persistence, use your own free PostgreSQL (e.g. Neon/Supabase free
  tier) and set `DATABASE_URL` in the Render dashboard — never commit it.
- **No Ollama in the cloud deployment:** AI analysis falls back to
  rule-based mode. Ollama is a local-only enhancement.

## 3. Self-hosted alternative

`docker compose up --build` on any machine you control (see setup.md), or
the Minikube manifests in `infrastructure/kubernetes/`.
