"""AI incident analyst.

Default: clearly-labelled rule-based analysis (zero cost, no fake AI).
Optional: a local Ollama instance, only when OLLAMA_BASE_URL is configured.
If Ollama is unreachable / returns unusable output, we fall back to
rule-based and say so in `mode`.
"""
import json
from collections import Counter

import httpx

from app.core.config import get_settings
from app.core.logging_config import logger
from app.services.log_analysis import CATEGORIES, classify_log

ROOT_CAUSES = {
    "database_connection": "Database connectivity/pool exhaustion is the likely cause.",
    "timeout": "A downstream dependency is responding too slowly, causing timeouts.",
    "authentication": "Authentication/authorization failures (expired or invalid credentials).",
    "memory": "Memory pressure / possible leak causing OOM or GC thrashing.",
    "network": "Network-layer failure (DNS, routing, firewall or TLS).",
    "application_exception": "Unhandled application exception in the request path.",
    "other": "No dominant known error pattern; correlate with metrics and recent changes.",
}


def rule_based_analysis(*, incident=None, logs: list[str] | None = None,
                        context: str | None = None) -> dict:
    lines = list(logs or [])
    if incident is not None:
        lines.append(f"{incident.title} {incident.description or ''}")
    if context:
        lines.append(context)
    categories = Counter(classify_log(line)[0] for line in lines if line.strip())
    top = categories.most_common(1)[0][0] if categories else "other"
    service = getattr(incident, "service", None) or "unknown"
    evidence = [line.strip()[:300] for line in lines if line.strip()][:5]
    if incident is not None:
        evidence.insert(0, f"Incident #{incident.id}: {incident.title} "
                           f"({incident.severity}, {incident.status}) on {incident.service}")
    actions = []
    if top in CATEGORIES:
        actions.append(CATEGORIES[top][1])
    actions += ["Check dashboards for the affected service (CPU, memory, error rate, latency).",
                "Correlate with recent deployments/config changes and roll back if needed.",
                "Update the incident timeline and notify stakeholders per severity policy."]
    return {
        "mode": "rule-based",
        "summary": (f"Rule-based analysis: dominant signal is '{top}' "
                    f"({categories.get(top, 0)} matching lines) affecting {service}."),
        "what_happened": evidence[0] if evidence else "No incident or log evidence was provided.",
        "affected_service": service,
        "evidence": evidence,
        "probable_root_cause": ROOT_CAUSES[top],
        "impact": ("User-facing errors/latency likely while the condition persists."
                   if top != "other" else "Impact unclear from provided evidence."),
        "recommended_actions": actions,
        "prevention": ["Add alerting on the failing metric with sane thresholds.",
                       "Add automated tests / health checks covering this failure mode.",
                       "Document a runbook entry for this incident type."],
    }


async def ollama_available() -> bool:
    settings = get_settings()
    if not settings.ollama_base_url:
        return False
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            resp = await client.get(f"{settings.ollama_base_url}/api/tags")
            return resp.status_code == 200
    except httpx.HTTPError:
        return False


async def analyze(*, incident=None, logs=None, context=None) -> dict:
    settings = get_settings()
    fallback = rule_based_analysis(incident=incident, logs=logs, context=context)
    if not settings.ollama_base_url:
        return fallback
    prompt = (
        "You are an SRE incident analyst. Reply with ONLY a JSON object with keys: "
        "summary, what_happened, affected_service, evidence (array of strings), "
        "probable_root_cause, impact, recommended_actions (array), prevention (array).\n"
        f"Incident: {incident.to_dict() if incident is not None else None}\n"
        f"Logs: {(logs or [])[:50]}\nContext: {context or ''}"
    )
    try:
        async with httpx.AsyncClient(timeout=settings.ollama_timeout_seconds) as client:
            resp = await client.post(
                f"{settings.ollama_base_url}/api/generate",
                json={"model": settings.ollama_model, "prompt": prompt,
                      "stream": False, "format": "json"},
            )
            resp.raise_for_status()
            parsed = json.loads(resp.json().get("response", ""))
        required = {"summary", "what_happened", "affected_service", "evidence",
                    "probable_root_cause", "impact", "recommended_actions", "prevention"}
        if not required.issubset(parsed):
            raise ValueError("Ollama response missing required keys")
        return {"mode": "ollama", **{k: parsed[k] for k in required}}
    except Exception as exc:  # never fake AI output: fall back and label it
        logger.warning("Ollama analysis failed (%s); using rule-based fallback", exc)
        return fallback
