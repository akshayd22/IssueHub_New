from fastapi.testclient import TestClient


def _signup(client: TestClient, name: str, email: str) -> str:
    response = client.post(
        "/api/auth/signup",
        json={"name": name, "email": email, "password": "StrongPass123"},
    )
    return response.json()["access_token"]


def test_comments_flow(client: TestClient):
    maintainer_token = _signup(client, "Maintainer", "maintainer4@example.com")
    member_token = _signup(client, "Member", "member4@example.com")
    maintainer_headers = {"Authorization": f"Bearer {maintainer_token}"}
    member_headers = {"Authorization": f"Bearer {member_token}"}

    project = client.post(
        "/api/projects",
        headers=maintainer_headers,
        json={"name": "UI", "key": "ui", "description": "UI project"},
    ).json()

    client.post(
        f"/api/projects/{project['id']}/members",
        headers=maintainer_headers,
        json={"email": "member4@example.com", "role": "member"},
    )

    issue = client.post(
        f"/api/projects/{project['id']}/issues",
        headers=member_headers,
        json={"title": "Spacing issue", "description": "Buttons overlap", "priority": "low"},
    ).json()

    comment = client.post(
        f"/api/issues/{issue['id']}/comments",
        headers=member_headers,
        json={"body": "I can reproduce this on mobile."},
    )
    assert comment.status_code == 201

    listing = client.get(
        f"/api/issues/{issue['id']}/comments",
        headers=member_headers,
    )
    assert listing.status_code == 200
    assert len(listing.json()) >= 1
