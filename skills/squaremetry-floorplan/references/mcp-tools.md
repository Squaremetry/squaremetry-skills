# Squaremetry MCP Servers Reference

Documentation: https://squaremetry.com/developers/mcp/
Protocol: Model Context Protocol (Streamable HTTP, single JSON-RPC message per request; batch arrays are rejected with `400 Invalid Request`).

## Two Endpoints

| Server | Name | URL | Auth | Rate Limits |
|---|---|---|---|---|
| Calculation MCP | `squaremetry-area` | `https://api.squaremetry.com/mcp` | None (free, stateless, nothing stored) | `30 req/min`, `1,000 req/day` (shared AI platforms get `20x` session-open factor) |
| Workspace MCP | `squaremetry-plans` | `https://api.squaremetry.com/mcp/account` | OAuth 2.1 + PKCE | Free: `20/min, 300/day, 0 heavy/day`; Pro: `30/min, 1,000/day, 50 heavy/day`; Team: `60/min, 3,000/day, 200 heavy/day` |

Every session starts with an `initialize` call and reuses the returned `Mcp-Session-Id` header. Idle sessions expire after `30` minutes. Maximum request body size is `1 MB`.

## Client Configuration

### Cursor (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "squaremetry-area": {
      "url": "https://api.squaremetry.com/mcp"
    },
    "squaremetry-plans": {
      "url": "https://api.squaremetry.com/mcp/account"
    }
  }
}
```

### VS Code (`.vscode/mcp.json`)

```json
{
  "servers": {
    "squaremetry-area": {
      "type": "http",
      "url": "https://api.squaremetry.com/mcp"
    },
    "squaremetry-plans": {
      "type": "http",
      "url": "https://api.squaremetry.com/mcp/account"
    }
  }
}
```

### Claude Code CLI

```bash
claude mcp add --transport http squaremetry-area https://api.squaremetry.com/mcp
claude mcp add --transport http squaremetry-plans https://api.squaremetry.com/mcp/account
```

## Read-Only Calculation Tools (Available on Both Servers)

| Tool | Inputs | Output |
|---|---|---|
| `calculate_area` | `norm`, `unit` (`m` \| `ft`), and **exactly one** of `rooms[]` or `plan` (`.sqm` object) | `m²` & `sq ft` per category and room, rule IDs, rule set version, plus `editorLink` (when `rooms` passed) |
| `convert_units` | `value`, `from`, `to` (area: `m2`, `sqft`; length: `m`, `cm`, `mm`, `ft`, `in`) | Exact converted value (`1 ft = 0.3048 m`) |
| `explain_rule` | `norm`, optional `rule`, `lang` (`en` \| `nl`) | Plain-language explanation of one rule or full rule list with version |
| `what_counts` | `norm`, `use`, optional `height`, `unit`, `heated`, `finished`, `lang` | Living area / other indoor / excluded classification with rule and reason |
| `ask_the_norm` | `question` (2..300 chars), `lang` (`en` \| `nl`) | Up to 4 verbatim passages from Squaremetry guides with links (`found: false` if uncovered) |
| `validate_plan` | `file` (`.sqm` JSON object or UTF-8 string <= 1 MB) | `valid`, field-level errors, warnings, stored area and rule set |

## Workspace Tools (`/mcp/account` Only)

OAuth scopes: `plans:read` and `plans:export` (requested by default), plus opt-in `plans:write`, `plans:share`, `account:settings`, `account:feedback`.

| Tool | Scope | Mode | Notes |
|---|---|---|---|
| `list_plans` | `plans:read` | Read | Search plans (`limit` 1..50, optional `query`) |
| `get_plan` | `plans:read` | Read | Floors, rooms, buildings, totals, checks; `detail: "all"` adds walls, openings, stairs, furniture for `do_action` |
| `list_actions` | `plans:read` | Read | Full catalog of editor actions for `do_action` (supports `options_for`) |
| `render_plan` | `plans:read` | Read (Heavy) | PNG render (2D top, 3D angle, elevation, section) |
| `find_address` | `plans:read` | Read | Look up Dutch BAG address IDs for `set_address`, `plot_from_address`, `new_plan` |
| `export_plan` | `plans:export` | Read (Heavy for vector/BIM) | `format`: `svg`, `pdf`, `dxf` (one floor), `ifc`, `gbxml`, `hpxml`, `rdsap`, `listing`, `fml`, `sqm` |
| `make_report` | `plans:export` | Read (Heavy) | PDF measurement report (`lang`: `en`/`nl`/`de`/`es`/`fr`/`it`/`pt`, optional `timeZone`) |
| `rename_plan` | `plans:write` | Write | Renames plan as a new revision |
| `set_room` | `plans:write` | Write | Updates room `name`, `kind`, `heated`, `finished`, `height`, `unit` |
| `do_action` | `plans:write` | Write | Runs one or a sequence of editor actions atomically (`dry_run`, `request_id`, `new_plan`) |
| `undo_last` | `plans:write` | Write | Undoes or redoes the last assistant revision |
| `share_plan` | `plans:share` | Write | List, create, or revoke public view links (requires `confirm: true` + exact plan name) |
| `get_settings` | `account:settings` | Read | Default units, norm, wall thickness, ceiling height, favourite settings |
| `set_settings` | `account:settings` | Write | Updates defaults or favourite settings |
| `send_feedback` | `account:feedback` | Write | Submits user-confirmed feedback (`confirm: true`) |
| `wishlist` | `account:feedback` | Write | Reads or votes/adds to public wishlist (`confirm: true` for mutations) |

## MCP Resources (Available on Both Servers)

- `squaremetry://format/v1/schema.json` (`application/schema+json`): Official `.sqm` JSON Schema (draft 2020-12)
- `squaremetry://format/v1/spec/{lang}` (`text/markdown`): `.sqm` v1 specification (`en` or `nl`)
- `squaremetry://norms/{norm}/{lang}` (`text/markdown`): Measuring rules and sources for each supported norm ID (`en` or `nl`)
- `squaremetry://guides/{lang}` and `squaremetry://guides/{lang}/{slug}` (`text/markdown`): Measuring and editor help guides (`en` or `nl`)
