"""Monitored services + SSRF-safe health checks."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import validate_healthcheck_url
from app.models.models import Service
from app.schemas.schemas import ServiceCreate
from app.services.health_checks import check_service

router = APIRouter(tags=["services"])


@router.get("/api/services")
def list_services(db: Session = Depends(get_db)):
    rows = db.query(Service).order_by(Service.name).all()
    return {"items": [r.to_dict() for r in rows], "total": len(rows)}


@router.post("/api/services", status_code=201)
def create_service(payload: ServiceCreate, db: Session = Depends(get_db)):
    try:
        validate_healthcheck_url(payload.url, get_settings().allow_private_healthchecks)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    if db.query(Service).filter(Service.name == payload.name).first():
        raise HTTPException(409, "A service with this name already exists")
    svc = Service(name=payload.name, url=payload.url, status="unknown",
                  response_time_ms=0.0, availability=100.0, is_demo=False)
    db.add(svc)
    db.commit()
    db.refresh(svc)
    return svc.to_dict()


@router.get("/api/services/{service_id}/health")
async def service_health(service_id: int, db: Session = Depends(get_db)):
    svc = db.get(Service, service_id)
    if not svc:
        raise HTTPException(404, "Service not found")
    try:
        result = await check_service(svc)
    except ValueError as exc:  # URL became unsafe (e.g. DNS now private)
        raise HTTPException(400, str(exc)) from exc
    db.commit()
    return result
