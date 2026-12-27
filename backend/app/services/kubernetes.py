"""Kubernetes view. Sample/demo data by default (labelled demo:true).

A real read-only client is attempted only when KUBERNETES_ENABLED=true and
the optional `kubernetes` package + cluster config are present; any failure
falls back to the labelled sample data.
"""
from app.core.config import get_settings
from app.core.logging_config import logger

PODS = [
    {"name": "api-gateway-7d9f8c6b5-x2k4p", "namespace": "production", "node": "node-1",
     "status": "Running", "restarts": 0, "cpu": 38.0, "memory": 52.0, "deployment": "api-gateway"},
    {"name": "auth-service-5c7b9d4f8-m9q2r", "namespace": "production", "node": "node-1",
     "status": "Running", "restarts": 1, "cpu": 22.0, "memory": 41.0, "deployment": "auth-service"},
    {"name": "payment-service-6f8c5d7b9-t3w8n", "namespace": "production", "node": "node-2",
     "status": "CrashLoopBackOff", "restarts": 14, "cpu": 12.0, "memory": 88.0,
     "deployment": "payment-service"},
    {"name": "worker-queue-4b6d8f5c7-j5h3k", "namespace": "production", "node": "node-2",
     "status": "Running", "restarts": 0, "cpu": 61.0, "memory": 67.0, "deployment": "worker-queue"},
    {"name": "image-processor-8a7c6e5d4-p7s9v", "namespace": "production", "node": "node-3",
     "status": "ImagePullBackOff", "restarts": 0, "cpu": 0.0, "memory": 0.0,
     "deployment": "image-processor"},
    {"name": "analytics-etl-3d5f7b9c1-z4x6m", "namespace": "data", "node": "node-3",
     "status": "Pending", "restarts": 0, "cpu": 0.0, "memory": 0.0, "deployment": "analytics-etl"},
    {"name": "cache-redis-0", "namespace": "production", "node": "node-1",
     "status": "Running", "restarts": 0, "cpu": 18.0, "memory": 45.0, "deployment": "cache-redis"},
    {"name": "frontend-web-9e8d7c6b5-q1w2e", "namespace": "production", "node": "node-2",
     "status": "Running", "restarts": 0, "cpu": 27.0, "memory": 36.0, "deployment": "frontend-web"},
]

NODES = [
    {"name": "node-1", "status": "Ready", "cpu": 54.0, "memory": 63.0, "pods": 3},
    {"name": "node-2", "status": "Ready", "cpu": 71.0, "memory": 78.0, "pods": 3},
    {"name": "node-3", "status": "Ready", "cpu": 33.0, "memory": 49.0, "pods": 2},
]


def _real_pods() -> list[dict] | None:
    if not get_settings().kubernetes_enabled:
        return None
    try:
        from kubernetes import client, config  # optional dep, guarded import

        try:
            config.load_incluster_config()
        except Exception:
            config.load_kube_config()
        pods = client.CoreV1Api().list_pod_for_all_namespaces(timeout_seconds=5).items
        return [{
            "name": p.metadata.name, "namespace": p.metadata.namespace,
            "node": p.spec.node_name or "", "status": p.status.phase or "Unknown",
            "restarts": sum((c.restart_count or 0) for c in (p.status.container_statuses or [])),
            "cpu": 0.0, "memory": 0.0,
            "deployment": (p.metadata.labels or {}).get("app", ""),
        } for p in pods]
    except Exception as exc:
        logger.warning("Kubernetes client unavailable (%s); serving demo sample", exc)
        return None


def list_pods() -> dict:
    real = _real_pods()
    items = real if real is not None else [dict(p) for p in PODS]
    return {"items": items, "total": len(items), "demo": real is None}


def cluster_overview() -> dict:
    pods = list_pods()
    unhealthy = sum(1 for p in pods["items"] if p["status"] != "Running")
    return {
        "demo": pods["demo"],
        "cluster": {"name": "cloudops-demo-cluster", "status": "Healthy", "version": "v1.30.0"},
        "nodes": [dict(n) for n in NODES],
        "summary": {
            "nodes": len(NODES), "pods": pods["total"],
            "deployments": len({p["deployment"] for p in pods["items"]}),
            "unhealthy_pods": unhealthy,
        },
    }
