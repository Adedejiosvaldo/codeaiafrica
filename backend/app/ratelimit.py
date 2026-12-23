"""A small in-memory rate limiter (one app process; fine for a single VPS)."""
import math
import time
from collections import defaultdict, deque
from threading import Lock

from fastapi import HTTPException, Request


class RateLimiter:
    def __init__(self):
        self.hits: dict[str, deque] = defaultdict(deque)
        self.lock = Lock()

    def check(self, key: str, limit: int, window: float):
        """Record a hit. Returns seconds to wait if over the limit, else 0."""
        now = time.monotonic()
        with self.lock:
            q = self.hits[key]
            while q and q[0] <= now - window:
                q.popleft()
            if len(q) >= limit:
                return window - (now - q[0])
            q.append(now)
            if len(self.hits) > 20_000:  # forget keys that have gone quiet, so memory stays small
                self.hits = defaultdict(deque, {k: v for k, v in self.hits.items() if v and v[-1] > now - 3600})
            return 0


def client_ip(request: Request):
    return request.client.host if request.client else "unknown"


def limit(name: str, count: int, window: float, message: str = "Too many tries. Please wait a little and try again."):
    """FastAPI dependency: at most `count` requests per `window` seconds, for each learner or client IP.

    Learner pages count by their private link, not by IP: a whole class can share one Wi-Fi or one mobile network address.
    """
    def dependency(request: Request):
        wait = request.app.state.limiter.check(f"{name}:{request.path_params.get('token') or client_ip(request)}", count, window)
        if wait:
            minutes = max(1, math.ceil(wait / 60))
            raise HTTPException(429, f"{message} (about {minutes} minute{'s' if minutes > 1 else ''})",
                                headers={"Retry-After": str(math.ceil(wait))})
    return dependency
