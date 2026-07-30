"""
Capture actual responses from the running API for comparison between origin and target.
This script outputs JSON with all captured responses.
"""

import uuid
import json
import requests
import sys

BASE_URL = "http://localhost:8080"
NS = f"ftrun_{uuid.uuid4().hex[:8]}"


def extract_data(resp_json):
    if isinstance(resp_json, dict) and "data" in resp_json:
        return resp_json["data"]
    return resp_json


def capture():
    results = {}

    # 1. Health endpoint
    resp = requests.get(f"{BASE_URL}/health", timeout=5)
    results["test_health"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 2. Register success
    email = f"{NS}_capture@example.com"
    password = "CapturePass123!"
    payload = {
        "household_name": f"{NS} CaptureHH",
        "name": f"{NS} CaptureUser",
        "email": email,
        "password": password,
    }
    resp = requests.post(f"{BASE_URL}/api/v1/auth/register", json=payload, timeout=10)
    if resp.status_code not in (200, 201):
        raise RuntimeError(f"Registration failed with status {resp.status_code}: {resp.text}")
    register_body = resp.json()
    register_data = extract_data(register_body)
    token = register_data.get("token", "")
    if not token:
        raise RuntimeError(f"Registration succeeded but no token returned: {register_body}")
    results["test_register_success"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 3. Register duplicate
    resp = requests.post(f"{BASE_URL}/api/v1/auth/register", json=payload, timeout=10)
    results["test_register_duplicate"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 4. Register missing fields
    resp = requests.post(f"{BASE_URL}/api/v1/auth/register", json={"household_name": "Test"}, timeout=10)
    results["test_register_missing_fields"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 5. Register empty body
    resp = requests.post(f"{BASE_URL}/api/v1/auth/register", json={}, timeout=10)
    results["test_register_empty_body"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 6. Login success
    resp = requests.post(f"{BASE_URL}/api/v1/auth/login", json={"email": email, "password": password}, timeout=10)
    results["test_login_success"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 7. Login invalid password
    resp = requests.post(f"{BASE_URL}/api/v1/auth/login", json={"email": email, "password": "WrongPass!"}, timeout=10)
    results["test_login_invalid_password"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 8. Login nonexistent user
    resp = requests.post(f"{BASE_URL}/api/v1/auth/login", json={"email": f"{NS}_no@example.com", "password": "X"}, timeout=10)
    results["test_login_nonexistent"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 9. Login missing email
    resp = requests.post(f"{BASE_URL}/api/v1/auth/login", json={"password": "SomePass123!"}, timeout=10)
    results["test_login_missing_email"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 10. Login empty body
    resp = requests.post(f"{BASE_URL}/api/v1/auth/login", json={}, timeout=10)
    results["test_login_empty_body"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 11. Users/me without auth
    resp = requests.get(f"{BASE_URL}/api/v1/users/me", timeout=10)
    results["test_users_me_no_auth"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 12. Users/me with invalid token
    resp = requests.get(f"{BASE_URL}/api/v1/users/me", headers={"Authorization": "Bearer invalid"}, timeout=10)
    results["test_users_me_invalid_token"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 13. Users/me with valid token
    resp = requests.get(f"{BASE_URL}/api/v1/users/me", headers={"Authorization": f"Bearer {token}"}, timeout=10)
    results["test_users_me_valid_token"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 14. Users list without auth
    resp = requests.get(f"{BASE_URL}/api/v1/users", timeout=10)
    results["test_users_list_no_auth"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 15. Users list with valid token
    resp = requests.get(f"{BASE_URL}/api/v1/users", headers={"Authorization": f"Bearer {token}"}, timeout=10)
    results["test_users_list_valid_token"] = {
        "status": resp.status_code,
        "body": resp.text,
    }

    # 16. SPA root
    resp = requests.get(f"{BASE_URL}/", timeout=10)
    results["test_spa_root"] = {
        "status": resp.status_code,
        "body": resp.text[:500],  # Truncate HTML
        "content_type": resp.headers.get("Content-Type", ""),
    }

    # 17. SPA fallback routes
    for route in ["/login", "/dashboard", "/register", "/some/unknown/route"]:
        resp = requests.get(f"{BASE_URL}{route}", timeout=10)
        results[f"test_spa_fallback_{route.strip('/').replace('/', '_') or 'root'}"] = {
            "status": resp.status_code,
            "body": resp.text[:500],
            "content_type": resp.headers.get("Content-Type", ""),
        }

    return results


if __name__ == "__main__":
    results = capture()
    json.dump(results, sys.stdout, indent=2)
