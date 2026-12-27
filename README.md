# CloudOps AI

**Intelligent Cloud Monitoring. Faster Incident Resolution.**

<!-- LIVE-DEMO-STATUS: pending verification. Coordinator: replace the next
     line only after the GitHub Pages deployment is verified live. -->
- **Live Demo:** _pending verification_ (expected: https://honeyyy17.github.io/CloudOPsAI/ — not yet confirmed live)
- **Repository:** https://github.com/Honeyyy17/CloudOPsAI
- **API Docs:** Swagger UI at `/docs` on a running backend (local: http://localhost:8000/docs)

## Overview

CloudOps AI is a real-time cloud infrastructure monitoring and intelligent
incident-management platform that runs entirely on free/local tooling: a
React frontend, a FastAPI backend, optional Prometheus/Grafana/Loki
monitoring, optional local Ollama AI analysis with a rule-based fallback,
and clearly-labelled simulated demo data so the whole product can be
explored with zero setup and zero cost.

## Problem

Small teams get paged by noisy alerts, hunt through scattered logs and
dashboards, and reconstruct incidents by hand. Commercial observability
platforms solve this but cost real money and demand cloud accounts before
you can even evaluate the workflow.

## Solution

One self-hostable console that unifies metrics, anomaly detection, logs,
alerts, incidents, service health, Kubernetes views, analytics, and
AI-assisted analysis — deployable for free (GitHub Pages + optional free
backend) or fully locally with Docker Compose.

## Features

1. **Dashboard** — fleet health, headline metrics, recent incidents/alerts.
2. **Metrics** — CPU/memory/disk/network with historical ranges.
3. **Anomaly detection** — statistical detection over metric series.
4. **Log analysis** — browse, search, and upload logs for analysis.
5. **Incident management** — full incident lifecycle and status tracking.
6. **Alert management** — acknowledge/resolve workflow.
7. **Service health** — registry with per-service health checks.
8. **AI analysis** — optional local Ollama; deterministic rule-based fallback.
9. **Kubernetes + analytics** — cluster/pod views, summaries, CSV/PDF reports,
   plus a one-click simulated demo incident trigger/reset.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite (hash routing, GitHub Pages friendly) |
| Backend | Python 3.12, FastAPI, Uvicorn |
| Database | SQLite by default, PostgreSQL optional |
| Monitoring | Prometheus, Grafana, Loki, node-exporter, cAdvisor (optional profile) |
| AI | Ollama (optional, local only) with rule-based fallback |
| Containers / orchestration | Docker, Docker Compose, Kubernetes (Minikube manifests) |
| CI/CD | GitHub Actions (CI + GitHub Pages deploy), Render Blueprint (free tier) |

## Architecture

```mermaid
flowchart LR
    U[Browser] --> FE[React + Vite frontend<br/>GitHub Pages / nginx]
    FE -->|REST /api/*| BE[FastAPI backend :8000]
    BE --> DB[(SQLite default<br/>PostgreSQL optional)]
    BE --> RB[Rule-based analysis<br/>default fallback]
    BE -.->|optional, local only| OL[Ollama]
    BE -->|/metrics| PR[Prometheus]
    PR --> GR[Grafana]
    NE[node-exporter] --> PR
    CA[cAdvisor] --> PR
    LO[Loki] --> GR
    BE -.->|optional| K8S[Kubernetes API]
```

Details: [docs/architecture.md](docs/architecture.md).

## Quick start

Docker (frontend :8080, backend :8000, SQLite — nothing else needed):

```bash
docker compose up --build
```

Optional profiles: `--profile full` (PostgreSQL), `--profile monitoring`
(Prometheus/Grafana/Loki/exporters), `--profile ai` (Ollama).

Local development:

```bash
scripts/run-backend.sh    # FastAPI on http://localhost:8000
scripts/run-frontend.sh   # Vite on http://localhost:5173
```

Full guide: [docs/setup.md](docs/setup.md). Configuration: copy
`.env.example` to `.env`.

## Screenshots

_Screenshots to be added._ (No binary assets are committed yet; capture the
dashboard, incidents, and AI analysis views from a running instance and add
them here.)

## API summary

REST under `/api/*` (health, metrics, anomalies, logs, incidents, alerts,
services, AI analysis, Kubernetes, analytics, reports, demo), Prometheus
metrics at `/metrics`, Swagger UI at `/docs`.
Full table: [docs/api.md](docs/api.md).

## Testing

```bash
cd backend && pytest -q && ruff check .
cd frontend && npm test && npm run build
```

CI (`.github/workflows/ci.yml`) runs backend lint/tests, frontend
test/build, Compose config validation, and Docker image builds on every
push and pull request, using free GitHub-hosted runners only.

## Deployment

- Frontend: GitHub Pages via `.github/workflows/pages.yml`
  (enable Settings → Pages → Source: GitHub Actions once).
- Backend (optional): free Render web service via `render.yaml` — you create
  your own free account; nothing here bills you.
- Or self-host everything with Docker Compose / Minikube.

Step-by-step: [docs/deployment.md](docs/deployment.md).

## Ollama activation (optional, local only)

```bash
docker compose --profile ai up -d
docker compose exec ollama ollama pull llama3.1   # manual; never auto-downloaded
```

Without Ollama, AI analysis automatically uses rule-based mode. No paid AI
service is ever required.

## Known limitations

- **Free-tier cold starts:** a free hosted backend sleeps when idle; the
  first request can take ~30–60s.
- **Simulated demo data:** demo mode and the demo trigger use simulated
  data, labelled as such in the UI; it is not real telemetry.
- **Ephemeral SQLite on free hosting:** data resets on redeploy/restart
  unless you attach your own free PostgreSQL via `DATABASE_URL`.
- **No paid services:** by design — no billing, no required signups beyond
  your own free GitHub/Render accounts if you choose to deploy.
- Kubernetes and Ollama features need your own local cluster/model.

## License

[MIT](LICENSE) © Honeyyy17
