# Open Squaremetry Plan Format (`.sqm` v1)

Official specification: https://squaremetry.com/format/ (CC BY 4.0)
Official JSON Schema (draft 2020-12): https://squaremetry.com/format/v1/schema.json (MIT)
Media type: `application/vnd.squaremetry+json` (UTF-8 JSON; `application/json` also accepted)

## Top-Level Wrapper

```json
{
  "format": "squaremetry-plan",
  "version": 1,
  "savedAt": "2026-12-16T12:00:00.000Z",
  "project": {
    "schemaVersion": 1,
    "id": "my-plan-id",
    "name": "My Home",
    "units": "metric",
    "normProfile": "nl-meetinstructie-2019-07",
    "floors": []
  }
}
```

- `format`: MUST be `"squaremetry-plan"`.
- `version`: MUST be `1` (wrapper version).
- `savedAt`: Optional ISO 8601 UTC timestamp.
- `project.schemaVersion`: MUST be `1`.
- `project.units`: `"metric"` or `"imperial"`.
- `project.normProfile`: One of `nl-meetinstructie-2019-07`, `us-ansi-z765-2021`, `de-woflv-2004`, `es-rd515-1989`, `fr-carrez-1996`, `fr-boutin-2009`, `ca-ab-rms-2024`, `it-superficie-commerciale`, or `none`.
- `derived`: Optional snapshot of computed areas (`ruleSet`, `computedAt`, `main`, `totals`). Never treat `derived` as source of truth after geometry edits.

## Exact Integer Units (`0.1 mm`)

Never use decimals for lengths, coordinates, or areas inside `.sqm`.

| Real-world unit | `.sqm` integer value |
|---|---:|
| `1 mm` | `10` |
| `1 cm` | `100` |
| `1 m` | `10000` |
| `1 inch` | `254` |
| `1 foot` | `3048` |
| `1 m²` (in `derived`) | `100000000` (`(0.1 mm)²`) |

Coordinate axes: `x` increases to the right, `y` increases downward.

## Floor Object (`project.floors[]`)

Each floor requires:
- `id`: Unique string (for example `"f1"`).
- `name`: Human-readable floor label (for example `"Ground floor"`).
- `level`: Integer floor level (`0` ground, `1` first, `-1` basement).
- `elevation`: Integer elevation in `0.1 mm` (`0` for ground floor).
- `defaultHeight`: Integer default ceiling height in `0.1 mm` (for example `26000` = `2.60 m`, `24384` = `8 ft`).
- `walls`: Array of wall segments.
- `rooms`: Object keyed by loop ID (for example `"f:s1+s2+s3+s4"`).
- `holes`: Array of cutouts (stairwells, voids, shafts, lifts, columns). Use `[]` if none.
- `openings`: Array of doors, windows, and wall passages. Use `[]` if none.

## Walls (`floors[].walls[]`)

```json
{
  "id": "s1",
  "a": { "x": -1500, "y": -1500 },
  "b": { "x": 41500, "y": -1500 },
  "thickness": 3000,
  "kind": "exterior",
  "prov": { "src": "laser", "tol": 20 }
}
```

- `a`, `b`: Centerline start and end coordinates (`0.1 mm` integers).
- `thickness`: Wall thickness in `0.1 mm` (typical exterior `3000` = `300 mm`, interior nonbearing `1000` = `100 mm`, loadbearing `2000` = `200 mm`).
- `kind`: One of `exterior`, `party`, `loadbearing`, `nonbearing`, `half`, `railing`, `knee`.
- `prov` (optional provenance): `{ "src": "measured" | "laser" | "drawing" | "scan" | "assumed", "tol"?: number }`.

### Centerline-to-Interior Math

For a rectangular room with interior width `W` and interior depth `D`, bounded by exterior walls of thickness `T`:
- Half-thickness `h = T / 2`.
- Wall centerlines form the rectangle from `(-h, -h)` to `(W + h, D + h)`.
- Example (`W = 40000`, `D = 50000`, `T = 3000`, `h = 1500`): centerlines run from `(-1500, -1500)` to `(41500, 51500)`. Interior span = `41500 - (-1500) - 3000 = 40000` (`4.00 m`).

## Rooms (`floors[].rooms{}`)

Rooms are keyed by their wall-cycle ID: `f:` followed by the lexicographically sorted wall IDs joined with `+` (for example `"f:s1+s2+s3+s4"`).

```json
"f:s1+s2+s3+s4": {
  "name": "Living room",
  "fn": "living",
  "highest": 26000
}
```

- `name`: Room display name (required on every room if generating a measurement report under API version `2026-11-01`).
- `fn`: Room function (`living`, `bedroom`, `study`, `kitchen`, `bathroom`, `toilet`, `hall`, `landing`, `closet`, `meter_cupboard`, `stair_closet`, `utility`, `pantry`, `laundry`, `boiler`, `attic`, `storage_attic`, `basement`, `garage`, `bike_storage`, `storage`, `conservatory`, `other`).
- `highest`: Highest ceiling height in `0.1 mm`.
- Optional flags relevant to national standards: `heatedOrInsulated` (boolean, NL; note that REST/MCP flat room inputs use `heated`, while `.sqm` room objects use `heatedOrInsulated`), `finished` (boolean, ANSI Z765).

## Openings (`floors[].openings[]`)

```json
{
  "id": "o1",
  "wallId": "s1",
  "kind": "door",
  "at": 21500,
  "width": 9000,
  "swing": "left-in"
}
```

- `wallId`: Must match an existing wall `id` on the same floor.
- `kind`: `"door"`, `"window"`, or `"opening"`.
- `at`: Distance from wall point `a` to the **center** of the opening along the wall (`0.1 mm` integer). Ensure `at - width / 2 > wall.thickness / 2` and `at + width / 2 < wallLength - wall.thickness / 2` so the opening does not clip into corner junctions.
- `width`: Clear opening width in `0.1 mm` (for example `9000` = `900 mm` door, `12000` = `1200 mm` window).
- `swing`: For doors, one of `left-in`, `right-in`, `left-out`, `right-out`.

## Privacy Note

A `.sqm` file does not require an address, owner name, GPS coordinates, or photos. Only include `project.survey` metadata if the user explicitly asks to embed report address details.
