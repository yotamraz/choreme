"""
Functional tests for ChoreMe API.

Tests cover:
- Health endpoint
- User registration
- User login (valid and invalid credentials)
- Protected endpoint access (with and without auth)
- SPA serving (index.html with root div)
- SPA client-side routing (fallback to index.html)
"""

import uuid
import requests
import pytest

BASE_URL = "http://localhost:8080"

# Namespaced test data to avoid collisions across runs
NS = f"ftrun_{uuid.uuid4().hex[:8]}"


@pytest.fixture(autouse=True)
def health_check():
    """Confirm the app is reachable before running tests."""
    resp = requests.get(f"{BASE_URL}/health", timeout=5)
    assert resp.status_code == 200, f"Health check failed: {resp.status_code}"


def extract_data(resp_json):
    """Extract data from wrapped response format.

    The API wraps responses in {"success": true, "data": {...}}.
    This helper extracts the data field, falling back to the raw response.
    """
    if isinstance(resp_json, dict) and "data" in resp_json:
        return resp_json["data"]
    return resp_json


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture(scope="module")
def registered_user():
    """Register a unique test user and return (email, password, token, user_data)."""
    email = f"{NS}_testuser@example.com"
    password = "TestPass123!"
    payload = {
        "household_name": f"{NS} Household",
        "name": f"{NS} User",
        "email": email,
        "password": password,
    }
    resp = requests.post(f"{BASE_URL}/api/v1/auth/register", json=payload, timeout=10)
    assert resp.status_code in (200, 201), f"Registration failed: {resp.status_code} {resp.text}"
    data = extract_data(resp.json())
    token = data.get("token")
    user = data.get("user", {})
    assert token, f"No token in registration response: {resp.text}"
    return {
        "email": email,
        "password": password,
        "token": token,
        "user": user,
    }


# ---------------------------------------------------------------------------
# Health endpoint
# ---------------------------------------------------------------------------

class TestHealth:
    """GET /health -- happy path."""

    def test_health_returns_200_with_status_ok(self):
        resp = requests.get(f"{BASE_URL}/health", timeout=5)
        assert resp.status_code == 200
        body = resp.json()
        assert body.get("status") == "ok"
        assert "version" in body


# ---------------------------------------------------------------------------
# Registration
# ---------------------------------------------------------------------------

class TestRegister:
    """POST /api/v1/auth/register -- happy path and error cases."""

    def test_register_success(self):
        email = f"{NS}_register_success@example.com"
        payload = {
            "household_name": f"{NS} RegisterHousehold",
            "name": f"{NS} RegisterUser",
            "email": email,
            "password": "SecurePass123!",
        }
        resp = requests.post(f"{BASE_URL}/api/v1/auth/register", json=payload, timeout=10)
        assert resp.status_code in (200, 201)
        data = extract_data(resp.json())
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == email

    def test_register_duplicate_email(self):
        email = f"{NS}_duptest@example.com"
        payload = {
            "household_name": f"{NS} DupHousehold",
            "name": f"{NS} DupUser",
            "email": email,
            "password": "SecurePass123!",
        }
        # First registration should succeed
        resp1 = requests.post(f"{BASE_URL}/api/v1/auth/register", json=payload, timeout=10)
        assert resp1.status_code in (200, 201)
        # Second registration with same email should fail
        resp2 = requests.post(f"{BASE_URL}/api/v1/auth/register", json=payload, timeout=10)
        assert resp2.status_code in (400, 409, 422), f"Expected error, got {resp2.status_code}"

    def test_register_missing_required_fields(self):
        payload = {"household_name": "Test"}
        resp = requests.post(f"{BASE_URL}/api/v1/auth/register", json=payload, timeout=10)
        assert resp.status_code in (400, 422), f"Expected 400/422, got {resp.status_code}"

    def test_register_empty_body(self):
        resp = requests.post(
            f"{BASE_URL}/api/v1/auth/register",
            json={},
            timeout=10,
        )
        assert resp.status_code in (400, 422), f"Expected 400/422, got {resp.status_code}"


# ---------------------------------------------------------------------------
# Login
# ---------------------------------------------------------------------------

class TestLogin:
    """POST /api/v1/auth/login -- happy path and error cases."""

    def test_login_success(self, registered_user):
        payload = {
            "email": registered_user["email"],
            "password": registered_user["password"],
        }
        resp = requests.post(f"{BASE_URL}/api/v1/auth/login", json=payload, timeout=10)
        assert resp.status_code == 200
        data = extract_data(resp.json())
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == registered_user["email"]

    def test_login_invalid_password(self, registered_user):
        payload = {
            "email": registered_user["email"],
            "password": "WrongPassword999!",
        }
        resp = requests.post(f"{BASE_URL}/api/v1/auth/login", json=payload, timeout=10)
        assert resp.status_code == 401

    def test_login_nonexistent_user(self):
        payload = {
            "email": f"{NS}_nonexistent@example.com",
            "password": "SomePass123!",
        }
        resp = requests.post(f"{BASE_URL}/api/v1/auth/login", json=payload, timeout=10)
        assert resp.status_code == 401

    def test_login_missing_email(self):
        payload = {"password": "SomePass123!"}
        resp = requests.post(f"{BASE_URL}/api/v1/auth/login", json=payload, timeout=10)
        assert resp.status_code in (400, 401, 422)

    def test_login_empty_body(self):
        resp = requests.post(f"{BASE_URL}/api/v1/auth/login", json={}, timeout=10)
        assert resp.status_code in (400, 401, 422)


# ---------------------------------------------------------------------------
# Protected endpoints
# ---------------------------------------------------------------------------

class TestProtectedEndpoints:
    """GET /api/v1/users/me -- auth required."""

    def test_users_me_without_auth_returns_401(self):
        resp = requests.get(f"{BASE_URL}/api/v1/users/me", timeout=10)
        assert resp.status_code == 401

    def test_users_me_with_invalid_token_returns_401(self):
        headers = {"Authorization": "Bearer invalid-token-abc123"}
        resp = requests.get(f"{BASE_URL}/api/v1/users/me", headers=headers, timeout=10)
        assert resp.status_code == 401

    def test_users_me_with_valid_token_returns_user(self, registered_user):
        headers = {"Authorization": f"Bearer {registered_user['token']}"}
        resp = requests.get(f"{BASE_URL}/api/v1/users/me", headers=headers, timeout=10)
        assert resp.status_code == 200
        data = extract_data(resp.json())
        assert data["email"] == registered_user["email"]
        assert "name" in data
        assert "role" in data

    def test_users_list_without_auth_returns_401(self):
        resp = requests.get(f"{BASE_URL}/api/v1/users", timeout=10)
        assert resp.status_code == 401

    def test_users_list_with_valid_token(self, registered_user):
        headers = {"Authorization": f"Bearer {registered_user['token']}"}
        resp = requests.get(f"{BASE_URL}/api/v1/users", headers=headers, timeout=10)
        # The first registered user gets system_admin role, which should have access
        assert resp.status_code == 200
        body = resp.json()
        # Could be wrapped or raw list
        users = body if isinstance(body, list) else extract_data(body)
        assert isinstance(users, list), f"Expected list of users, got {type(users).__name__}"
        assert len(users) > 0, "User list should not be empty"


# ---------------------------------------------------------------------------
# SPA serving
# ---------------------------------------------------------------------------

class TestSPAServing:
    """GET / and fallback routes -- SPA HTML serving."""

    def test_root_returns_spa_html(self):
        resp = requests.get(f"{BASE_URL}/", timeout=10)
        assert resp.status_code == 200
        content_type = resp.headers.get("Content-Type", "")
        assert "text/html" in content_type
        assert "root" in resp.text

    def test_spa_fallback_serves_html_content(self):
        """SPA fallback routes serve index.html content with 200 status."""
        for route in ["/login", "/dashboard", "/register", "/some/unknown/route"]:
            resp = requests.get(f"{BASE_URL}{route}", timeout=10)
            assert resp.status_code == 200, f"Route {route} should return 200, got {resp.status_code}"
            content_type = resp.headers.get("Content-Type", "")
            assert "text/html" in content_type, f"Route {route} should return HTML"
            assert "root" in resp.text, f"Route {route} should serve the SPA HTML"
