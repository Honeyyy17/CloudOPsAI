from typing import Literal

from pydantic import BaseModel, Field


class IncidentCreate(BaseModel):
    title: str = Field(min_length=1, max_length=250)
    description: str = ""
    severity: Literal["P1", "P2", "P3", "P4"] = "P3"
    service: str = Field(min_length=1, max_length=120)


class IncidentStatusUpdate(BaseModel):
    status: Literal["Open", "Investigating", "Resolved"]
    note: str | None = None


class ServiceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    url: str = Field(min_length=1, max_length=500)


class AIAnalyzeRequest(BaseModel):
    incident_id: int | None = None
    logs: list[str] | None = None
    context: str | None = None


class DemoTriggerRequest(BaseModel):
    scenario: Literal["cpu_spike", "memory_pressure", "error_storm", "latency_spike"]
