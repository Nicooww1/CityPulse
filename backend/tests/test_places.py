from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_place_lifecycle():
    payload = {
        "name": "Pytest Cafe Jimbaran",
        "description": "Automated testing",
        "category": "cafe",
        "address": "Jimbaran, Bali",
        "latitude": -8.7909,
        "longitude": 115.1602
    }

    place_id = None

    try:
        # CREATE
        response = client.post("/places/", json=payload)
        assert response.status_code == 200

        created = response.json()
        place_id = created["id"]

        assert created["name"] == payload["name"]

        # READ DETAIL
        response = client.get(f"/places/{place_id}")
        assert response.status_code == 200

        detail = response.json()
        assert detail["latitude"] == payload["latitude"]
        assert detail["longitude"] == payload["longitude"]

        # READ ALL
        response = client.get("/places/")
        assert response.status_code == 200
        assert any(p["id"] == place_id for p in response.json())

        # NEARBY SEARCH
        response = client.get(
            "/places/nearby",
            params={
                "latitude": payload["latitude"],
                "longitude": payload["longitude"],
                "radius": 5000
            }
        )
        assert response.status_code == 200
        assert any(p["id"] == place_id for p in response.json())

        # UPDATE
        response = client.put(
            f"/places/{place_id}",
            json={"name": "Updated Pytest Cafe"}
        )
        assert response.status_code == 200

        response = client.get(f"/places/{place_id}")
        assert response.json()["name"] == "Updated Pytest Cafe"

    finally:
        # CLEANUP
        if place_id is not None:
            client.delete(f"/places/{place_id}")

    # DELETE VERIFICATION
    response = client.get(f"/places/{place_id}")
    assert response.status_code == 404