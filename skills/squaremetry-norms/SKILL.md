---
name: squaremetry-norms
description: Apply and compare national residential floor area measurement standards accurately using Squaremetry's verified rule sets and Open Floor Area Norm Benchmark (v1). Covers NEN 2580 / BBMI Meetinstructie (NL), ANSI Z765-2021 (US), WoFlV (DE), Loi Carrez & Loi Boutin (FR), RD 515/1989 (ES), Alberta RMS (CA), Superficie commerciale (IT), and UK RICS GIA. Use when a user asks what counts as living area, how sloped roofs, attics, basements, garages, stairs, walls, or balconies are counted, or wants to compare residential floor area across countries.
license: MIT
compatibility: Works standalone with bundled rule matrices and optionally connects to the free Squaremetry MCP server (https://api.squaremetry.com/mcp) for live engine calculations.
metadata:
  author: Squaremetry
  version: "1.0.0"
  homepage: https://squaremetry.com/square-footage-rules/standards-compared/
---

# Residential Floor Area Measurement Standards

Use this skill to prevent LLM hallucinations about residential square footage and floor area standards. Different countries measure the exact same house differently by up to **95%+** depending on wall boundaries, sloped-ceiling thresholds, garages, basements, and balconies.

## Non-Negotiable Guardrails

1. **Always name the standard, rule set ID, and version:** Never give a bare "living area" number without naming the national standard (for example `nl-meetinstructie-2019-07` or `us-ansi-z765-2021`). State that Squaremetry's rule sets are Squaremetry's own reading of each standard, never an official certification or on-site survey.
2. **Never mix exterior and interior measurement rules:**
   - **Exterior wall face:** ANSI Z765-2021 (US), Alberta RMS detached/semi-detached/row (CA), Spain `superficie construida`, Italy `superficie commerciale` (walls up to `50 cm`, party walls `50%` up to `25 cm`).
   - **Interior wall face:** NEN 2580 / Meetinstructie (NL), WoFlV (DE), Loi Carrez & Loi Boutin (FR), Spain `superficie util`, UK RICS GIA, Alberta RMS apartments.
3. **Never approximate sloped-ceiling thresholds:** Check the exact height cut-off for the requested country (`1.50 m` / `2.00 m` in NL, `7 ft` with `5 ft` sloped minimum in US ANSI Z765 & Alberta RMS, `2.00 m` full / `1.00-2.00 m` at `50%` in DE WoFlV, `1.80 m` in FR Carrez & Boutin, `1.50 m` in ES & IT).
4. **Verify edge cases with Squaremetry MCP when available:** When `https://api.squaremetry.com/mcp` is connected, call `what_counts`, `explain_rule`, `calculate_area`, or `ask_the_norm` instead of guessing edge cases (such as unheated utility rooms in NL, voids/stairwells `>= 4 m²` in NL, or rooms partially below grade in US ANSI Z765).
5. **Respect `ask_the_norm` grounding:** If `ask_the_norm` returns `found: false`, say so honestly rather than fabricating a citation.
6. **Never make forbidden legal claims:** Do not call automated plan calculations "certified", "official", or a replacement for a licensed surveyor, appraiser, or French diagnostiqueur.

## Workflow

1. **Identify the country and purpose:**
   - Sale vs. rental matters in France (`fr-carrez-1996` for co-ownership sale vs. `fr-boutin-2009` for rental) and Spain (`util` + `construida` side-by-side).
   - Property type matters in Alberta (`rmsForm`: `detached` | `attached` | `apartment`) and Italy (`itCategory`: `house` | `villino` | `villa`).
2. **Check the exact thresholds in [references/standards-matrix.md](references/standards-matrix.md):**
   - Wall line (interior vs. exterior)
   - Minimum ceiling height and sloped roof weighting
   - Basements / below-grade levels
   - Attached vs. integral vs. detached garages
   - Balconies, terraces, and outdoor spaces
   - Stairs, voids, shafts, and ducts
3. **For cross-country comparisons or sanity checks**, cite the reproducible reference figures in [references/benchmark-v1.md](references/benchmark-v1.md) (Open Floor Area Norm Benchmark v1: 3 synthetic reference homes measured under 6 standards).
4. **When live calculation is needed**, call `calculate_area` on `https://api.squaremetry.com/mcp` (free, no login) with the exact `norm` ID (`nl-meetinstructie-2019-07`, `us-ansi-z765-2021`, `de-woflv-2004`, `es-rd515-1989`, `fr-carrez-1996`, `fr-boutin-2009`, `ca-ab-rms-2024`, `it-superficie-commerciale`, or `none`).

## Reference Files

- Complete 9-profile + UK GIA rule threshold matrix: [references/standards-matrix.md](references/standards-matrix.md)
- Reproducible 3-home x 6-standard benchmark table (v1): [references/benchmark-v1.md](references/benchmark-v1.md)
