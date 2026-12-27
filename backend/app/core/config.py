"""Environment-driven configuration. No secrets are hard-coded; no .env file is read."""
import os
from dataclasses import dataclass, field


def _bool(name: str, default: bool = False) -> bool:
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


@dataclass
class Settings:
    app_name: str = "CloudOps AI"
    version: str = field(default_factory=lambda: os.getenv("APP_VERSION", "1.0.0"))
    database_url: str = field(
        default_factory=lambda: os.getenv("DATABASE_URL", "sqlite:///./cloudops.db")
    )
    cors_origins: list[str] = field(
        default_factory=lambda: [
            o.strip()
            for o in os.getenv(
                "CORS_ORIGINS",
                "http://localhost:5173,http://localhost:3000,"
                "http://127.0.0.1:5173,http://127.0.0.1:3000",
            ).split(",")
            if o.strip()
        ]
    )
    ollama_base_url: str = field(default_factory=lambda: os.getenv("OLLAMA_BASE_URL", "").rstrip("/"))
    ollama_model: str = field(default_factory=lambda: os.getenv("OLLAMA_MODEL", "llama3.2"))
    ollama_timeout_seconds: float = field(
        default_factory=lambda: float(os.getenv("OLLAMA_TIMEOUT_SECONDS", "10"))
    )
    allow_private_healthchecks: bool = field(
        default_factory=lambda: _bool("ALLOW_PRIVATE_HEALTHCHECKS")
    )
    kubernetes_enabled: bool = field(default_factory=lambda: _bool("KUBERNETES_ENABLED"))
    rate_limit_per_minute: int = field(
        default_factory=lambda: int(os.getenv("RATE_LIMIT_PER_MINUTE", "600"))
    )
    max_upload_bytes: int = field(
        default_factory=lambda: int(os.getenv("MAX_UPLOAD_BYTES", str(1024 * 1024)))
    )


def get_settings() -> Settings:
    """Fresh read each call so tests / runtime env changes are honoured."""
    return Settings()
