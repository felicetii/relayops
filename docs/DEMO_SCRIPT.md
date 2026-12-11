# Demo script (3 minutes)

1. Open the Overview and explain that RelayOps monitors events moving between independent systems.
2. Select **Run scenario → Successful delivery**. Open the event and show the source, destination, payload and delivery status.
3. Select **Run scenario → Destination unavailable**. Explain that the retry limit is reached and the event is held for operator approval.
4. Open the event and select **Analyze event**. Show the explanation, recommended checks and risk note.
5. Select **Approve retry**. Show the event move to Delivered and the audit trail record the operator decision.
6. Run **Invalid payload** and show that malformed data is rejected rather than forwarded.
7. Send a webhook to `POST /api/webhooks/telemetry-gateway`. Repeat its idempotency key and show that the duplicate is detected.

## Talking points

- Python/FastAPI provides webhook ingress, validation and event lifecycle.
- React/TypeScript provides an operator-focused interface.
- SQLite persists event and audit records.
- AI is optional and advisory; local rules keep the demo usable without a key.
- Idempotency keys prevent duplicate webhook processing in the demo.
- Human approval is required before the manual retry.
- All systems and payloads are simulated; no corporate data or production integration is used.
