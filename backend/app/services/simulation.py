"""Deterministic-ish demo metric simulation (labelled demo everywhere it surfaces).

Values are a smooth function of time plus per-minute seeded jitter, so the
dashboard moves realistically without any external data source or cost.
"""
import math
import random
import time
from datetime import UTC, datetime, timedelta

START_TIME = time.time()

RANGES = {"5m": (5 * 60, 30), "15m": (15 * 60, 60), "1h": (3600, 60), "24h": (86400, 300)}


def _point(ts: float) -> dict:
    rng = random.Random(int(ts // 30))  # stable within each 30s bucket
    wave = math.sin(ts / 600) * 12 + math.sin(ts / 97) * 5
    cpu = min(97.0, max(4.0, 42 + wave + rng.uniform(-6, 6)))
    memory = min(96.0, max(10.0, 58 + math.sin(ts / 1800) * 10 + rng.uniform(-3, 3)))
    disk = min(94.0, max(20.0, 63 + math.sin(ts / 86400) * 2 + rng.uniform(-0.5, 0.5)))
    error_rate = round(max(0.0, 0.6 + (cpu - 60) / 40 + rng.uniform(-0.3, 0.6)), 2)
    return {
        "timestamp": datetime.fromtimestamp(ts, UTC).isoformat().replace("+00:00", "Z"),
        "cpu": round(cpu, 1), "memory": round(memory, 1), "disk": round(disk, 1),
        "network_in": round(max(1.0, 85 + wave * 2 + rng.uniform(-15, 15)), 1),   # Mbps
        "network_out": round(max(1.0, 64 + wave * 1.5 + rng.uniform(-12, 12)), 1),  # Mbps
        "response_time_ms": round(max(35.0, 140 + max(0.0, cpu - 55) * 6 + rng.uniform(-25, 35)), 1),
        "error_rate": error_rate,
        "request_count": int(max(50, 820 + wave * 18 + rng.uniform(-90, 90))),
    }


def current_metrics(services_total: int = 0, services_healthy: int = 0) -> dict:
    p = _point(time.time())
    penalty = (max(0, p["cpu"] - 75) * 0.8 + max(0, p["memory"] - 80) * 0.7
               + p["error_rate"] * 4 + max(0, p["response_time_ms"] - 300) / 25)
    if services_total:
        penalty += (1 - services_healthy / services_total) * 25
    return {
        **p,
        "uptime_seconds": int(time.time() - START_TIME),
        "services_total": services_total,
        "services_healthy": services_healthy,
        "health_score": round(max(0.0, min(100.0, 100 - penalty)), 1),
        "demo": True,
    }


def metrics_history(range_key: str) -> dict:
    seconds, step = RANGES.get(range_key, RANGES["15m"])
    now = datetime.now(UTC)
    points = [
        _point((now - timedelta(seconds=seconds - i * step)).timestamp())
        for i in range(seconds // step + 1)
    ]
    return {"range": range_key if range_key in RANGES else "15m", "points": points}
