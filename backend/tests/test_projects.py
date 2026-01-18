from fastapi.testclient import TestClient


def _signup(client: TestClient, name: str, email: str) -> str:
    response = client.post(
        "/api/auth/signup",
        json={"name": name, "email": email, "password": "StrongPass123"},
    )
    return response.json()["access_token"]


def test_create_project_and_list(client: TestClient):
    token = _signup(client, "Maintainer", "maintainer@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    create = client.post(
        "/api/projects",
        headers=headers,
        json={"name": "Payments", "key": "pay", "description": "Payment system"},
    )
    assert create.status_code == 201
    project = create.json()
    assert project["key"] == "PAY"

    listing = client.get("/api/projects", headers=headers)
    assert listing.status_code == 200
    assert len(listing.json()) == 1


def test_add_member_requires_maintainer(client: TestClient):
    maintainer_token = _signup(client, "Maintainer", "maintainer2@example.com")
    member_token = _signup(client, "Member", "member2@example.com")
    maintainer_headers = {"Authorization": f"Bearer {maintainer_token}"}
    member_headers = {"Authorization": f"Bearer {member_token}"}

    project = client.post(
        "/api/projects",
        headers=maintainer_headers,
        json={"name": "Search", "key": "search", "description": "Search service"},
    ).json()

    forbidden = client.post(
        f"/api/projects/{project['id']}/members",
        headers=member_headers,
        json={"email": "member2@example.com", "role": "member"},
    )
    assert forbidden.status_code == 403

    added = client.post(
        f"/api/projects/{project['id']}/members",
        headers=maintainer_headers,
        json={"email": "member2@example.com", "role": "member"},
    )
    assert added.status_code == 201
