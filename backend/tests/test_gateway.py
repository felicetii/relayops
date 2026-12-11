import pytest
from fastapi.testclient import TestClient
from app import main, gateway


@pytest.fixture
def client(tmp_path, monkeypatch):
    test_db = tmp_path / "relayops-test.db"
    monkeypatch.setattr(main, "DB_PATH", test_db)
    monkeypatch.setattr(gateway, "DB_PATH", test_db)
    with TestClient(main.app) as test_client:
        yield test_client


def test_gateway_requires_api_key(client):
    response = client.get("/gateway/demo/health")
    assert response.status_code == 401


def test_gateway_health(client):
    response = client.get("/gateway/health")
    assert response.status_code == 200
    assert response.json()["component"] == "relayops-gateway"


def test_gateway_records_upstream_connection_failure(client, monkeypatch):
    monkeypatch.setattr(gateway, "UPSTREAM_URL", "http://127.0.0.1:1")
    monkeypatch.setattr(gateway, "GATEWAY_KEY", "test-key")
    response = client.get("/gateway/demo/health", headers={"X-RelayOps-Key": "test-key"})
    assert response.status_code == 502
    metrics = client.get("/gateway/metrics").json()
    assert metrics["total_requests"] == 1
    assert metrics["failed_requests"] == 1
    assert metrics["requests"][0]["outcome"] == "connection_error"
