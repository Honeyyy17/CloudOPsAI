# Architecture

CloudOps AI is a zero-cost cloud monitoring and incident-management platform.
No paid service, signup, or billing is required at any layer; every optional
integration degrades gracefully to a local/simulated equivalent.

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

## Modules

| Module | Responsibility |
|---|---|
| Dashboard | Fleet health, key metrics, recent incidents/alerts at a glance |
| Metrics | CPU/memory/disk/network series, history by time range |
| Anomaly detection | Statistical/rule-based detection over metric series |
| Logs | Log browsing, search, and file upload for analysis |
| Incidents | Incident lifecycle: open, investigate, resolve |
| Alerts | Alert rules/state with acknowledge and resolve actions |
| Services | Service registry with per-service health checks |
| AI analysis | Incident/log analysis via optional local Ollama, rule-based fallback |
| Kubernetes | Cluster/pod views from a real cluster when enabled, simulated otherwise |
| Analytics & reports | Summaries and CSV/PDF export |
| Demo mode | One-click simulated incident trigger/reset, clearly labelled |

## Data flow

1. The frontend (hash-routed SPA) calls the backend REST API under `/api/*`.
2. The backend persists state in SQLite by default (PostgreSQL via
   `DATABASE_URL`), generates/ingests metrics and logs, runs anomaly
   detection, and raises alerts/incidents.
3. Prometheus scrapes the backend's `/metrics` endpoint (plus node-exporter
   and cAdvisor in the monitoring profile); Grafana visualises Prometheus
   and Loki data.
4. AI analysis requests go to a local Ollama instance only if one is
   reachable; otherwise deterministic rule-based analysis answers.

## Demo vs real

- **Demo/simulated data is always labelled as simulated in the UI.** With no
  backend configured (`VITE_API_URL` empty), the frontend runs standalone in
  demo mode.
- Real data paths: your own backend, your own PostgreSQL, your own
  Kubernetes cluster (`KUBERNETES_ENABLED=true`), your own Ollama.
- Nothing phones home; there are no paid APIs or telemetry services.
