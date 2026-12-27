"""Demo scenario triggers: create a linked anomaly + alert + incident + log."""
import json

from sqlalchemy.orm import Session

from app.core.utils import iso, utcnow
from app.models.models import Alert, Anomaly, Incident, LogEntry

SCENARIOS = {
    "cpu_spike": dict(metric="cpu", service="payment-service", value=96.2, expected=54.0,
                      z=5.1, threshold=85.0, severity="P1",
                      title="CPU spike on payment-service",
                      log="ERROR [payment-service] CPU saturation: run queue growing, requests timing out"),
    "memory_pressure": dict(metric="memory", service="order-service", value=94.5, expected=61.0,
                            z=4.2, threshold=85.0, severity="P2",
                            title="Memory pressure on order-service",
                            log="CRITICAL [order-service] Out of memory: heap exhausted, OOM killer invoked"),
    "error_storm": dict(metric="error_rate", service="api-gateway", value=18.4, expected=0.7,
                        z=6.3, threshold=5.0, severity="P1",
                        title="Error storm on api-gateway",
                        log="ERROR [api-gateway] Upstream 500 internal server error rate surging"),
    "latency_spike": dict(metric="response_time_ms", service="search-service", value=1840.0,
                          expected=210.0, z=4.8, threshold=500.0, severity="P2",
                          title="Latency spike on search-service",
                          log="WARNING [search-service] Query timeout: p95 latency 1840ms"),
}


def trigger_scenario(db: Session, scenario: str) -> dict:
    cfg = SCENARIOS[scenario]
    now = utcnow()
    anomaly = Anomaly(metric=cfg["metric"], service=cfg["service"], value=cfg["value"],
                      expected=cfg["expected"], z_score=cfg["z"], severity="critical",
                      detected_at=now,
                      description=f"Demo scenario '{scenario}': {cfg['metric']} anomaly detected")
    alert = Alert(title=cfg["title"], severity="critical", service=cfg["service"],
                  metric=cfg["metric"], value=cfg["value"], threshold=cfg["threshold"],
                  status="Active", created_at=now)
    incident = Incident(
        title=cfg["title"], severity=cfg["severity"], service=cfg["service"], status="Open",
        description=f"Auto-created by demo scenario '{scenario}'.",
        detected_at=now,
        timeline=json.dumps([{"timestamp": iso(now), "event": "Detected",
                              "note": f"Demo scenario {scenario}"}]))
    db.add_all([anomaly, alert, incident,
                LogEntry(timestamp=now, level="ERROR", service=cfg["service"], message=cfg["log"])])
    db.commit()
    for obj in (anomaly, alert, incident):
        db.refresh(obj)
    return {"anomaly": anomaly.to_dict(), "alert": alert.to_dict(),
            "incident": incident.to_dict()}
