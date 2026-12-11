# RelayOps

<p align="center">
  <strong>Intelligent API Gateway & Integration Observability</strong><br/>
  Monitor the traffic between systems. Understand failures. Recover with control.
</p>

<p align="center">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white"/>
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-API-009688?logo=fastapi&logoColor=white"/>
  <img alt="React" src="https://img.shields.io/badge/React-TypeScript-61DAFB?logo=react&logoColor=20232a"/>
  <img alt="Tests" src="https://img.shields.io/badge/Tests-11%20passing-success"/>
  <img alt="License" src="https://img.shields.io/badge/License-MIT-blue"/>
</p>

RelayOps is an open-source portfolio project exploring a central API gateway with integration observability. Instead of asking each system to install a full monitoring platform, participating HTTP traffic is routed through RelayOps, which forwards requests to a configured upstream and records delivery outcomes and latency.

> **Current status:** working local proof of concept. The gateway currently exposes one explicitly configured demo upstream. It is not a production API management gateway and is not connected to corporate systems.

## Product idea

When applications exchange data through APIs, a failure can be difficult to locate: the destination may be unavailable, respond slowly, reject a request, or return an unexpected status.

RelayOps sits between a caller and a destination:

```mermaid
flowchart LR
    A[Client / Source system] -->|HTTP request| G[RelayOps Gateway]
    G -->|Forward request| B[Demo Order API]
    B -->|HTTP response| G
    G -->|Response + trace headers| A
    G --> D[(Request telemetry)]
    D --> O[Metrics and event history]
```

The gateway records the method, route, path, upstream HTTP status, outcome, latency and timestamp. A request ID is returned to the caller so an individual exchange can be traced.

## What works today

- HTTP reverse-proxy route for a configured demo upstream.
- GET, POST, PUT, PATCH and DELETE forwarding.
- Shared-key protection through `X-RelayOps-Key`.
- Configurable upstream timeout.
- Upstream connection errors translated to HTTP 502.
- Upstream timeout translated to HTTP 504.
- Request ID and measured latency response headers.
- SQLite telemetry with a metrics endpoint and recent request history.
- Separate demo Order API with healthy, not-found, slow and unavailable scenarios.
- Existing React operations dashboard, event simulations, audit history and optional AI-assisted incident explanations.

## Quick start — Windows

### 1. Install dependencies

From the project root, run in PowerShell:

```powershell
.\setup.ps1
```

### 2. Configure the gateway

Copy `backend/.env.example` to `backend/.env`. Set a private local key:

```env
RELAYOPS_GATEWAY_API_KEY=replace-with-a-long-random-local-key
RELAYOPS_DEMO_UPSTREAM_URL=http://127.0.0.1:8010
RELAYOPS_GATEWAY_TIMEOUT=5
```

Do not commit `backend/.env` or expose the demo key publicly.

### 3. Start the demo upstream

Open a PowerShell terminal:

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.demo_upstream:app --host 127.0.0.1 --port 8010
```

### 4. Start RelayOps API

Open a second terminal:

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

### 5. Open the dashboard

Run `./start-dev.ps1` from the project root for the frontend, or use the frontend command documented in its package scripts.

- Dashboard: http://127.0.0.1:5173
- RelayOps API docs: http://127.0.0.1:8001/docs
- Gateway health: http://127.0.0.1:8001/gateway/health
- Demo upstream docs: http://127.0.0.1:8010/docs

## Try a real proxied request

Use the same shared key configured in `backend/.env`:

```powershell
$headers = @{ "X-RelayOps-Key" = "replace-with-a-long-local-key" }

Invoke-RestMethod `
  -Uri "http://127.0.0.1:8001/gateway/demo/orders" `
  -Method Post -Headers $headers -ContentType "application/json" `
  -Body '{"order_id":"ORD-1001","amount":149.90,"currency":"BRL"}'
```

The response comes from the demo Order API, forwarded through RelayOps. Inspect the gateway telemetry:

```powershell
Invoke-RestMethod "http://127.0.0.1:8001/gateway/metrics"
```

Try a destination error:

```powershell
Invoke-RestMethod "http://127.0.0.1:8001/gateway/demo/simulate/failure" -Headers $headers
```

Try a timeout (the demo upstream waits longer than the default gateway timeout):

```powershell
Invoke-RestMethod "http://127.0.0.1:8001/gateway/demo/simulate/slow" -Headers $headers
```

## Gateway endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/gateway/health` | Gateway status and configured demo route |
| GET | `/gateway/metrics` | Request totals, failures, average latency and recent records |
| GET/POST/PUT/PATCH/DELETE | `/gateway/demo/{path}` | Authenticated proxy to the configured demo upstream |

All proxy calls require `X-RelayOps-Key`. The gateway deliberately does not accept a caller-supplied destination URL: this avoids turning the service into an unrestricted open proxy.

## Technology

- **Backend:** Python, FastAPI, Pydantic, HTTPX
- **Frontend:** React, TypeScript, Vite
- **Storage:** SQLite for local development
- **Quality:** Pytest, frontend build and lint, GitHub Actions CI

## Security and scope

This is an educational proof of concept. Before production use it needs, at minimum, managed secrets, TLS termination, identity and authorization, route-level policies, rate limiting, request/response size limits, redaction rules, robust streaming, distributed storage, retention controls, and operational deployment hardening. The demo route is fixed to a configured upstream and should remain bound to localhost during evaluation.

See [Security notes](docs/SECURITY.md) and [Architecture](docs/ARCHITECTURE.md).

## Roadmap

- [x] First authenticated reverse-proxy route
- [x] Upstream timeout and connection-failure handling
- [x] Request telemetry and latency metrics
- [x] Local upstream service for reproducible tests
- [ ] Route registry and per-route credentials
- [ ] Streaming support and configurable header policies
- [ ] OpenTelemetry traces and dashboards
- [ ] Rate limits, quotas and circuit breaker
- [ ] Production-grade secret management and deployment profile

## License

MIT — see [LICENSE](LICENSE).
