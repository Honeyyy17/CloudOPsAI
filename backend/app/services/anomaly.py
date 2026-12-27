"""Real statistical anomaly detection: moving average, std-dev, z-score, thresholds."""
import math


def moving_average(values: list[float], window: int = 5) -> list[float]:
    if window < 1:
        raise ValueError("window must be >= 1")
    out = []
    for i in range(len(values)):
        chunk = values[max(0, i - window + 1): i + 1]
        out.append(sum(chunk) / len(chunk))
    return out


def mean(values: list[float]) -> float:
    return sum(values) / len(values) if values else 0.0


def std_deviation(values: list[float]) -> float:
    """Population standard deviation."""
    if len(values) < 2:
        return 0.0
    m = mean(values)
    return math.sqrt(sum((v - m) ** 2 for v in values) / len(values))


def z_score(value: float, avg: float, std: float) -> float:
    if std == 0:
        return 0.0 if value == avg else float("inf") if value > avg else float("-inf")
    return (value - avg) / std


def severity_for_z(z: float) -> str:
    az = abs(z)
    if az >= 4:
        return "critical"
    if az >= 2.5:
        return "warning"
    return "info"


def threshold_breached(value: float, threshold: float, direction: str = "above") -> bool:
    return value > threshold if direction == "above" else value < threshold


def detect_anomalies(
    values: list[float], window: int = 10, z_threshold: float = 2.5,
    hard_threshold: float | None = None,
) -> list[dict]:
    """Flag points whose z-score vs the preceding window, or hard threshold, trips."""
    found = []
    for i, value in enumerate(values):
        history = values[max(0, i - window): i]
        if len(history) >= 3:
            avg, std = mean(history), std_deviation(history)
            z = z_score(value, avg, std)
            if abs(z) >= z_threshold:
                found.append({"index": i, "value": value, "expected": round(avg, 2),
                              "z_score": round(z, 2) if math.isfinite(z) else 99.0,
                              "severity": severity_for_z(z), "reason": "z_score"})
                continue
        if hard_threshold is not None and threshold_breached(value, hard_threshold):
            avg = mean(history) if history else hard_threshold
            found.append({"index": i, "value": value, "expected": round(avg, 2),
                          "z_score": round(z_score(value, avg, std_deviation(history) or 1.0), 2),
                          "severity": "critical", "reason": "threshold"})
    return found
