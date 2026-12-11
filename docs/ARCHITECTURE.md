# RelayOps architecture

## Request path

1. A client sends an HTTP request to `/gateway/demo/{path}`.
2. RelayOps authenticates the caller using `X-RelayOps-Key`.
3. The gateway forwards the request to the configured demo upstream.
4. The upstream response is returned with `X-RelayOps-Request-Id` and `X-RelayOps-Latency-Ms`.
5. RelayOps records method, path, status, outcome, latency and timestamp in SQLite.

## Components

- `app/main.py`: existing event operations API and dashboard backend.
- `app/gateway.py`: authenticated reverse-proxy and telemetry endpoints.
- `app/demo_upstream.py`: independent demo Order API.
- `tests/test_gateway.py`: gateway authentication, health and connection-failure tests.

## Design decisions

- No arbitrary destination URL is accepted from an incoming request; the upstream is configured by the operator.
- Proxy access fails closed when no gateway key is configured.
- Timeouts and connection failures are visible as 504 and 502 responses.
- Retries are not automatic in this gateway proof of concept. Retrying non-idempotent requests without an idempotency contract can create duplicate business operations.
