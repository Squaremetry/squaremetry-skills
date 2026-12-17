---
name: squaremetry-api
description: Build production TypeScript or Python integrations against the Squaremetry Public REST API v1 (/public/v1) and signed webhooks. Covers Bearer API key auth, Squaremetry-Version (2026-11-01), stateless area calculation and plan validation, energy estimates, workspace plan exports (SVG, PDF, DXF, IFC 4, gbXML, HPXML, RdSAP 10), RESO DD 2.0 / NL listing packs, API-per-home ingestion (FML, IFC, DXF, RoomPlan, .sqm), error handling (422 incomplete, 402 other_house), and HMAC-SHA256 webhook verification. Use whenever a user builds a backend integration, CRM connector, portal sync, or webhook handler for Squaremetry.
license: MIT
compatibility: Works with Node.js 20+ (native fetch, node:crypto) and Python 3.10+ (stdlib urllib, hmac, hashlib). No third-party SDK required.
metadata:
  author: Squaremetry
  version: "1.0.0"
  homepage: https://squaremetry.com/developers/
---

# Squaremetry Public API v1 & Webhooks Integration

Use this skill to write clean, zero-hallucination integrations with `https://api.squaremetry.com/public/v1` (OpenAPI 3.1 at `https://api.squaremetry.com/public/v1/openapi.json`).

## Non-Negotiable Guardrails

1. **Always pin `Squaremetry-Version: 2026-11-01`:** Send `Squaremetry-Version` on every request so behavior stays deterministic. (`2026-10-01` is supported; `2026-09-28` is deprecated with sunset `2027-10-01`.)
2. **Never hardcode API keys:** Read the key from `SQUAREMETRY_API_KEY` (`sqm_...`) and send `Authorization: Bearer ${key}`. Never log keys or commit `.env` files.
3. **Request minimal scopes only:** Keys use explicit scopes (`calculate`, `plans:read`, `homes:write`, `homes:export`, `homes:share`). Check which scope an endpoint requires in [references/endpoints-v1.md](references/endpoints-v1.md).
4. **Handle `422 incomplete` and `402 other_house` explicitly:**
   - Under `2026-11-01`, `GET /homes/{id}/export?format=report` returns `422 incomplete` with `open[]` if any room lacks a name.
   - One home slot equals one physical house: replacing a previously exported home with a different building outline returns `402 other_house` with header `Squaremetry-Home: other-house` and `locked`/`now`/`overlap` details. Create a new home via `POST /public/v1/homes` instead of overwriting an existing one.
5. **Respect sandbox limits:** Sandbox keys produce watermarked `png`, `svg`, and `pdf` exports at zero cost, and return `403 sandbox_format` for paid-only formats (`dxf`, `ifc`, `gbxml`, `hpxml`, `rdsap`, `fml`, `report`).
6. **Verify webhook signatures over the RAW request body:** Never verify `Squaremetry-Signature` against re-serialized JSON. Compute HMAC-SHA256 over `${t}.${rawBody}`, enforce the `300` second timestamp tolerance, use constant-time comparison, and deduplicate by `Squaremetry-Event-Id` (or `payload.id`).
7. **Respect request limits and backoff:** Default key limits are `60 req/min`, `10,000 req/month`, max body `2 MB`, max `2,000` walls, max `200` rooms. Honor `Retry-After` on `429 rate_limited` and `503 busy`.

## Integration Workflows

### 1. Stateless Calculation & Validation (`calculate` scope)
- `POST /public/v1/area`: Send either `{ norm, unit, rooms[] }` OR `{ plan, norm? }` where `plan` is the **inner `project` object** (`schemaVersion: 1`, as returned by `GET /plans/{id}` or unwrapped from a `.sqm` file's `.project` field).
- `POST /public/v1/validate`: Validate the inner `project` object (`{ plan: sqm.project }`) against schema and drawing rules (nothing stored).
- `POST /public/v1/energy/estimate`: Provisional national energy performance estimate for `DE`, `UK`, `IT`, `US`, `FR`, `BE-VL`, `ES`, or `PT` from `{ plan: project, ... }`.

### 2. Ingest File -> Measure -> Export -> Share (`homes:*` scopes)
1. `POST /public/v1/homes` with `{ name, source: { type: "fml" | "ifc" | "dxf" | "sqm" | "roomplan", data, unit? }, units, norm? }` (free; fires `home.ready` webhook).
2. `GET /public/v1/homes/{id}/area` (free; never consumes a billable home).
3. `GET /public/v1/homes/{id}/export?format=pdf|svg|png|dxf|ifc|gbxml|hpxml|rdsap|fml|report` (first clean export or report in a month counts as one home; re-exports and same-house corrections are free).
4. `POST /public/v1/homes/{id}/share` with `{ days, allowDownload }` for a read-only view link.

### 3. Sync Portal Listing Data (`plans:read` scope)
- `GET /public/v1/plans/{id}/listing` returns `reso-dd-2.0` (`Property` + `PropertyRooms`) for ANSI Z765 plans or `nl-meetinstructie` (`Woning` + `Ruimtes`) for Dutch plans.

## Reference Files & Ready-to-Use Clients

- Full endpoint, query, scope, header, limit, and error-code table: [references/endpoints-v1.md](references/endpoints-v1.md)
- Webhook events, headers, HMAC-SHA256 verification, and retry schedule: [references/webhooks.md](references/webhooks.md)
- Copy-paste strict TypeScript client (zero dependencies): [references/snippets/client.ts](references/snippets/client.ts)
- Copy-paste Python 3.10+ client (stdlib only): [references/snippets/client.py](references/snippets/client.py)
