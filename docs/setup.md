# Setup

Prerequisites: Python 3.12+, Node 20+, optionally Docker. Everything runs
locally at zero cost.

## Option A — Docker Compose (simplest)

```bash
docker compose up --build        # frontend :8080, backend :8000, SQLite
```

Open http://localhost:8080 (UI) and http://localhost:8000/docs (Swagger).

Optional profiles:

```bash
docker compose --profile full up        # + PostgreSQL on :5432
docker compose --profile monitoring up  # + Prometheus :9090, Grafana :3000,
                                        #   Loki :3100, node-exporter, cAdvisor
docker compose --profile ai up          # + Ollama :11434 (no model auto-download)
```

For the `full` profile, point the backend at Postgres, e.g. in `.env`:
`DATABASE_URL=postgresql+psycopg://cloudops:cloudops@postgres:5432/cloudops`
(host `postgres` inside Compose; `localhost` from your machine).

Grafana local login defaults to `admin` / `admin` — change
`GRAFANA_ADMIN_PASSWORD` before exposing it anywhere.

## Option B — Local development

Backend:

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Frontend (second terminal):

```bash
cd frontend
npm ci
VITE_API_URL=http://localhost:8000 npm run dev   # http://localhost:5173
```

Helper scripts: `scripts/run-backend.sh`, `scripts/run-frontend.sh`.

## Configuration

Copy `.env.example` to `.env` and adjust. Key variables: `DATABASE_URL`,
`CORS_ORIGINS`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `KUBERNETES_ENABLED`,
`ALLOW_PRIVATE_HEALTHCHECKS`, `VITE_API_URL`, `DEMO_MODE`. See
`.env.example` for documentation of each.
