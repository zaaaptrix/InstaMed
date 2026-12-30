import time
from collections import defaultdict, deque
from collections.abc import Callable
from threading import Lock

from fastapi import HTTPException, Request, status

_buckets: dict[str, deque[float]] = defaultdict(deque)
_lock = Lock()


def clear_rate_limits() -> None:
    """Reset in-memory buckets (used by automated tests)."""
    with _lock:
        _buckets.clear()


def rate_limit(
    key_prefix: str, max_requests: int, window_seconds: int
) -> Callable[[Request], None]:
    """Simple per-IP sliding-window rate limiter dependency for auth routes.

    Note: In-memory storage fits single-process deployments (e.g. Render free/starter).
    For multi-worker/multi-instance scaling, back this with Redis or a reverse proxy.
    """

    def dependency(request: Request) -> None:
        forwarded = request.headers.get("x-forwarded-for")
        client_ip = (
            forwarded.split(",")[0].strip()
            if forwarded
            else (request.client.host if request.client else "unknown")
        )
        bucket_key = f"{key_prefix}:{client_ip}"
        now = time.monotonic()
        cutoff = now - window_seconds

        with _lock:
            dq = _buckets[bucket_key]
            while dq and dq[0] <= cutoff:
                dq.popleft()
            if len(dq) >= max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please wait a moment and try again.",
                )
            dq.append(now)

    return dependency
