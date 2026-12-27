"""Incidents + alerts."""
import json

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.utils import iso, utcnow
from app.models.models import Alert, Incident
from app.schemas.schemas import IncidentCreate, IncidentStatusUpdate

router = APIRouter(tags=["incidents"])


@router.get("/api/incidents")
def list_incidents(status: str | None = None, severity: str | None = None,
                   limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
                   db: Session = Depends(get_db)):
    q = db.query(Incident)
    if status:
        q = q.filter(Incident.status == status)
    if severity:
        q = q.filter(Incident.severity == severity)
    total = q.count()
    rows = q.order_by(Incident.detected_at.desc()).offset(offset).limit(limit).all()
    return {"items": [r.to_dict() for r in rows], "total": total}


@router.get("/api/incidents/{incident_id}")
def get_incident(incident_id: int, db: Session = Depends(get_db)):
    inc = db.get(Incident, incident_id)
    if not inc:
        raise HTTPException(404, "Incident not found")
    return inc.to_dict()


@router.post("/api/incidents", status_code=201)
def create_incident(payload: IncidentCreate, db: Session = Depends(get_db)):
    now = utcnow()
    inc = Incident(**payload.model_dump(), status="Open", detected_at=now,
                   timeline=json.dumps([{"timestamp": iso(now), "event": "Created",
                                          "note": "Incident created via API"}]))
    db.add(inc)
    db.commit()
    db.refresh(inc)
    return inc.to_dict()


@router.patch("/api/incidents/{incident_id}/status")
def update_incident_status(incident_id: int, payload: IncidentStatusUpdate,
                           db: Session = Depends(get_db)):
    inc = db.get(Incident, incident_id)
    if not inc:
        raise HTTPException(404, "Incident not found")
    now = utcnow()
    inc.status = payload.status
    inc.resolved_at = now if payload.status == "Resolved" else None
    timeline = inc.timeline_list()
    timeline.append({"timestamp": iso(now), "event": payload.status,
                     "note": payload.note or f"Status changed to {payload.status}"})
    inc.timeline = json.dumps(timeline)
    db.commit()
    db.refresh(inc)
    return inc.to_dict()


@router.get("/api/alerts")
def list_alerts(status: str | None = None, limit: int = Query(50, ge=1, le=200),
                db: Session = Depends(get_db)):
    q = db.query(Alert)
    if status:
        q = q.filter(Alert.status == status)
    rows = q.order_by(Alert.created_at.desc()).limit(limit).all()
    return {"items": [r.to_dict() for r in rows], "total": q.count()}


def _alert_action(alert_id: int, action: str, db: Session) -> dict:
    alert = db.get(Alert, alert_id)
    if not alert:
        raise HTTPException(404, "Alert not found")
    now = utcnow()
    if action == "acknowledge":
        if alert.status == "Active":
            alert.status, alert.acknowledged_at = "Acknowledged", now
    else:
        alert.status, alert.resolved_at = "Resolved", now
        alert.acknowledged_at = alert.acknowledged_at or now
    db.commit()
    db.refresh(alert)
    return alert.to_dict()


@router.post("/api/alerts/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: int, db: Session = Depends(get_db)):
    return _alert_action(alert_id, "acknowledge", db)


@router.post("/api/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: int, db: Session = Depends(get_db)):
    return _alert_action(alert_id, "resolve", db)
