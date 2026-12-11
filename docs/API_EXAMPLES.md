# API examples

Base URL: `http://127.0.0.1:8001`

## Health

```http
GET /health
```

## Receive a webhook

```http
POST /api/webhooks/telemetry-gateway
Content-Type: application/json

{
  "event_type": "equipment.telemetry.received",
  "idempotency_key": "telemetry-event-0001",
  "payload": {
    "equipment_id": "PUMP-042",
    "temperature_c": 6.8
  }
}
```

The first request is accepted. Repeating the same idempotency key creates a duplicate-detected event instead of treating it as a new delivery.

For this demo, a numeric `temperature_c` is accepted. A non-numeric value is rejected and retained as an event record for inspection.

## Simulate a destination outage

```http
POST /api/events/simulate
Content-Type: application/json

{
  "scenario": "destination_unavailable"
}
```

The simulated retry limit is reached and the event moves to `needs_approval`.

## Request an operational analysis

```http
POST /api/events/{event_id}/analyze
```

The API uses local deterministic rules when no AI provider is configured. With a configured OpenAI-compatible endpoint, it requests a concise advisory analysis.

## Approve a manual retry

```http
POST /api/events/{event_id}/retry
Content-Type: application/json

{
  "approved": true,
  "actor": "operator"
}
```

Approval is required. The action is recorded in the audit trail.

## Read operational data

- `GET /api/overview`
- `GET /api/events`
- `GET /api/events/{event_id}`
- `GET /api/integrations`
- `GET /api/audit`
