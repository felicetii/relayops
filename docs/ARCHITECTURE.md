# Architecture

## System context

The React application calls a versioned HTTP API through the Vite development proxy. FastAPI owns webhook ingress, payload validation, idempotency checks, event state transitions, persistence, analysis and audit logging. SQLite keeps the local demo easy to run.

```mermaid
flowchart LR
  Producer[External event producer] --> Hook[Webhook ingress]
  UI[React dashboard] --> API[FastAPI]
  Hook --> API
  API --> DB[(SQLite)]
  API --> SIM[Demo destination]
  API --> RULES[Local analysis rules]
  API -. optional .-> LLM[OpenAI-compatible LLM]
  API --> AUDIT[Audit log]
```

## Event lifecycle

```mermaid
stateDiagram-v2
  [*] --> completed: valid delivery
  [*] --> needs_approval: destination outage
  [*] --> rejected: invalid payload
  [*] --> duplicate_detected: repeated idempotency key
  needs_approval --> completed: operator approves retry
```

## Key design decisions

- **Local-first:** SQLite avoids external infrastructure for the portfolio demo.
- **Webhook ingress:** external producers can submit JSON events through a documented endpoint.
- **Idempotency:** repeated keys are recognized and recorded as duplicate events.
- **Explicit states:** event status communicates what happened and what is required next.
- **Human-in-the-loop:** retry approval is an explicit API operation.
- **AI as advisor:** AI produces explanations and suggestions; it cannot invoke actions.
- **Provider optionality:** deterministic local rules remain available when no model credentials exist.
- **Auditable operations:** webhook receipt, simulation, analysis and approvals create audit records.

## Current limitations

This is a demonstrator, not a production message broker. Delivery outcomes are simulated in-process. Webhook authentication, signatures, rate limiting, durable queues, scheduled exponential backoff, destination-side idempotency, multi-worker coordination and production observability are future hardening tasks.
