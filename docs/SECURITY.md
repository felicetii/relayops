# Security notes

## Gateway trust boundary

- The proxy route is fixed to the operator-configured `RELAYOPS_DEMO_UPSTREAM_URL`; callers cannot supply a target URL.
- Every proxied request requires `X-RelayOps-Key`.
- Configure a long random key in a local `backend/.env`. An empty key disables proxy access (fail closed).
- Keep the upstream and RelayOps bound to localhost during local evaluation.
- Do not put production credentials, personal data or company payloads in the demo.

## Current limitations

This proof of concept is not hardened for internet exposure. It does not yet implement TLS termination, user identity/roles, secret rotation, rate limiting, body-size limits, streaming, comprehensive header allowlists, response redaction, distributed tracing, circuit breaking, or durable queue-based retries. It records request metadata and intentionally does not persist request bodies or authorization headers.

A production deployment requires a security review and explicit policies for retries, especially for non-idempotent operations such as payments and order creation.
