# Squaremetry Webhooks Reference

Configure up to `10` webhook endpoints per workspace in Squaremetry Settings -> API.

## Events

| `type` | Trigger | Key `data` Fields |
|---|---|---|
| `plan.changed` | Plan created or saved (editor, MCP assistant, or API) | `planId`, `revision`, `name`, `action` (`created` \| `saved` \| `changed_by_assistant`), `area`, `rooms` |
| `export.ready` | Export kept with a plan (`PDF`, `PNG`, `JPG`, `SVG`, `CSV`, `DXF`, `GLB`, `USDZ`, `OBJ`, `IFC`) | `planId`, `exportId`, `format`, `fileName`, `size`, `download` (`/public/v1/plans/{id}/exports/{exportId}`) |
| `report.ready` | PDF measurement report made and kept with a plan | Same shape as `export.ready` |
| `home.ready` | Home ingested via `POST /public/v1/homes` | `homeId`, `name`, `area`, `rooms`, `sandbox`, `measure` (`/public/v1/homes/{id}/area`) |
| `ping` | Test event triggered in Settings -> API | `message` |

## Headers

- `Squaremetry-Signature`: `t=<unix_seconds>,v1=<hex_hmac_sha256>`
- `Squaremetry-Event`: Event type (for example `export.ready`)
- `Squaremetry-Event-Id`: Stable UUID across retries; skip IDs already processed
- `Squaremetry-Delivery`: Unique UUID per delivery attempt

## Signature Verification Rules

1. Capture the **exact raw UTF-8 request body** before JSON parsing.
2. Parse `t` and `v1` from `Squaremetry-Signature`.
3. Reject if `Math.abs(nowSeconds - Number(t)) > 300` (5-minute replay window).
4. Compute `HMAC-SHA256(webhookSecret, `${t}.${rawBody}`)` as lowercase hex.
5. Compare with `v1` using constant-time equality (`crypto.timingSafeEqual` in Node.js, `hmac.compare_digest` in Python).
6. Return `2xx` within `10` seconds and enqueue slow downloads/processing asynchronously.

## Delivery & Retry Schedule

- Delivery timeout: `10` seconds per attempt.
- Total attempts: `8` (initial delivery + 7 retries).
- Backoff pauses between attempts: `1 min`, `5 min`, `30 min`, `2 h`, `6 h`, `12 h`, `24 h`.
- Envelope shape: `{ "id": "<uuid>", "type": "<event>", "created": "<ISO-8601 UTC>", "apiVersion": "2026-11-01", "data": { ... } }`.
