"""Safe service health checks (SSRF-validated, timed out, no redirects)."""
import json
import random
import time

import httpx

from app.core.config import get_settings
from app.core.security import validate_healthcheck_url
from app.core.utils import iso, utcnow


async def check_service(service) -> dict:
    """Perform (or, for seeded demo services, simulate) a health check and persist it."""
    now = utcnow()
    if service.is_demo:
        rng = random.Random(service.id * 1000 + int(now.timestamp() // 60))
        degraded = service.status in {"degraded", "down"}
        service.response_time_ms = round(rng.uniform(320, 620) if degraded else rng.uniform(45, 220), 1)
        service.status = "degraded" if degraded else "healthy"
        service.last_checked = now
        return {"id": service.id, "name": service.name, "status": service.status,
                "response_time_ms": service.response_time_ms,
                "last_checked": iso(now), "demo": True}

    validate_healthcheck_url(service.url, get_settings().allow_private_healthchecks)
    start = time.perf_counter()
    try:
        async with httpx.AsyncClient(timeout=5.0, follow_redirects=False) as client:
            resp = await client.get(service.url)
        elapsed = round((time.perf_counter() - start) * 1000, 1)
        ok = resp.status_code < 400
        service.status = "healthy" if ok else "down"
        service.response_time_ms = elapsed
        detail = f"HTTP {resp.status_code}"
    except httpx.HTTPError as exc:
        elapsed = round((time.perf_counter() - start) * 1000, 1)
        ok, service.status, service.response_time_ms = False, "down", elapsed
        detail = str(exc)[:200]
    history = json.loads(service.failure_history or "[]")
    if not ok:
        history.append({"timestamp": iso(now), "error": detail})
        service.failure_history = json.dumps(history[-20:])
    # Simple availability: healthy checks implied by capped failure history is
    # not tracked historically; nudge toward observed result.
    service.availability = round(min(100.0, max(0.0,
        (service.availability or 100.0) * 0.95 + (100.0 if ok else 0.0) * 0.05)), 2)
    service.last_checked = now
    return {"id": service.id, "name": service.name, "status": service.status,
            "response_time_ms": service.response_time_ms, "last_checked": iso(now),
            "demo": False, "detail": detail}
