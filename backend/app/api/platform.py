"""AI analyst, Kubernetes sample, reports export, demo controls."""
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import Incident
from app.schemas.schemas import AIAnalyzeRequest, DemoTriggerRequest
from app.services import ai_analyst, kubernetes, reports
from app.services.demo import trigger_scenario
from app.services.seed import reset_demo_data

router = APIRouter(tags=["platform"])


@router.post("/api/ai/analyze")
async def ai_analyze(payload: AIAnalyzeRequest, db: Session = Depends(get_db)):
    incident = None
    if payload.incident_id is not None:
        incident = db.get(Incident, payload.incident_id)
        if not incident:
            raise HTTPException(404, "Incident not found")
    return await ai_analyst.analyze(incident=incident, logs=payload.logs,
                                    context=payload.context)


@router.get("/api/kubernetes/cluster")
def k8s_cluster():
    return kubernetes.cluster_overview()


@router.get("/api/kubernetes/pods")
def k8s_pods():
    return kubernetes.list_pods()


@router.get("/api/reports/export")
def export_report(format: str = Query("csv", pattern="^(csv|pdf)$"),
                  db: Session = Depends(get_db)):
    incidents = db.query(Incident).order_by(Incident.detected_at.desc()).all()
    if format == "csv":
        return Response(reports.incidents_csv(incidents), media_type="text/csv",
                        headers={"Content-Disposition":
                                 "attachment; filename=cloudops-incidents.csv"})
    return Response(reports.incidents_pdf(incidents), media_type="application/pdf",
                    headers={"Content-Disposition":
                             "attachment; filename=cloudops-incidents.pdf"})


@router.post("/api/demo/trigger")
def demo_trigger(payload: DemoTriggerRequest, db: Session = Depends(get_db)):
    return trigger_scenario(db, payload.scenario)


@router.post("/api/demo/reset")
def demo_reset(db: Session = Depends(get_db)):
    reset_demo_data(db)
    return {"status": "reset"}
