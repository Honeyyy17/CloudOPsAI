def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok" and body["mode"] == "demo"
    assert body["ollama_available"] is False  # no Ollama configured in tests
    assert body["version"] and body["timestamp"]


def test_metrics_and_history(client):
    m = client.get("/api/metrics").json()
    for key in ["timestamp", "cpu", "memory", "disk", "network_in", "network_out",
                "response_time_ms", "request_count", "error_rate", "uptime_seconds",
                "services_total", "services_healthy", "health_score"]:
        assert key in m
    assert m["demo"] is True and 0 <= m["cpu"] <= 100 and m["services_total"] >= 1
    for rng in ["5m", "15m", "1h", "24h"]:
        h = client.get("/api/metrics/history", params={"range": rng}).json()
        assert h["range"] == rng and len(h["points"]) > 5
        assert {"timestamp", "cpu", "memory", "disk", "network_in", "network_out",
                "response_time_ms", "error_rate", "request_count"} <= set(h["points"][0])
    assert client.get("/api/metrics/history", params={"range": "bogus"}).status_code == 422


def test_anomalies_seeded(client):
    body = client.get("/api/anomalies").json()
    assert body["total"] >= 1
    item = body["items"][0]
    assert {"id", "metric", "service", "value", "expected", "z_score",
            "severity", "detected_at", "description"} <= set(item)


def test_incidents_create_and_status_flow(client):
    created = client.post("/api/incidents", json={
        "title": "Test incident", "description": "d", "severity": "P2",
        "service": "api-gateway"})
    assert created.status_code == 201
    inc = created.json()
    assert inc["status"] == "Open" and inc["resolved_at"] is None and inc["timeline"]
    assert client.get(f"/api/incidents/{inc['id']}").json()["title"] == "Test incident"
    patched = client.patch(f"/api/incidents/{inc['id']}/status",
                           json={"status": "Resolved", "note": "fixed it"}).json()
    assert patched["status"] == "Resolved" and patched["resolved_at"]
    assert patched["timeline"][-1]["note"] == "fixed it"
    filtered = client.get("/api/incidents", params={"severity": "P2"}).json()
    assert all(i["severity"] == "P2" for i in filtered["items"])
    assert client.get("/api/incidents/999999").status_code == 404


def test_logs_filter_and_upload(client):
    errors = client.get("/api/logs", params={"severity": "ERROR", "limit": 5}).json()
    assert errors["total"] >= 1
    assert all(i["level"] == "ERROR" for i in errors["items"])
    searched = client.get("/api/logs", params={"search": "database"}).json()
    assert searched["total"] >= 1
    content = (b"ERROR [payment-service] Database connection refused\n"
               b"WARNING [api-gateway] upstream timeout after 5s\n"
               b"INFO [auth-service] login ok\n")
    up = client.post("/api/logs/upload",
                     files={"file": ("app.log", content, "text/plain")})
    assert up.status_code == 200
    body = up.json()
    assert body["parsed"] == 3 and len(body["items"]) == 3
    assert body["analysis"]["categories"].get("database_connection") == 1
    assert body["analysis"]["categories"].get("timeout") == 1
    big = client.post("/api/logs/upload",
                      files={"file": ("big.log", b"x" * (1024 * 1024 + 1), "text/plain")})
    assert big.status_code == 413


def test_ai_fallback_is_labelled_rule_based(client):
    r = client.post("/api/ai/analyze", json={
        "logs": ["ERROR database connection pool exhausted", "ERROR too many connections"],
        "context": "checkout failing"})
    assert r.status_code == 200
    body = r.json()
    assert body["mode"] == "rule-based"  # never faked as AI
    for key in ["summary", "what_happened", "affected_service", "evidence",
                "probable_root_cause", "impact", "recommended_actions", "prevention"]:
        assert key in body
    inc_id = client.get("/api/incidents").json()["items"][0]["id"]
    by_incident = client.post("/api/ai/analyze", json={"incident_id": inc_id}).json()
    assert by_incident["mode"] == "rule-based" and by_incident["affected_service"]


def test_alerts_acknowledge_and_resolve(client):
    alert = client.get("/api/alerts").json()["items"][0]
    ack = client.post(f"/api/alerts/{alert['id']}/acknowledge").json()
    assert ack["status"] in {"Acknowledged", "Resolved"} and ack["acknowledged_at"]
    resolved = client.post(f"/api/alerts/{alert['id']}/resolve").json()
    assert resolved["status"] == "Resolved" and resolved["resolved_at"]


def test_services_ssrf_guard(client):
    for url in ["http://localhost:8000/health", "http://127.0.0.1/admin",
                "http://10.0.0.5/", "http://192.168.1.1/", "http://169.254.169.254/latest",
                "ftp://example.com/", "file:///etc/passwd"]:
        r = client.post("/api/services", json={"name": f"bad-{url}", "url": url})
        assert r.status_code == 400, url
    services = client.get("/api/services").json()
    assert services["total"] >= 1
    demo = services["items"][0]
    health = client.get(f"/api/services/{demo['id']}/health").json()
    assert health["status"] in {"healthy", "degraded"} and health["demo"] is True


def test_analytics_summary(client):
    body = client.get("/api/analytics/summary").json()
    for key in ["total_incidents", "open_incidents", "resolved_incidents",
                "critical_incidents", "avg_response_time_ms",
                "avg_resolution_time_minutes", "service_availability", "anomaly_count",
                "incidents_by_severity", "incidents_by_status"]:
        assert key in body
    assert body["total_incidents"] >= 1


def test_reports_csv_and_pdf(client):
    csv_resp = client.get("/api/reports/export", params={"format": "csv"})
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]
    assert csv_resp.text.splitlines()[0].startswith("id,title,severity")
    pdf_resp = client.get("/api/reports/export", params={"format": "pdf"})
    assert pdf_resp.status_code == 200
    assert pdf_resp.content.startswith(b"%PDF-")
    assert pdf_resp.content.rstrip().endswith(b"%%EOF")


def test_demo_trigger_and_reset(client):
    before = client.get("/api/incidents").json()["total"]
    r = client.post("/api/demo/trigger", json={"scenario": "cpu_spike"})
    assert r.status_code == 200
    body = r.json()
    assert body["anomaly"]["metric"] == "cpu"
    assert body["alert"]["status"] == "Active"
    assert body["incident"]["status"] == "Open"
    assert client.get("/api/incidents").json()["total"] == before + 1
    assert client.post("/api/demo/trigger", json={"scenario": "nope"}).status_code == 422
    assert client.post("/api/demo/reset").json() == {"status": "reset"}
    assert client.get("/api/incidents").json()["total"] == before


def test_kubernetes_sample_labelled_demo(client):
    cluster = client.get("/api/kubernetes/cluster").json()
    assert cluster["demo"] is True
    assert cluster["summary"]["unhealthy_pods"] >= 1
    pods = client.get("/api/kubernetes/pods").json()
    assert pods["demo"] is True and pods["total"] == len(pods["items"])
    statuses = {p["status"] for p in pods["items"]}
    assert {"CrashLoopBackOff", "ImagePullBackOff", "Pending"} <= statuses


def test_prometheus_metrics(client):
    r = client.get("/metrics")
    assert r.status_code == 200
    assert "cloudops_http_requests_total" in r.text
    assert "cloudops_cpu_percent" in r.text
