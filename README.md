# Squaremetry Agent Skills

Official open-source **AI Agent Skills** (`SKILL.md`) for floor plan authoring, residential area measurement standards, the open `.sqm` plan format, Squaremetry MCP servers, and the Squaremetry Public API v1.

Works with **Claude Code**, **OpenAI Codex**, **Cursor**, **Antigravity**, **OpenCode**, and any agent supporting the [Agent Skills](https://agentskills.io) standard.

No local desktop CAD license or Windows-only build toolchain required: every skill works cross-platform on macOS, Linux, and Windows.

---

## Install in one command

```bash
npx skills add Squaremetry/squaremetry-skills
```

Or install a single skill:

```bash
npx skills add Squaremetry/squaremetry-skills --skill squaremetry-floorplan
npx skills add Squaremetry/squaremetry-skills --skill squaremetry-norms
npx skills add Squaremetry/squaremetry-skills --skill squaremetry-api
```

Manual installation: copy any folder under `skills/` into `.claude/skills/`, `.agents/skills/`, or `.cursor/skills/`.

---

## Included Skills

| Skill | Purpose | Key capabilities |
|---|---|---|
| [`squaremetry-floorplan`](skills/squaremetry-floorplan/SKILL.md) | Floor plans, `.sqm` v1 format & MCP | Author and validate open `.sqm` JSON plans (0.1 mm integer units, centerline walls, rooms, openings, holes), connect to free (`https://api.squaremetry.com/mcp`) and OAuth (`https://api.squaremetry.com/mcp/account`) MCP servers, render 2D/3D previews, export DXF/PDF/SVG/IFC/gbXML/HPXML/RdSAP 10. |
| [`squaremetry-norms`](skills/squaremetry-norms/SKILL.md) | Residential measuring standards | Exact threshold guardrails and rule-set IDs for NEN 2580 / BBMI Meetinstructie (NL), ANSI Z765-2021 (US), WoFlV (DE), Loi Carrez & Loi Boutin (FR), RD 515/1989 (ES), Alberta RMS (CA), Superficie commerciale (IT), and UK RICS GIA, plus reproducible 3-home benchmark numbers. |
| [`squaremetry-api`](skills/squaremetry-api/SKILL.md) | Public REST API v1 & Webhooks | Production-ready TypeScript and Python integrations for `/public/v1` (`POST /area`, `POST /validate`, `POST /energy/estimate`, `GET /plans`, `POST /homes`, exports, RESO DD 2.0 / NL listing packs), `Squaremetry-Version: 2026-11-01`, error handling (`422 incomplete`, `402 other_house`), and HMAC-SHA256 webhook verification. |

---

## Quick MCP setup

Squaremetry provides two Streamable HTTP MCP servers:

- **Free calculation MCP (no login):** `https://api.squaremetry.com/mcp` (`squaremetry-area`)
- **Workspace & editor MCP (OAuth 2.1 + PKCE):** `https://api.squaremetry.com/mcp/account` (`squaremetry-plans`)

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

---

## Repository structure

```text
.
├── skills/
│   ├── squaremetry-floorplan/
│   │   ├── SKILL.md
│   │   ├── references/
│   │   │   ├── mcp-tools.md
│   │   │   └── sqm-format-v1.md
│   │   └── assets/
│   │       ├── one-room.sqm
│   │       └── two-room-home.sqm
│   ├── squaremetry-norms/
│   │   ├── SKILL.md
│   │   └── references/
│   │       ├── benchmark-v1.md
│   │       └── standards-matrix.md
│   └── squaremetry-api/
│       ├── SKILL.md
│       └── references/
│           ├── endpoints-v1.md
│           ├── webhooks.md
│           └── snippets/
│               ├── client.py
│               └── client.ts
└── tests/
    └── validate.mjs
```

---

## Run validation locally

Requires Node.js 22.18+ (for native TypeScript execution with zero external npm dependencies) and Python 3.10+:

```bash
npm test
```

The test suite validates:
1. Every `SKILL.md` YAML frontmatter (`name` matches directory, constraints, required fields).
2. All relative markdown links and referenced files across all 3 skills.
3. Every `.sqm` example file in `assets/` (wrapper, integer `0.1 mm` geometry, wall topology, room keys, opening bounds, and exact derived area calculation).
4. Syntax validity of TypeScript/Python integration snippets.

---

## Related open resources

- Open `.sqm` Format Specification & Validator: https://squaremetry.com/format/
- Squaremetry MCP Documentation: https://squaremetry.com/developers/mcp/
- Public API v1 & OpenAPI 3.1: https://squaremetry.com/developers/
- Open Floor Area Norm Benchmark (v1): https://squaremetry.com/research/norm-benchmark/
- Side-by-Side Measuring Standards: https://squaremetry.com/square-footage-rules/standards-compared/

## Fair use & license

Skills, schemas, examples, and integration snippets in this repository are licensed under the **MIT License** (see [LICENSE](LICENSE)).

Squaremetry's MCP servers and API are for measuring and drawing your own homes and those of your clients. Do not use them to build, test, train, or compare another competing product or model (see https://squaremetry.com/legal/terms/). All measuring rule sets are Squaremetry's own reading of each national standard and are always reported with their rule set ID and version.
