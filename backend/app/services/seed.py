"""Seeded demo data (clearly demo; resettable via POST /api/demo/reset)."""
import json
import random
from datetime import timedelta

from sqlalchemy.orm import Session

from app.core.utils import iso, utcnow
from app.models.models import Alert, Anomaly, Incident, LogEntry, Service

SERVICES = [
    ("api-gateway", "healthy", 96, 99.95), ("auth-service", "healthy", 74, 99.9),
    ("payment-service", "degraded", 486, 98.7), ("order-service", "healthy", 132, 99.8),
    ("notification-service", "healthy", 88, 99.6), ("search-service", "healthy", 167, 99.4),
]

LOG_TEMPLATES = [
    ("INFO", "api-gateway", "GET /api/orders 200 in 84ms"),
    ("INFO", "auth-service", "User login succeeded"),
    ("INFO", "order-service", "Order created and queued for fulfilment"),
    ("WARNING", "payment-service", "Payment gateway response slow: 2400ms"),
    ("ERROR", "payment-service", "Database connection pool exhausted: too many connections"),
    ("ERROR", "search-service", "Elasticsearch query timeout after 5000ms"),
    ("WARNING", "api-gateway", "Rate limit approaching for client tier=free"),
    ("ERROR", "auth-service", "Authentication failed: invalid token signature"),
    ("CRITICAL", "payment-service", "Out of memory: worker killed process (OOM)"),
    ("INFO", "notification-service", "Email batch dispatched to 120 recipients"),
    ("WARNING", "order-service", "Retry 2/3 for inventory service connection reset"),
    ("ERROR", "api-gateway", "Upstream 504 gateway timeout from payment-service"),
]


def _timeline(*events: tuple) -> str:
    return json.dumps([{"timestamp": iso(ts), "event": ev, "note": note}
                       for ts, ev, note in events])


def seed_demo_data(db: Session) -> None:
    now = utcnow()
    rng = random.Random(42)
    for name, status, rt, avail in SERVICES:
        db.add(Service(name=name, url=f"https://{name}.demo.cloudops.example/health",
                       status=status, response_time_ms=float(rt), availability=avail,
                       last_checked=now - timedelta(minutes=rng.randint(1, 9)),
                       failure_history=json.dumps(
                           [{"timestamp": iso(now - timedelta(hours=5)),
                             "error": "HTTP 503"}] if status != "healthy" else []),
                       is_demo=True))
    for i in range(60):
        level, svc, msg = LOG_TEMPLATES[i % len(LOG_TEMPLATES)]
        db.add(LogEntry(timestamp=now - timedelta(minutes=i * 7), level=level, service=svc,
                        message=msg,
                        stack_trace=("Traceback (most recent call last):\n"
                                     "  File \"app/worker.py\", line 88, in process\n"
                                     "MemoryError: unable to allocate buffer")
                        if level == "CRITICAL" else None))
    incidents = [
        ("Payment service high latency", "p95 latency above 2s on checkout path.",
         "P1", "payment-service", "Investigating", 95, None,
         "DB connection pool exhaustion under load.",
         "Raise pool size, add read replica, cache hot queries."),
        ("Database connection errors", "Intermittent connection refused from order-service.",
         "P2", "order-service", "Open", 40, None, None, None),
        ("Auth token validation failures", "Spike in 401s after key rotation.",
         "P2", "auth-service", "Resolved", 1500, 1320,
         "Stale signing key cached on two instances.", "Flush key cache; shorten TTL."),
        ("Search timeouts", "Search queries timing out at peak.",
         "P3", "search-service", "Resolved", 2900, 2600,
         "Unbounded wildcard query.", "Cap query complexity; add timeout budget."),
        ("Notification backlog", "Email queue depth growing.",
         "P4", "notification-service", "Open", 25, None, None, None),
        ("API gateway 504s", "Gateway timeouts correlating with payment latency.",
         "P1", "api-gateway", "Investigating", 80, None, None, None),
    ]
    for title, desc, sev, svc, status, mins_ago, resolved_mins, cause, fix in incidents:
        detected = now - timedelta(minutes=mins_ago)
        events = [(detected, "Detected", "Alert fired / anomaly detected")]
        if status in {"Investigating", "Resolved"}:
            events.append((detected + timedelta(minutes=10), "Investigating", "On-call engaged"))
        if status == "Resolved" and resolved_mins:
            events.append((now - timedelta(minutes=resolved_mins), "Resolved", fix or ""))
        db.add(Incident(title=title, description=desc, severity=sev, service=svc, status=status,
                        detected_at=detected,
                        resolved_at=now - timedelta(minutes=resolved_mins) if resolved_mins else None,
                        root_cause=cause, recommended_solution=fix,
                        timeline=_timeline(*events)))
    alerts = [
        ("High CPU on payment-service", "critical", "payment-service", "cpu", 92.4, 85.0, "Active", 18),
        ("Memory above 85% on worker", "warning", "order-service", "memory", 87.1, 85.0, "Acknowledged", 55),
        ("Error rate spike api-gateway", "critical", "api-gateway", "error_rate", 6.8, 5.0, "Active", 12),
        ("Disk usage 78%", "warning", "search-service", "disk", 78.0, 75.0, "Resolved", 400),
        ("Latency p95 above 500ms", "warning", "payment-service",
         "response_time_ms", 812.0, 500.0, "Active", 30),
    ]
    for title, sev, svc, metric, value, thr, status, mins in alerts:
        created = now - timedelta(minutes=mins)
        db.add(Alert(title=title, severity=sev, service=svc, metric=metric, value=value,
                     threshold=thr, status=status, created_at=created,
                     acknowledged_at=created + timedelta(minutes=5) if status != "Active" else None,
                     resolved_at=created + timedelta(minutes=60) if status == "Resolved" else None))
    anomalies = [
        ("cpu", "payment-service", 92.4, 54.0, 4.6, "critical", "CPU far above moving-average baseline"),
        ("memory", "order-service", 87.1, 61.0, 3.1, "warning", "Memory climbing steadily above baseline"),
        ("error_rate", "api-gateway", 6.8, 0.7, 5.2, "critical", "Error rate z-score breach"),
        ("response_time_ms", "payment-service", 812.0, 210.0, 3.8, "warning", "Latency anomaly vs baseline"),
        ("network_in", "search-service", 240.0, 95.0, 2.7, "warning", "Inbound traffic surge"),
    ]
    for i, (metric, svc, value, expected, z, sev, desc) in enumerate(anomalies):
        db.add(Anomaly(metric=metric, service=svc, value=value, expected=expected, z_score=z,
                       severity=sev, detected_at=now - timedelta(minutes=10 + i * 13),
                       description=desc))
    db.commit()


def seed_if_empty(db: Session) -> None:
    if db.query(Service).count() == 0:
        seed_demo_data(db)


def reset_demo_data(db: Session) -> None:
    for model in (Anomaly, Alert, Incident, LogEntry, Service):
        db.query(model).delete()
    db.commit()
    seed_demo_data(db)
