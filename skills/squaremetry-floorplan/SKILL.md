---
name: squaremetry-floorplan
description: Create, edit, validate, render, and export residential floor plans using the open Squaremetry .sqm format (v1) and Squaremetry MCP servers (free calculation server at /mcp and OAuth workspace server at /mcp/account). Use whenever the user asks to generate a .sqm floor plan, convert rooms or measurements into a floor plan, check a .sqm file, connect an AI agent to Squaremetry MCP, or export a plan to DXF, PDF, SVG, IFC, gbXML, HPXML, or RdSAP 10.
license: MIT
compatibility: Works cross-platform (macOS, Linux, Windows). Requires no desktop CAD license. Uses Streamable HTTP MCP (https://api.squaremetry.com/mcp) and UTF-8 JSON (.sqm).
metadata:
  author: Squaremetry
  version: "1.0.0"
  homepage: https://squaremetry.com/format/
---

# Squaremetry Floor Plan & MCP Authoring

Use this skill to author valid open `.sqm` floor plan files and drive Squaremetry's MCP servers without hallucinating schema fields, units, tool names, or protocol details.

## Non-Negotiable Guardrails

1. **Integer `0.1 mm` units only in `.sqm`:** Every coordinate, wall length, wall thickness, opening offset, opening width, and ceiling height inside a `.sqm` file MUST be a whole integer in `0.1 mm` units (`1 m = 10000`, `1 ft = 3048`, `1 in = 254`). Never write floating-point meters or feet inside `project.floors`.
2. **Centerline wall math:** Walls run from `a` to `b` on their **centerline** (`x` increases right, `y` increases down). To achieve an exact interior room size of `W x L` bounded by walls of thickness `T`, offset centerlines outward by `T / 2` on each side (for example, a `4.0 x 5.0 m` room inside `300 mm` walls places centerlines from `-1500` to `41500` in `x` and `-1500` to `51500` in `y`).
3. **Closed topology without dangling T-junctions:** Split any wall where an interior partition meets an exterior wall so all walls share exact endpoint vertices. Room keys use sorted wall IDs prefixed with `f:` (for example, `f:s1+s2+s3+s4`).
4. **Never invent derived areas:** `derived` is optional and never authoritative. If you modify geometry, either omit `derived` or recompute it via `calculate_area` / `POST /public/v1/area`. Always state the rule set ID and version alongside any reported area, and note that rule sets are Squaremetry's own reading of the standard.
5. **Single-message Streamable HTTP MCP only:** Never send JSON-RPC batch arrays to `/mcp` or `/mcp/account` (batches return `400 Invalid Request`). Always send `initialize` first and pass the returned `Mcp-Session-Id` header on subsequent calls.
6. **Confirm destructive/external MCP actions:** When using `share_plan`, `send_feedback`, or `wishlist` mutations on `/mcp/account`, show the exact details to the user first and obtain explicit confirmation before passing `confirm: true`.
7. **Fair use:** Use Squaremetry MCP and `.sqm` tooling only for measuring and drawing your own homes or those of your clients. Never use the server or its results to build, test, train, or benchmark a competing product or model.

## Decision Tree: Which Workflow to Use

- **User gives room dimensions and wants quick area + editor link (no login):**
  Call `calculate_area` on `https://api.squaremetry.com/mcp` with `rooms`, `unit` (`m` or `ft`), and `norm`. Return the `editorLink` so the user can open the exact rooms in Squaremetry.
- **User wants to inspect or validate an existing `.sqm` file:**
  Call `validate_plan` on `https://api.squaremetry.com/mcp` (accepts parsed JSON object or raw UTF-8 string up to 1 MB; nothing is stored).
- **User wants you to generate a `.sqm` file locally from scratch:**
  Read [references/sqm-format-v1.md](references/sqm-format-v1.md) and start from [assets/one-room.sqm](assets/one-room.sqm) or [assets/two-room-home.sqm](assets/two-room-home.sqm). Validate the output with `validate_plan` or the official JSON Schema (`https://squaremetry.com/format/v1/schema.json`).
- **User wants to edit, render, or export plans in their Squaremetry workspace:**
  Connect to `https://api.squaremetry.com/mcp/account` (OAuth 2.1 + PKCE). Follow the read-act-verify loop below.

## Workspace Edit Workflow (`/mcp/account`)

1. **Discover:** Call `list_plans` to find the target plan UUID, then `get_plan` with `detail: "all"` to read floor IDs, wall IDs, room IDs, and openings.
2. **Discover actions:** Call `list_actions` (optionally with `options_for` for furniture/element IDs) before calling `do_action`. Never guess action names or payloads.
3. **Preview safely:** Call `do_action` with `dry_run: true` first when making multi-step edits, then execute with a unique `request_id` for idempotency. Every write creates a new revision reversible via `undo_last`.
4. **Visually verify:** Call `render_plan` (2D top view, 3D angle, elevation, or section) to inspect the result before exporting.
5. **Export or report:**
   - Ensure every room has a non-empty `name` before calling `make_report` (required since API version `2026-11-01`).
   - Use `export_plan` with `format` in `svg`, `pdf`, `dxf` (single floor), `ifc`, `gbxml`, `hpxml`, `rdsap`, `fml`, `listing`, or `sqm`.

## Reference Files

- Complete `.sqm` v1 schema rules, coordinate math, room uses, wall kinds, openings, and holes: [references/sqm-format-v1.md](references/sqm-format-v1.md)
- Full catalog of all 22 MCP tools, scopes, rate limits, resources, and client configs (Cursor, VS Code, Claude Code): [references/mcp-tools.md](references/mcp-tools.md)
- Verified starter templates: [assets/one-room.sqm](assets/one-room.sqm) and [assets/two-room-home.sqm](assets/two-room-home.sqm)
