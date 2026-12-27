# CloudOps AI — Backend

FastAPI backend for CloudOps AI. **Zero-cost demo mode by default**: simulated
metrics, seeded demo data, and a clearly-labelled rule-based AI analyst. No
paid APIs, no required downloads.

## Run

```bash
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
# Swagger UI: http://localhost:8000/docs   Health: /api/health   Prometheus: /metrics
```

## Test

```bash
pip install -r requirements-dev.txt
pytest -q
```

## Configuration (environment variables only — no `.env` file, no secrets in code)

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./cloudops.db` | SQLAlchemy URL; set a `postgresql+psycopg://…` URL for PostgreSQL |
| `CORS_ORIGINS` | localhost:3000/5173 (+ `*.github.io` regex) | Comma-separated allowed origins |
| `OLLAMA_BASE_URL` | *(unset → rule-based)* | e.g. `http://localhost:11434` for optional local Ollama |
| `OLLAMA_MODEL` | `llama3.2` | Ollama model name |
| `OLLAMA_TIMEOUT_SECONDS` | `10` | Ollama request timeout; failures fall back to rule-based |
| `ALLOW_PRIVATE_HEALTHCHECKS` | `false` | Allow health checks to private/loopback targets (SSRF guard otherwise) |
| `KUBERNETES_ENABLED` | `false` | Try real read-only k8s client (optional `kubernetes` pkg); else labelled demo sample |
| `RATE_LIMIT_PER_MINUTE` | `600` | Per-IP in-memory rate limit |
| `MAX_UPLOAD_BYTES` | `1048576` | Log upload size cap |

## Layout

- `app/main.py` — app factory, CORS, rate limiting, JSON logging, error handler
- `app/api/` — routers (system/metrics, incidents/alerts, logs, services, platform)
- `app/core/` — config, database, logging, SSRF/rate-limit security
- `app/models/`, `app/schemas/` — SQLAlchemy models, Pydantic schemas
- `app/services/` — simulation, anomaly detection (moving avg / std-dev / z-score),
  log classification, AI analyst (rule-based + optional Ollama), Kubernetes sample,
  health checks, demo seed/scenarios, CSV/PDF reports
- `tests/` — pytest suite (TestClient + temp SQLite)

Demo data is seeded on startup when the DB is empty; `POST /api/demo/reset`
reseeds, `POST /api/demo/trigger` injects a scenario (anomaly + alert + incident).
All simulated/sample payloads are labelled `demo: true`.
