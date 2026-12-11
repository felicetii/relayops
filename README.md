# RelayOps

**Connect. Automate. Resolve.**

RelayOps is an open-source, local-first integration reliability demo. It shows how an application can receive events through webhooks, validate payloads, handle delivery failures, guide operator decisions and explain incidents with an optional AI provider.

> Educational portfolio project. It uses simulated systems and synthetic payloads. It is not connected to any company environment.

## Preview

![RelayOps dashboard](docs/dashboard-preview.png)

## Why it exists

Integrations fail in ordinary ways: a destination becomes unavailable, a payload violates a contract, a producer sends a duplicate, or an acknowledgement arrives late. RelayOps makes those situations observable and repeatable.

## MVP capabilities

- Receive events through an inbound REST webhook.
- Validate payload contracts and reject malformed sensor values.
- Detect duplicate webhook deliveries using idempotency keys.
- Simulate successful delivery, destination outage, invalid payload, duplicate event and delayed acknowledgement.
- Persist event records and an audit trail in SQLite.
- Require human approval before a manual retry.
- Generate operational explanations with deterministic local rules.
- Optionally call an OpenAI-compatible chat-completions endpoint for AI-assisted analysis.
- Explore events, connectors, analysis and audit history in a React dashboard.

## Architecture

- **Frontend:** React, TypeScript, Vite, Recharts and Lucide.
- **API:** Python, FastAPI and Pydantic.
- **Persistence:** SQLite for a zero-configuration local demo.
- **AI:** optional OpenAI-compatible provider; local analysis works without credentials.

## Quick start (Windows)

1. Run `./setup.ps1` in PowerShell. It installs a project-local Python runtime, creates a virtual environment and installs dependencies.
2. Run `./start-dev.ps1`.
3. Open http://127.0.0.1:5173.

The API is available at http://127.0.0.1:8001 and Swagger at http://127.0.0.1:8001/docs. Port 8001 is intentional to avoid conflicts with other local projects.

## Send a webhook

```bash
curl -X POST http://127.0.0.1:8001/api/webhooks/telemetry-gateway \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "equipment.telemetry.received",
    "idempotency_key": "telemetry-event-0001",
    "payload": {
      "equipment_id": "PUMP-042",
      "temperature_c": 6.8
    }
  }'
```

Repeat the same request to see duplicate detection. Change `temperature_c` to a non-numeric value and use a new idempotency key to see contract rejection.

## Optional AI provider

Copy `backend/.env.example` to `backend/.env` and configure `AI_API_KEY`, `AI_BASE_URL` and `AI_MODEL`. No API key is required. Never commit secrets.

## Project structure

```
RelayOps/
├── backend/
│   ├── app/main.py
│   ├── tests/
│   └── requirements*.txt
├── frontend/
│   └── src/
├── docs/
├── setup.ps1
└── start-dev.ps1
```

## Engineering principles

- Human approval for consequential actions.
- Idempotency keys prevent duplicate webhook processing.
- Errors and decisions are auditable.
- AI output is advisory and never executes an action.
- Demo data is synthetic; no corporate or personal operational data is required.

## Roadmap

1. Harden event delivery with durable retry scheduling and a persistent queue.
2. Add configurable connector contracts and webhook signatures.
3. Add CI regression tests and downloadable incident bundles.
4. Add a plugin interface for new connectors.
5. Expand observability and metrics.

## License

MIT. See [LICENSE](LICENSE).
