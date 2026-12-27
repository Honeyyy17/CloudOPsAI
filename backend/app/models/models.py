import json

from sqlalchemy import Boolean, DateTime, Float, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.core.utils import iso, utcnow


class Service(Base):
    __tablename__ = "services"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    url: Mapped[str] = mapped_column(String(500))
    status: Mapped[str] = mapped_column(String(30), default="unknown")  # healthy|degraded|down|unknown
    response_time_ms: Mapped[float] = mapped_column(Float, default=0.0)
    availability: Mapped[float] = mapped_column(Float, default=100.0)
    last_checked: Mapped[object] = mapped_column(DateTime, nullable=True)
    failure_history: Mapped[str] = mapped_column(Text, default="[]")  # JSON list
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)

    def to_dict(self) -> dict:
        return {
            "id": self.id, "name": self.name, "url": self.url, "status": self.status,
            "response_time_ms": round(self.response_time_ms or 0, 1),
            "availability": round(self.availability or 0, 2),
            "last_checked": iso(self.last_checked),
            "failure_history": json.loads(self.failure_history or "[]"),
        }


class LogEntry(Base):
    __tablename__ = "logs"
    id: Mapped[int] = mapped_column(primary_key=True)
    timestamp: Mapped[object] = mapped_column(DateTime, default=utcnow, index=True)
    level: Mapped[str] = mapped_column(String(20), index=True)  # INFO|WARNING|ERROR|CRITICAL
    service: Mapped[str] = mapped_column(String(120), index=True, default="unknown")
    message: Mapped[str] = mapped_column(Text)
    stack_trace: Mapped[str | None] = mapped_column(Text, nullable=True)

    def to_dict(self) -> dict:
        return {"id": self.id, "timestamp": iso(self.timestamp), "level": self.level,
                "service": self.service, "message": self.message, "stack_trace": self.stack_trace}


class Incident(Base):
    __tablename__ = "incidents"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(250))
    description: Mapped[str] = mapped_column(Text, default="")
    severity: Mapped[str] = mapped_column(String(5), index=True)  # P1..P4
    service: Mapped[str] = mapped_column(String(120), index=True)
    status: Mapped[str] = mapped_column(String(30), default="Open", index=True)
    detected_at: Mapped[object] = mapped_column(DateTime, default=utcnow)
    resolved_at: Mapped[object] = mapped_column(DateTime, nullable=True)
    root_cause: Mapped[str | None] = mapped_column(Text, nullable=True)
    recommended_solution: Mapped[str | None] = mapped_column(Text, nullable=True)
    timeline: Mapped[str] = mapped_column(Text, default="[]")  # JSON [{timestamp,event,note}]

    def timeline_list(self) -> list:
        return json.loads(self.timeline or "[]")

    def to_dict(self) -> dict:
        return {
            "id": self.id, "title": self.title, "description": self.description,
            "severity": self.severity, "service": self.service, "status": self.status,
            "detected_at": iso(self.detected_at), "resolved_at": iso(self.resolved_at),
            "root_cause": self.root_cause, "recommended_solution": self.recommended_solution,
            "timeline": self.timeline_list(),
        }


class Alert(Base):
    __tablename__ = "alerts"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(250))
    severity: Mapped[str] = mapped_column(String(20), default="warning")  # critical|warning|info
    service: Mapped[str] = mapped_column(String(120), index=True)
    metric: Mapped[str] = mapped_column(String(60))
    value: Mapped[float] = mapped_column(Float, default=0.0)
    threshold: Mapped[float] = mapped_column(Float, default=0.0)
    status: Mapped[str] = mapped_column(String(30), default="Active", index=True)
    created_at: Mapped[object] = mapped_column(DateTime, default=utcnow)
    acknowledged_at: Mapped[object] = mapped_column(DateTime, nullable=True)
    resolved_at: Mapped[object] = mapped_column(DateTime, nullable=True)

    def to_dict(self) -> dict:
        return {
            "id": self.id, "title": self.title, "severity": self.severity,
            "service": self.service, "metric": self.metric, "value": self.value,
            "threshold": self.threshold, "status": self.status,
            "created_at": iso(self.created_at), "acknowledged_at": iso(self.acknowledged_at),
            "resolved_at": iso(self.resolved_at),
        }


class Anomaly(Base):
    __tablename__ = "anomalies"
    id: Mapped[int] = mapped_column(primary_key=True)
    metric: Mapped[str] = mapped_column(String(60), index=True)
    service: Mapped[str] = mapped_column(String(120), index=True)
    value: Mapped[float] = mapped_column(Float)
    expected: Mapped[float] = mapped_column(Float)
    z_score: Mapped[float] = mapped_column(Float, default=0.0)
    severity: Mapped[str] = mapped_column(String(20), default="warning")
    detected_at: Mapped[object] = mapped_column(DateTime, default=utcnow)
    description: Mapped[str] = mapped_column(Text, default="")

    def to_dict(self) -> dict:
        return {
            "id": self.id, "metric": self.metric, "service": self.service,
            "value": self.value, "expected": self.expected, "z_score": self.z_score,
            "severity": self.severity, "detected_at": iso(self.detected_at),
            "description": self.description,
        }
