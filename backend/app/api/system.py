"""Health, metrics, anomalies, analytics, Prometheus exposition."""
from collections import Counter
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models.models import Anomaly, Incident, Service
from app.services import simulation
from app.services.ai_analyst import ollama_available

router = APIRouter(tags=["system"])


@router.get("/api/health")
async def health():
    return {"status": "ok", "mode": "demo", "version": get_settings().version,
            "timestamp": datetime.now(UTC).isoformat().replace("+00:00", "Z"),
            "ollama_available": await ollama_available()}


def _service_counts(db: Session) -> tuple[int, int]:
    services = db.query(Service).all()
    return len(services), sum(1 for s in services if s.status == "healthy")


@router.get("/api/metrics")
def metrics(db: Session = Depends(get_db)):
    total, healthy = _service_counts(db)
    return simulation.current_metrics(total, healthy)


@router.get("/api/metrics/history")
def metrics_history(range_: str = Query("15m", alias="range", pattern="^(5m|15m|1h|24h)$")):
    return simulation.metrics_history(range_)


@router.get("/api/anomalies")
def anomalies(limit: int = Query(50, ge=1, le=200), db: Session = Depends(get_db)):
    rows = db.query(Anomaly).order_by(Anomaly.detected_at.desc()).limit(limit).all()
    return {"items": [r.to_dict() for r in rows], "total": db.query(Anomaly).count()}


@router.get("/api/analytics/summary")
def analytics_summary(db: Session = Depends(get_db)):
    incidents = db.query(Incident).all()
    resolved = [i for i in incidents if i.status == "Resolved" and i.resolved_at]
    resolution_mins = [(i.resolved_at - i.detected_at).total_seconds() / 60 for i in resolved]
    services = db.query(Service).all()
    return {
        "total_incidents": len(incidents),
        "open_incidents": sum(1 for i in incidents if i.status != "Resolved"),
        "resolved_incidents": len(resolved),
        "critical_incidents": sum(1 for i in incidents if i.severity == "P1"),
        "avg_response_time_ms": round(
            sum(s.response_time_ms or 0 for s in services) / len(services), 1) if services else 0.0,
        "avg_resolution_time_minutes": round(
            sum(resolution_mins) / len(resolution_mins), 1) if resolution_mins else 0.0,
        "service_availability": round(
            sum(s.availability or 0 for s in services) / len(services), 2) if services else 0.0,
        "anomaly_count": db.query(Anomaly).count(),
        "incidents_by_severity": dict(Counter(i.severity for i in incidents)),
        "incidents_by_status": dict(Counter(i.status for i in incidents)),
    }


@router.get("/metrics", response_class=PlainTextResponse)
def prometheus_metrics(request: Request, db: Session = Depends(get_db)):
    total, healthy = _service_counts(db)
    m = simulation.current_metrics(total, healthy)
    count = getattr(request.app.state, "request_count", 0)
    lines = [
        "# HELP cloudops_app_info Application info",
        "# TYPE cloudops_app_info gauge",
        f'cloudops_app_info{{version="{get_settings().version}",mode="demo"}} 1',
        "# HELP cloudops_http_requests_total Total HTTP requests",
        "# TYPE cloudops_http_requests_total counter",
        f"cloudops_http_requests_total {count}",
        "# HELP cloudops_cpu_percent Simulated CPU utilisation percent",
        "# TYPE cloudops_cpu_percent gauge",
        f"cloudops_cpu_percent {m['cpu']}",
        "# HELP cloudops_memory_percent Simulated memory utilisation percent",
        "# TYPE cloudops_memory_percent gauge",
        f"cloudops_memory_percent {m['memory']}",
        "# HELP cloudops_health_score Overall health score 0-100",
        "# TYPE cloudops_health_score gauge",
        f"cloudops_health_score {m['health_score']}",
        f"cloudops_services_total {total}",
        f"cloudops_services_healthy {healthy}",
    ]
    return PlainTextResponse("\n".join(lines) + "\n",
                             media_type="text/plain; version=0.0.4; charset=utf-8")
