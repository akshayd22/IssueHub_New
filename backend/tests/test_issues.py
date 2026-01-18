from fastapi.testclient import TestClient


def _signup(client: TestClient, name: str, email: str) -> str:
    response = client.post(
        "/api/auth/signup",
        json={"name": name, "email": email, "password": "StrongPass123"},
    )
    return response.json()["access_token"]


def _create_project(client: TestClient, token: str, key: str):
    headers = {"Authorization": f"Bearer {token}"}
    response = client.post(
        "/api/projects",
        headers=headers,
        json={"name": f"{key} Project", "key": key, "description": "Test"},
    )
    return response.json()


def test_issue_crud_and_filters(client: TestClient):
    maintainer_token = _signup(client, "Maintainer", "maintainer3@example.com")
    reporter_token = _signup(client, "Reporter", "reporter3@example.com")
    maintainer_headers = {"Authorization": f"Bearer {maintainer_token}"}
    reporter_headers = {"Authorization": f"Bearer {reporter_token}"}

    project = _create_project(client, maintainer_token, "core")

    client.post(
        f"/api/projects/{project['id']}/members",
        headers=maintainer_headers,
        json={"email": "reporter3@example.com", "role": "member"},
    )

    create = client.post(
        f"/api/projects/{project['id']}/issues",
        headers=reporter_headers,
        json={"title": "Login bug", "description": "Fails on submit", "priority": "high"},
    )
    assert create.status_code == 201
    issue = create.json()

    listing = client.get(
        f"/api/projects/{project['id']}/issues?status=open&priority=high&q=Login",
        headers=reporter_headers,
    )
    assert listing.status_code == 200
    payload = listing.json()
    assert payload["total"] >= 1

    update_forbidden = client.patch(
        f"/api/issues/{issue['id']}",
        headers=reporter_headers,
        json={"status": "resolved"},
    )
    assert update_forbidden.status_code == 403

    update = client.patch(
        f"/api/issues/{issue['id']}",
        headers=maintainer_headers,
        json={"status": "in_progress"},
    )
    assert update.status_code == 200

    delete = client.delete(f"/api/issues/{issue['id']}", headers=maintainer_headers)
    assert delete.status_code == 200
