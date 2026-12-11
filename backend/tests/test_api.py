import pytest
from fastapi.testclient import TestClient

from app import main


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DB_PATH", tmp_path / "relayops-test.db")
    with TestClient(main.app) as test_client:
        yield test_client


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_simulate_normal_event(client):
    response = client.post("/api/events/simulate", json={"scenario": "normal"})
    assert response.status_code == 200
    assert response.json()["status"] == "completed"
    assert response.json()["idempotency_key"]
    overview = client.get("/api/overview").json()
    assert overview["total_events"] == 1
    assert len(overview["trend"]) == 7


def test_failed_destination_requires_approval(client):
    response = client.post("/api/events/simulate", json={"scenario": "destination_unavailable"})
    assert response.status_code == 200
    event = response.json()
    assert event["status"] == "needs_approval"

    denied = client.post(f"/api/events/{event['id']}/retry", json={"approved": False})
    assert denied.status_code == 400

    retry = client.post(f"/api/events/{event['id']}/retry", json={"approved": True})
    assert retry.status_code == 200
    assert retry.json()["status"] == "completed"
    audit = client.get("/api/audit").json()
    assert any(item["action"] == "retry.approved" for item in audit)


def test_connector_degrades_and_recovers(client):
    event = client.post("/api/events/simulate", json={"scenario": "destination_unavailable"}).json()
    before = client.get("/api/integrations").json()
    destination = next(item for item in before if item["id"] == "destination-api")
    assert destination["status"] == "degraded"

    client.post(f"/api/events/{event['id']}/retry", json={"approved": True})
    after = client.get("/api/integrations").json()
    destination = next(item for item in after if item["id"] == "destination-api")
    assert destination["status"] == "connected"


def test_invalid_payload_is_rejected(client):
    response = client.post("/api/events/simulate", json={"scenario": "invalid_payload"})
    assert response.status_code == 200
    assert response.json()["status"] == "rejected"


def test_duplicate_event_reuses_existing_idempotency_key(client):
    original = client.post("/api/events/simulate", json={"scenario": "normal"}).json()
    duplicate = client.post("/api/events/simulate", json={"scenario": "duplicate_event"}).json()
    assert duplicate["status"] == "duplicate_detected"
    assert duplicate["idempotency_key"] == original["idempotency_key"]


def test_webhook_validates_and_deduplicates(client):
    payload = {
        "event_type": "equipment.telemetry.received",
        "idempotency_key": "telemetry-event-0001",
        "payload": {"equipment_id": "PUMP-042", "temperature_c": 6.8},
    }
    first = client.post("/api/webhooks/telemetry-gateway", json=payload)
    assert first.status_code == 200
    assert first.json()["status"] == "completed"

    duplicate = client.post("/api/webhooks/telemetry-gateway", json=payload)
    assert duplicate.status_code == 200
    assert duplicate.json()["status"] == "duplicate_detected"

    invalid_payload = {**payload, "idempotency_key": "telemetry-event-0002", "payload": {"temperature_c": "hot"}}
    invalid = client.post("/api/webhooks/telemetry-gateway", json=invalid_payload)
    assert invalid.status_code == 200
    assert invalid.json()["status"] == "rejected"

    invalid_boolean = {**payload, "idempotency_key": "telemetry-event-0003", "payload": {"temperature_c": True}}
    boolean_response = client.post("/api/webhooks/telemetry-gateway", json=invalid_boolean)
    assert boolean_response.json()["status"] == "rejected"


def test_analysis_uses_local_fallback(client):
    event = client.post("/api/events/simulate", json={"scenario": "destination_unavailable"}).json()
    analysis = client.post(f"/api/events/{event['id']}/analyze")
    assert analysis.status_code == 200
    assert analysis.json()["mode"] == "local-rules"
    assert len(analysis.json()["recommended_actions"]) >= 1
