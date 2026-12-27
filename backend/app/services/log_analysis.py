"""Rule-based log classification with remediation suggestions (no external AI needed)."""
import re
from collections import Counter

CATEGORIES: dict[str, tuple[list[str], str]] = {
    "database_connection": (
        ["database", "postgres", "mysql", "connection refused", "too many connections",
         "deadlock", "sqlstate", "db connection", "connection pool"],
        "Check DB health/connection-pool limits, verify credentials and network path, "
        "consider pool sizing or read replicas."),
    "timeout": (
        ["timeout", "timed out", "deadline exceeded", "gateway timeout", "504"],
        "Profile the slow dependency, add/raise timeouts carefully, add retries with "
        "backoff and circuit breaking."),
    "authentication": (
        ["unauthorized", "401", "403", "authentication failed", "invalid token",
         "permission denied", "forbidden", "login failed"],
        "Verify credentials/tokens and expiry, check IAM/role permissions, audit for "
        "brute-force attempts."),
    "memory": (
        ["out of memory", "oom", "memory limit", "heap", "killed process", "memoryerror"],
        "Raise memory limits, profile for leaks, check for unbounded caches/queues."),
    "network": (
        ["dns", "connection reset", "network unreachable", "broken pipe", "econnreset",
         "no route to host", "ssl", "certificate"],
        "Check DNS, routing, firewall/security-groups and TLS certificate validity."),
    "application_exception": (
        ["exception", "traceback", "nullpointer", "typeerror", "valueerror", "500",
         "internal server error", "unhandled"],
        "Inspect the stack trace, reproduce locally, add a regression test and guard the "
        "failing code path."),
}

LEVEL_RE = re.compile(r"\b(CRITICAL|FATAL|ERROR|WARN(?:ING)?|INFO|DEBUG)\b", re.I)
SERVICE_RE = re.compile(r"\[([a-z0-9][a-z0-9\-_]*)\]", re.I)


def classify_log(message: str) -> tuple[str, str]:
    """Return (category, remediation). Falls back to 'other'."""
    text = message.lower()
    for category, (keywords, remediation) in CATEGORIES.items():
        if any(k in text for k in keywords):
            return category, remediation
    return "other", "Review the log line in context; correlate with metrics and recent deploys."


def parse_log_line(line: str, default_service: str = "uploaded") -> dict:
    level_match = LEVEL_RE.search(line)
    raw = level_match.group(1).upper() if level_match else "INFO"
    level = {"FATAL": "CRITICAL", "WARN": "WARNING", "DEBUG": "INFO"}.get(raw, raw)
    svc = SERVICE_RE.search(line)
    return {"level": level, "service": svc.group(1) if svc else default_service,
            "message": line.strip()[:2000]}


def analyze_logs(lines: list[str]) -> dict:
    categories: Counter = Counter()
    levels: Counter = Counter()
    for line in lines:
        if not line.strip():
            continue
        category, _ = classify_log(line)
        categories[category] += 1
        levels[parse_log_line(line)["level"]] += 1
    total = sum(categories.values())
    top = categories.most_common(1)
    summary = (
        f"Analyzed {total} log lines. "
        + (f"Most common issue category: {top[0][0]} ({top[0][1]} lines). " if top else "")
        + f"Errors/critical: {levels.get('ERROR', 0) + levels.get('CRITICAL', 0)}."
    )
    recommendations = [
        {"category": c, "count": n, "suggestion": CATEGORIES.get(c, ("", "Review in context."))[1]}
        for c, n in categories.most_common() if c != "other"
    ]
    return {"summary": summary, "categories": dict(categories),
            "levels": dict(levels), "recommendations": recommendations}
