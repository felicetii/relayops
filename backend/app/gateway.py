from __future__ import annotations

import os
import sqlite3
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

import httpx
from fastapi import APIRouter, Header, HTTPException, Request, Response

router = APIRouter(prefix="/gateway", tags=["API Gateway"])
DB_PATH = Path(os.getenv("RELAYOPS_DB_PATH", Path(__file__).resolve().parents[1] / "relayops.db"))
UPSTREAM_URL = os.getenv("RELAYOPS_DEMO_UPSTREAM_URL", "http://127.0.0.1:8010").rstrip("/")
GATEWAY_KEY = os.getenv("RELAYOPS_GATEWAY_API_KEY", "")
TIMEOUT_SECONDS = float(os.getenv("RELAYOPS_GATEWAY_TIMEOUT", "5"))


def _db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_gateway_db():
    with _db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS gateway_requests (
                id TEXT PRIMARY KEY, route TEXT NOT NULL, method TEXT NOT NULL,
                path TEXT NOT NULL, status_code INTEGER, latency_ms REAL NOT NULL,
                outcome TEXT NOT NULL, error TEXT, created_at TEXT NOT NULL
            )
        """)


def _record(request_id: str, route: str, method: str, path: str,
            status_code: int | None, latency_ms: float, outcome: str, error: str | None = None):
    with _db() as conn:
        conn.execute(
            "INSERT INTO gateway_requests VALUES (?,?,?,?,?,?,?,?,?)",
            (request_id, route, method, path, status_code, latency_ms, outcome, error,
             datetime.now(timezone.utc).isoformat()),
        )


@router.get("/health")
def gateway_health():
    return {"status": "ok", "component": "relayops-gateway", "route": "demo",
            "upstream": UPSTREAM_URL, "timeout_seconds": TIMEOUT_SECONDS}


@router.get("/metrics")
def gateway_metrics():
    with _db() as conn:
        total = conn.execute("SELECT COUNT(*) FROM gateway_requests").fetchone()[0]
        failures = conn.execute("SELECT COUNT(*) FROM gateway_requests WHERE outcome != 'delivered'").fetchone()[0]
        avg = conn.execute("SELECT AVG(latency_ms) FROM gateway_requests").fetchone()[0]
        recent = conn.execute("SELECT id,route,method,path,status_code,latency_ms,outcome,error,created_at FROM gateway_requests ORDER BY created_at DESC LIMIT 50").fetchall()
    return {"total_requests": total, "failed_requests": failures,
            "failure_rate": round((failures / total) * 100, 2) if total else 0,
            "average_latency_ms": round(avg or 0, 2), "requests": [dict(row) for row in recent]}


@router.api_route("/demo/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def proxy_demo(path: str, request: Request,
                     x_relayops_key: str | None = Header(default=None)):
    if not GATEWAY_KEY or x_relayops_key is None or not __import__("hmac").compare_digest(x_relayops_key, GATEWAY_KEY):
        raise HTTPException(status_code=401, detail="A valid X-RelayOps-Key header is required.")

    request_id = str(uuid.uuid4())
    started = time.perf_counter()
    method = request.method
    safe_path = "/" + path
    headers = {"content-type": request.headers.get("content-type", "application/json"),
               "x-request-id": request_id}
    body = await request.body()
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(TIMEOUT_SECONDS), follow_redirects=False) as client:
            upstream = await client.request(method, f"{UPSTREAM_URL}{safe_path}",
                                            params=request.query_params, content=body, headers=headers)
        latency = (time.perf_counter() - started) * 1000
        _record(request_id, "demo", method, safe_path, upstream.status_code, latency,
                "delivered" if upstream.status_code < 500 else "upstream_error")
        response_headers = {"x-relayops-request-id": request_id,
                            "x-relayops-latency-ms": f"{latency:.2f}"}
        return Response(content=upstream.content, status_code=upstream.status_code,
                        headers=response_headers,
                        media_type=upstream.headers.get("content-type", "application/json"))
    except httpx.TimeoutException:
        latency = (time.perf_counter() - started) * 1000
        _record(request_id, "demo", method, safe_path, 504, latency, "timeout", "Upstream timeout")
        raise HTTPException(status_code=504, detail={"message": "Upstream timeout", "request_id": request_id})
    except httpx.RequestError as exc:
        latency = (time.perf_counter() - started) * 1000
        _record(request_id, "demo", method, safe_path, 502, latency, "connection_error", type(exc).__name__)
        raise HTTPException(status_code=502, detail={"message": "Upstream connection failed", "request_id": request_id})
