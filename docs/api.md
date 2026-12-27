# API reference

Base URL (local): `http://localhost:8000`. Interactive docs (Swagger UI) are
served by the backend itself at `/docs`; the OpenAPI schema is the source of
truth if this table and the running service ever disagree.

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Health/status check (used by probes and Render) |
| GET | `/api/metrics` | Current metric snapshot |
| GET | `/api/metrics/history?range=` | Metric history for a time range |
| GET | `/api/anomalies` | Detected anomalies |
| GET | `/api/logs` | List/search logs |
| POST | `/api/logs/upload` | Upload a log file for analysis |
| GET | `/api/incidents` | List incidents |
| GET | `/api/incidents/{id}` | Incident detail |
| PATCH | `/api/incidents/{id}/status` | Update incident status |
| GET | `/api/alerts` | List alerts |
| POST | `/api/alerts/{id}/acknowledge` | Acknowledge an alert |
| POST | `/api/alerts/{id}/resolve` | Resolve an alert |
| GET | `/api/services` | List registered services |
| POST | `/api/services` | Register a service |
| GET | `/api/services/{id}/health` | Check a service's health |
| POST | `/api/ai/analyze` | AI/rule-based analysis of an incident or logs |
| GET | `/api/kubernetes/cluster` | Kubernetes cluster summary |
| GET | `/api/kubernetes/pods` | Kubernetes pods |
| GET | `/api/analytics/summary` | Analytics summary |
| GET | `/api/reports/export?format=csv|pdf` | Export a report (CSV or PDF) |
| POST | `/api/demo/trigger` | Trigger a simulated demo incident |
| POST | `/api/demo/reset` | Reset demo data |
| GET | `/metrics` | Prometheus exposition format |
| GET | `/docs` | Swagger UI (OpenAPI) |

Notes:

- Demo endpoints (`/api/demo/*`) manipulate clearly-labelled simulated data.
- `/api/ai/analyze` uses a local Ollama model only when one is reachable;
  otherwise it returns rule-based analysis. No paid AI API is involved.
- Kubernetes endpoints return simulated data unless
  `KUBERNETES_ENABLED=true` and a real cluster is reachable.
