"""SSRF guard for user-supplied health-check URLs + simple in-memory rate limiting."""
import ipaddress
import socket
import time
from collections import defaultdict, deque
from urllib.parse import urlparse

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

BLOCKED_HOSTNAMES = {"localhost", "metadata.google.internal"}


def _ip_is_blocked(ip: str) -> bool:
    try:
        addr = ipaddress.ip_address(ip)
    except ValueError:
        return True
    return bool(
        addr.is_private or addr.is_loopback or addr.is_link_local
        or addr.is_multicast or addr.is_reserved or addr.is_unspecified
    )


def validate_healthcheck_url(url: str, allow_private: bool = False) -> str:
    """Return the URL if safe, else raise ValueError. Blocks SSRF targets by default."""
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"}:
        raise ValueError("Only http:// and https:// URLs are allowed")
    host = (parsed.hostname or "").lower()
    if not host:
        raise ValueError("URL must include a hostname")
    if allow_private:
        return url
    if host in BLOCKED_HOSTNAMES or host.endswith(".localhost") or host.endswith(".local"):
        raise ValueError("Private/loopback health-check targets are blocked")
    # Literal IP?
    try:
        ipaddress.ip_address(host)
        if _ip_is_blocked(host):
            raise ValueError("Private/loopback/link-local IPs are blocked")
        return url
    except ValueError as exc:
        if "blocked" in str(exc):
            raise
    # Hostname: resolve and block if any address is private (best-effort;
    # DNS failure is allowed at creation time, the health check will report down).
    try:
        infos = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80))
    except OSError:
        return url
    for info in infos:
        if _ip_is_blocked(str(info[4][0])):
            raise ValueError("Hostname resolves to a private/loopback address")
    return url


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Fixed-window-ish per-IP limiter (in-memory; fine for single-instance demo)."""

    def __init__(self, app, limit_per_minute: int = 600):
        super().__init__(app)
        self.limit = limit_per_minute
        self.hits: dict[str, deque] = defaultdict(deque)

    async def dispatch(self, request: Request, call_next):
        if request.url.path in {"/metrics", "/api/health"}:
            return await call_next(request)
        now = time.monotonic()
        key = request.client.host if request.client else "unknown"
        window = self.hits[key]
        while window and now - window[0] > 60:
            window.popleft()
        if len(window) >= self.limit:
            return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded"})
        window.append(now)
        return await call_next(request)
