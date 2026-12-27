import os
import tempfile

# Must be set before app modules import (engine is created at import time).
_tmp = tempfile.mkdtemp(prefix="cloudops-test-")
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ.pop("OLLAMA_BASE_URL", None)
os.environ.pop("ALLOW_PRIVATE_HEALTHCHECKS", None)
os.environ.pop("KUBERNETES_ENABLED", None)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:  # lifespan: create tables + seed
        yield c


@pytest.fixture(autouse=True)
def _reset(client):
    client.post("/api/demo/reset")
    yield
