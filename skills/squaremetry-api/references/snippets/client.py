"""Minimal stdlib-only Python 3.10+ client for Squaremetry Public API v1 and webhook verification."""

from __future__ import annotations

import hashlib
import hmac
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

SQUAREMETRY_API_BASE = "https://api.squaremetry.com/public/v1"
SQUAREMETRY_API_VERSION = "2026-11-01"


class SquaremetryApiError(Exception):
    def __init__(self, status: int, code: str, message: str, body: dict[str, Any]) -> None:
        super().__init__(f"Squaremetry API {status} ({code}): {message}")
        self.status = status
        self.code = code
        self.body = body


class SquaremetryClient:
    def __init__(
        self,
        api_key: str,
        base_url: str = SQUAREMETRY_API_BASE,
        version: str = SQUAREMETRY_API_VERSION,
        timeout: float = 30.0,
    ) -> None:
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")
        self._version = version
        self._timeout = timeout

    def _headers(self, has_json: bool = False) -> dict[str, str]:
        headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Squaremetry-Version": self._version,
        }
        if has_json:
            headers["Content-Type"] = "application/json"
        return headers

    def _request_json(self, method: str, path: str, payload: dict[str, Any] | None = None) -> dict[str, Any]:
        data = json.dumps(payload).encode("utf-8") if payload is not None else None
        req = urllib.request.Request(
            f"{self._base_url}{path}",
            data=data,
            headers=self._headers(has_json=payload is not None),
            method=method,
        )
        try:
            with urllib.request.urlopen(req, timeout=self._timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            raw = err.read().decode("utf-8", errors="replace")
            try:
                body = json.loads(raw)
            except json.JSONDecodeError:
                body = {}
            raise SquaremetryApiError(
                err.code,
                str(body.get("error", "http_error")),
                str(body.get("message", err.reason)),
                body,
            ) from err

    def calculate_rooms(self, norm: str, unit: str, rooms: list[dict[str, Any]]) -> dict[str, Any]:
        return self._request_json("POST", "/area", {"norm": norm, "unit": unit, "rooms": rooms})

    def calculate_plan(self, plan_or_sqm: dict[str, Any], norm: str | None = None) -> dict[str, Any]:
        payload: dict[str, Any] = {"plan": unwrap_project(plan_or_sqm)}
        if norm is not None:
            payload["norm"] = norm
        return self._request_json("POST", "/area", payload)

    def validate_plan(self, plan_or_sqm: dict[str, Any]) -> dict[str, Any]:
        return self._request_json("POST", "/validate", {"plan": unwrap_project(plan_or_sqm)})

    def create_home(
        self,
        name: str,
        source_type: str,
        source_data: str,
        units: str = "metric",
        norm: str | None = None,
        dxf_unit: str | None = None,
    ) -> dict[str, Any]:
        source: dict[str, Any] = {"type": source_type, "data": source_data}
        if dxf_unit is not None:
            source["unit"] = dxf_unit
        payload: dict[str, Any] = {"name": name, "source": source, "units": units}
        if norm is not None:
            payload["norm"] = norm
        return self._request_json("POST", "/homes", payload)

    def export_home(
        self,
        home_id: str,
        fmt: str,
        floor: str | None = None,
        lang: str | None = None,
        width: int | None = None,
    ) -> bytes:
        params: dict[str, str] = {"format": fmt}
        if floor:
            params["floor"] = floor
        if lang:
            params["lang"] = lang
        if width is not None:
            params["width"] = str(width)
        url = f"{self._base_url}/homes/{urllib.parse.quote(home_id, safe='')}/export?{urllib.parse.urlencode(params)}"
        req = urllib.request.Request(url, headers=self._headers(), method="GET")
        try:
            with urllib.request.urlopen(req, timeout=self._timeout) as resp:
                return resp.read()
        except urllib.error.HTTPError as err:
            raw = err.read().decode("utf-8", errors="replace")
            try:
                body = json.loads(raw)
            except json.JSONDecodeError:
                body = {}
            raise SquaremetryApiError(
                err.code,
                str(body.get("error", "http_error")),
                str(body.get("message", err.reason)),
                body,
            ) from err


def unwrap_project(plan_or_sqm: dict[str, Any]) -> dict[str, Any]:
    project = plan_or_sqm.get("project")
    if plan_or_sqm.get("format") == "squaremetry-plan" and isinstance(project, dict):
        return project
    return plan_or_sqm


def verify_webhook_signature(
    raw_body: str,
    header_value: str,
    secret: str,
    now_seconds: int | None = None,
) -> bool:
    parts = dict(item.strip().split("=", 1) for item in header_value.split(",") if "=" in item)
    t_str = parts.get("t", "")
    received_hex = parts.get("v1", "")
    if not (t_str.isascii() and t_str.isdigit()) or len(received_hex) != 64:
        return False
    timestamp = int(t_str)
    now = int(time.time()) if now_seconds is None else now_seconds
    if abs(now - timestamp) > 300:
        return False
    try:
        received = bytes.fromhex(received_hex)
    except ValueError:
        return False
    expected = hmac.new(
        secret.encode("utf-8"),
        f"{t_str}.{raw_body}".encode("utf-8"),
        hashlib.sha256,
    ).digest()
    return hmac.compare_digest(expected, received)
