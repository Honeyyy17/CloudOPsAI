"""CloudOps AI backend — FastAPI app factory.

Zero-cost demo mode: simulated metrics + seeded data + rule-based AI analyst.
Optional local Ollama via OLLAMA_BASE_URL / OLLAMA_MODEL (never required).
Swagger UI at /docs.
"""
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import incidents, logs, platform, services, system
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.logging_config import logger, setup_logging
from app.core.security import RateLimitMiddleware

# Import models so tables register on Base.metadata.
from app.models import models as _models  # noqa: F401, E402
from app.services.seed import seed_if_empty


@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_logging()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_if_empty(db)
    finally:
        db.close()
    logger.info("CloudOps AI backend started (demo mode, version %s)", get_settings().version)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title="CloudOps AI API", version=settings.version, lifespan=lifespan)
    app.state.request_count = 0

    app.add_middleware(RateLimitMiddleware, limit_per_minute=settings.rate_limit_per_minute)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=r"https://[a-z0-9\-]+\.github\.io",
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def count_and_log(request: Request, call_next):
        app.state.request_count += 1
        start = time.perf_counter()
        response = await call_next(request)
        logger.info("%s %s -> %s (%.1fms)", request.method, request.url.path,
                    response.status_code, (time.perf_counter() - start) * 1000)
        return response

    @app.exception_handler(Exception)
    async def unhandled_exception(request: Request, exc: Exception):
        logger.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse(status_code=500,
                            content={"detail": "Internal server error"})

    for module in (system, incidents, logs, services, platform):
        app.include_router(module.router)

    @app.get("/", include_in_schema=False)
    def root():
        return {"name": "CloudOps AI API", "mode": "demo", "docs": "/docs",
                "health": "/api/health"}

    return app


app = create_app()
