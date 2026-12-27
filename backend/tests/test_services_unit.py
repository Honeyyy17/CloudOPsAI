import math

import pytest

from app.core.security import validate_healthcheck_url
from app.services.anomaly import detect_anomalies, moving_average, std_deviation, threshold_breached, z_score
from app.services.log_analysis import analyze_logs, classify_log


def test_moving_average():
    assert moving_average([1, 2, 3, 4], window=2) == [1, 1.5, 2.5, 3.5]
    with pytest.raises(ValueError):
        moving_average([1], window=0)


def test_std_and_z_score():
    assert std_deviation([2, 2, 2]) == 0.0
    assert math.isclose(std_deviation([1, 3]), 1.0)
    assert z_score(13, 10, 1.5) == 2.0
    assert z_score(10, 10, 0) == 0.0


def test_detect_anomalies_zscore_and_threshold():
    series = [50, 51, 49, 50, 52, 50, 51, 49, 50, 95]
    found = detect_anomalies(series, window=9)
    assert found and found[-1]["index"] == 9 and found[-1]["severity"] == "critical"
    assert detect_anomalies([10, 11, 10, 11], hard_threshold=90) == []
    assert threshold_breached(95, 90) and not threshold_breached(80, 90)


@pytest.mark.parametrize("line,category", [
    ("ERROR database connection refused", "database_connection"),
    ("upstream timeout after 5s", "timeout"),
    ("401 unauthorized invalid token", "authentication"),
    ("Out of memory: OOM killer", "memory"),
    ("DNS resolution failed: no route to host", "network"),
    ("Traceback: ValueError unhandled exception", "application_exception"),
    ("all good here", "other"),
])
def test_classify_log(line, category):
    found, remediation = classify_log(line)
    assert found == category and remediation


def test_analyze_logs_counts():
    result = analyze_logs(["ERROR database down", "ERROR database down again", "INFO ok"])
    assert result["categories"]["database_connection"] == 2
    assert "database_connection" in result["summary"]


@pytest.mark.parametrize("url", [
    "http://localhost/", "http://127.0.0.1/", "http://[::1]/", "http://10.1.2.3/",
    "http://172.16.0.1/", "http://169.254.169.254/", "gopher://example.com/",
])
def test_ssrf_guard_blocks(url):
    with pytest.raises(ValueError):
        validate_healthcheck_url(url)


def test_ssrf_guard_allows_public_ip_and_private_when_opted_in():
    assert validate_healthcheck_url("https://8.8.8.8/health")
    assert validate_healthcheck_url("http://localhost:9000/", allow_private=True)
