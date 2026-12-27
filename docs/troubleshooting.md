# Troubleshooting

## AI analysis says "rule-based" / Ollama not found

Expected behaviour, not an error. Ollama is optional and local-only; when
unreachable the backend uses deterministic rule-based analysis. To enable
local AI: `docker compose --profile ai up`, then manually pull a model
(nothing auto-downloads): `docker compose exec ollama ollama pull llama3.1`.
Check `OLLAMA_BASE_URL` / `OLLAMA_MODEL` match your setup.

## CORS errors in the browser console

The backend only allows origins in `CORS_ORIGINS` (comma-separated, no
trailing slash). Add your exact frontend origin, e.g.
`https://honeyyy17.github.io` for Pages or `http://localhost:5173` for Vite
dev, then restart/redeploy the backend.

## GitHub Pages 404 or blank page

- Confirm Settings → Pages → Source is **GitHub Actions** and the
  `pages.yml` run succeeded.
- Project sites live under a path (`/CloudOPsAI/`); asset URLs must be
  relative/base-aware. Hash routing avoids route 404s — if you see a 404 on
  refresh, you are probably on a non-hash URL.
- A blank page with asset 404s usually means a stale build: re-run the
  workflow after pushing, and hard-refresh.

## Port conflicts locally

Defaults: frontend 8080 (Compose) / 5173 (Vite dev), backend 8000,
Postgres 5432, Grafana 3000, Prometheus 9090, Loki 3100, Ollama 11434.
Find the owner with `lsof -i :8000` (or `ss -ltnp | grep 8000`), stop it, or
remap the host side in `docker-compose.yml` (e.g. `"18000:8000"`) and update
`VITE_API_URL`/`CORS_ORIGINS` to match.

## Resetting the database

- Compose/SQLite: `docker compose down -v` removes volumes (including the
  SQLite data and Grafana/Prometheus data), then `docker compose up --build`.
  To reset only demo content, use `POST /api/demo/reset`.
- Local dev: delete the SQLite file named in `DATABASE_URL` and restart.
- Render free tier: data is ephemeral and resets on redeploy by design.

## Backend health check failing

`curl http://localhost:8000/api/health`. If it hangs on a free host, it is
probably a cold start — wait ~60s and retry before debugging further.
