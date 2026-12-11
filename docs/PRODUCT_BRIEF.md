# Product brief

## Product
RelayOps — Integration Intelligence

## Problem
Teams building integrations need to understand what happened when events fail between systems. Logs are often scattered, retry behaviour is inconsistent, and the next action is not obvious to an operator.

## Target user
A software engineer, integration engineer or operations analyst who owns API-to-API workflows.

## Value proposition
RelayOps makes integration failures reproducible, visible and actionable: it records the event lifecycle, applies safe handling rules, explains the failure and keeps a human in control of consequential retries.

## Core workflow
1. An event enters from a source connector.
2. The payload is validated against a contract.
3. The event is dispatched to a destination.
4. Delivery is acknowledged, retried, rejected or held for review.
5. An operator inspects an AI-assisted explanation.
6. The operator approves or declines a proposed recovery.
7. The audit trail records what happened.

## MVP scope
- Local demo connectors only.
- Five repeatable event scenarios.
- SQLite persistence.
- Event monitor and detail drawer.
- Rule-based analysis that works offline.
- Optional LLM analysis through an OpenAI-compatible endpoint.
- Human-approved retry for events awaiting approval.
- Audit history and API documentation.

## Non-goals
- No SAP, MBRF or production-system integration.
- No autonomous changes to external systems.
- No full workflow builder in the first release.
- No multi-tenant cloud service or enterprise authentication yet.
- No claim that the demo is production-ready.

## Success criteria
- A reviewer can understand the product in under one minute.
- A reviewer can trigger an outage scenario and see it require approval.
- A reviewer can inspect the event, obtain an explanation and approve a retry.
- The same flow is available through documented API endpoints.
- Tests cover health, normal delivery, approval and invalid payload scenarios.
