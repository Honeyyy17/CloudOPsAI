"""Log listing/filtering + upload with classification."""
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.utils import utcnow
from app.models.models import LogEntry
from app.services.log_analysis import analyze_logs, parse_log_line

router = APIRouter(tags=["logs"])


@router.get("/api/logs")
def list_logs(severity: str | None = None, service: str | None = None,
              search: str | None = None, limit: int = Query(50, ge=1, le=200),
              offset: int = Query(0, ge=0), db: Session = Depends(get_db)):
    q = db.query(LogEntry)
    if severity:
        q = q.filter(LogEntry.level == severity.upper())
    if service:
        q = q.filter(LogEntry.service == service)
    if search:
        like = f"%{search}%"
        q = q.filter(or_(LogEntry.message.ilike(like), LogEntry.service.ilike(like)))
    total = q.count()
    rows = q.order_by(LogEntry.timestamp.desc()).offset(offset).limit(limit).all()
    return {"items": [r.to_dict() for r in rows], "total": total}


@router.post("/api/logs/upload")
async def upload_logs(file: UploadFile = File(...), db: Session = Depends(get_db)):
    limit = get_settings().max_upload_bytes
    raw = await file.read(limit + 1)
    if len(raw) > limit:
        raise HTTPException(413, f"File exceeds {limit} byte limit")
    lines = [ln for ln in raw.decode("utf-8", "replace").splitlines() if ln.strip()]
    now = utcnow()
    entries = []
    for line in lines:
        parsed = parse_log_line(line)
        entry = LogEntry(timestamp=now, stack_trace=None, **parsed)
        db.add(entry)
        entries.append(entry)
    db.commit()
    for entry in entries[:50]:
        db.refresh(entry)
    return {"parsed": len(lines), "analysis": analyze_logs(lines),
            "items": [e.to_dict() for e in entries[:50]]}
