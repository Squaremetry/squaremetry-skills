# Squaremetry Public API v1 Reference

Base URL: `https://api.squaremetry.com/public/v1`
OpenAPI 3.1 spec: `https://api.squaremetry.com/public/v1/openapi.json`
Authentication: `Authorization: Bearer sqm_...`
Version header: `Squaremetry-Version: 2026-11-01` (current; `2026-10-01` supported; `2026-09-28` deprecated, sunset `2027-10-01`)

## Default Limits

- Rate limit: `60 req/min`, `10,000 req/month` (resets 1st of month `00:00 Europe/Amsterdam`)
- Max body size: `2 MB` (`2,097,152` bytes)
- Max walls per plan: `2,000`
- Max rooms per `POST /area` request: `200` (max side `300 m` or `1,000 ft`)
- Pagination: `limit` default `25`, max `100`, cursor UUID via `next`

## Endpoints

### Stateless Calculation (`calculate` scope)

| Method | Path | Purpose | Key Input / Query |
|---|---|---|---|
| `POST` | `/area` | Calculate area per category, floor, and room with rule IDs & rule set version | `{ norm, unit, rooms[] }` OR `{ plan, norm? }` (`plan` = inner `project` object with `schemaVersion: 1`) |
| `POST` | `/validate` | Validate an inner `project` object (`schemaVersion: 1`) against schema & drawing rules (nothing stored) | `{ plan }` (unwrap `.project` if starting from a `.sqm` file) |
| `POST` | `/energy/estimate` | Provisional country energy rating (`DE`, `UK`, `IT`, `US`, `FR`, `BE-VL`, `ES`, `PT`) | `{ plan, country, ... }` (`plan` = inner `project` object) |

### Workspace Plans (`plans:read` scope)

| Method | Path | Purpose | Key Query / Response |
|---|---|---|---|
| `GET` | `/plans` | List workspace plans (newest first, excludes trash) | `?limit=25&cursor=<uuid>` |
| `GET` | `/plans/{id}` | Fetch full inner `project` document (`schemaVersion: 1`) & revision | `{ id, name, revision, updatedAt, plan }` |
| `GET` | `/plans/{id}/export` | Export one floor (`svg`, `pdf`, `dxf`) or whole plan (`ifc`, `gbxml`, `hpxml`, `rdsap`) | `?format=...&floor=<floorId>` |
| `GET` | `/plans/{id}/listing` | Portal listing payload (`reso-dd-2.0` or `nl-meetinstructie`) | `?source=Plans\|Appraiser\|...` |
| `GET` | `/plans/{id}/exports` | List last `10` kept editor exports for a plan | `{ exports: [...] }` |
| `GET` | `/plans/{id}/exports/{exportId}` | Download a kept export byte-for-byte | Binary stream with original `Content-Type` |

### API per Home (`homes:write`, `homes:export`, `homes:share` scopes)

| Method | Path | Scope | Purpose |
|---|---|---|---|
| `POST` | `/homes` | `homes:write` | Ingest `fml`, `ifc`, `dxf`, `sqm`, or `roomplan` into a workspace home (free; fires `home.ready`) |
| `GET` | `/homes/{id}/area` | `homes:export` | Measure a home (`?norm=...`, free; never counts as a billable home) |
| `GET` | `/homes/{id}/export` | `homes:export` | Export `png`, `svg`, `pdf`, `dxf`, `ifc`, `gbxml`, `hpxml`, `rdsap`, `fml`, or `report` (`?format=...&floor=...&width=1600&lang=nl`) |
| `POST` | `/homes/{id}/share` | `homes:share` | Create read-only view link (`{ days: 1..399, allowDownload: boolean }`) |
| `GET` | `/usage` | Any valid key | Current month counted homes, sandbox homes, and tier breakdown |

## Key Error Codes

Every error returns JSON `{ "error": "<code>", "message": "<plain English>" }` (plus optional `rule`, `open`, `locked`, `now`, `overlap`):

| HTTP | `error` | Meaning & Handling |
|---:|---|---|
| `400` | `bad_json` / `bad_request` / `bad_plan` / `unknown_norm` / `unknown_version` | Fix request payload, drawing rule (`rule`), norm ID, or `Squaremetry-Version` header |
| `401` | `missing_key` / `invalid_key` / `key_revoked` | Send valid `Authorization: Bearer sqm_...` |
| `402` | `plan_required` / `needs_pro` / `api_not_enabled` | Upgrade workspace plan or use a sandbox key |
| `402` | `other_house` | House outline changed on an already-locked home (`Squaremetry-Home: other-house`); create a new home via `POST /homes` |
| `403` | `wrong_role` / `wrong_scope` / `sandbox_format` | Create key with required scope, or use a live key for paid-only export formats |
| `410` | `version_sunset` | Upgrade `Squaremetry-Version` to `2026-11-01` |
| `413` | `too_large` | Body > `2 MB` or > `2,000` walls |
| `422` | `empty_plan` / `incomplete` / `bad_source` | `incomplete` means one or more rooms lack a name for `format=report` (see `open[]`) |
| `429` | `rate_limited` / `month_limit` / `sandbox_limit` | Back off using `Retry-After` seconds (`rate_limited`) or wait for monthly reset |
| `503` | `busy` / `accounts_unavailable` | Retry after `Retry-After` seconds |
