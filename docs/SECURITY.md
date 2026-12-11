# Security notes

RelayOps is a local portfolio demonstrator, not a production integration gateway.

- Do not connect company systems or use internal payloads.
- Do not commit API keys. Use a local `backend/.env` file, which is ignored by Git.
- The inbound webhook has no authentication in this demo; keep the API bound to localhost.
- AI analysis receives only the event fields required for explanation. Use synthetic demo events.
- AI output is advisory and is never executed as an action.
- Manual retry requires an explicit approval request.
- Before production use, add authentication, authorization, rate limiting, signed webhooks, secrets management, durable queues, destination-side idempotency and security review.
