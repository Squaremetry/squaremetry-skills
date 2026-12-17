# Residential Measuring Standards Matrix

Side-by-side interactive guide: https://squaremetry.com/square-footage-rules/standards-compared/
Notice: All rule sets below are Squaremetry's own reading of each national standard and are always paired with their rule set ID and version.

## Supported API / MCP Norm IDs

| `norm` ID | Country / Standard | Headline Output | Wall Measurement Line | Height / Sloped Roof Rule | Balconies & Outdoor | Garages & Basements |
|---|---|---|---|---|---|---|
| `nl-meetinstructie-2019-07` | Netherlands: Meetinstructie (July 2019, NEN 2580 based) | `GOW` (plus `GOOI`, `GOGB`, `OEBR`) | Inside exterior walls; nonbearing interior partitions included | Floor counts from `>= 1.50 m` clear height; room must reach `>= 2.00 m` (over at least `4 m²` for a residential floor) | Separate category `GOGB` (never added to `GOW`) | Unheated/unfinished garage or basement < 2.0 m goes to `GOOI` or `OEBR`; stairs/voids `>= 4 m²` deducted |
| `us-ansi-z765-2021` | United States: ANSI Z765-2021 | `GLA` (Gross Living Area) | Outside of exterior walls | Minimum `7 ft` (`2.13 m`) flat ceiling; under sloped ceiling counts from `5 ft` (`1.52 m`) if at least half of finished area reaches `7 ft` | Excluded from `GLA` | Garages, unfinished spaces, and ANY level even partly below grade are excluded from `GLA` (listed separately) |
| `de-woflv-2004` | Germany: Wohnflaechenverordnung (WoFlV 2003/2004) | `WOHNFLAECHE` | Inside finished walls | `>= 2.00 m`: `100%`; `1.00 m` to `< 2.00 m`: `50%`; `< 1.00 m`: `0%` | Typically `25%` (up to `50%` in high utility value cases) | Cellars, laundries, detached storage, and garages excluded |
| `fr-carrez-1996` | France: Loi Carrez (sale, co-ownership lots) | `SURFACE` (`surface privative`) | Inside finished walls (excluding walls, partitions, door/window reveals, stairs, stairwells, ducts) | `< 1.80 m` excluded; lots under `8 m²` excluded | Excluded | Cellars, garages, and parking spaces excluded (listed separately) |
| `fr-boutin-2009` | France: Loi Boutin (rental) | `SURFACE` (`surface habitable`) | Same interior deductions as Carrez | `< 1.80 m` excluded | Excluded (including loggias, verandas, terraces) | Unconverted attics, cellars, basements, sheds, garages, common rooms excluded |
| `es-rd515-1989` | Spain: RD 515/1989 (`util` + `construida`) | `UTIL` + `CONSTRUIDA` | `util`: inside finished walls (minus pillars/ducts `> 100 cm²`); `construida`: outside facades + party wall centerline | `util`: `< 1.50 m` excluded | `util`: `50%` of outdoor up to `10%` of closed `util`; `construida`: covered outdoor at `50%` (`100%` if closed on 3 of 4 sides) | Garages and storage listed separately; optional `commonPermille` share |
| `ca-ab-rms-2024` | Alberta, Canada: RECA Residential Measurement Standard (RMS) | `RMS` | Detached/semi-detached/row (`rmsForm`: `detached` \| `attached`): outside of exterior wall at foundation; `apartment`: paint-to-paint interior | Above-grade levels `>= 7 ft` (`2.13 m`); sloped ceiling counts from `5 ft` (`1.52 m`) where room reaches `7 ft` somewhere | Decks, balconies, open-to-below excluded | Garages and any level partly below grade excluded |
| `it-superficie-commerciale` | Italy: Superficie commerciale (DPR 138/1998 annex C) | `COMMERCIALE` (rounded to whole `m²`) | Main + direct accessory rooms `100%`, including interior/exterior walls (up to `50 cm`) and `50%` of party walls (up to `25 cm`) | `< 1.50 m` excluded | `30%` up to `25 m²`, `10%` above (`15%` / `5%` if not directly linked); garden `10%` up to main area, `2%` above (total appurtenances capped at `50%` of main rooms) | Cellars/lofts `50%` linked / `25%` unlinked; garage (C/6) shown separately |
| `none` | No national standard | `AREA` | Inside walls of each room | No height deductions or weightings | Listed separately | Outbuildings listed separately |

## Additional Site / Benchmark Standard

| Standard | Country | Headline Output | Wall Line | Key Difference |
|---|---|---|---|---|
| RICS GIA (`uk-gia`, site calculator & benchmark) | United Kingdom | Gross Internal Area (`GIA`) | Inside of perimeter walls | Includes internal walls, stairs, basements, and integral garages; no sloped-roof exclusion in headline GIA (low headroom `< 1.5 m` noted separately) |

## Common Pitfalls AI Agents Make (Avoid These)

1. **Treating an ANSI Z765 walk-out basement as GLA:** Even if 90% of a floor is above ground, if ANY portion of that floor level is below grade, ANSI Z765 excludes the entire level from GLA (list it as Below-Grade Finished Area).
2. **Adding Dutch `GOGB` or `GOOI` into `GOW`:** Under `nl-meetinstructie-2019-07`, balconies (`GOGB`), unheated attached garages (`GOOI`), and detached sheds (`OEBR`) are strictly separate figures and MUST NEVER be summed into `GOW`.
3. **Applying NEN 2580's `1.50 m` rule to Germany or France:** Germany (`de-woflv-2004`) uses a two-tier `1.00 m` (50%) / `2.00 m` (100%) rule, while France (`fr-carrez-1996` and `fr-boutin-2009`) uses a hard `1.80 m` cut-off and deducts stairs and stairwells completely.
4. **Forgetting exterior wall thickness in US/IT/ES-construida:** Interior room dimensions alone understate ANSI Z765 GLA by `~8-15%` because exterior walls are included in the footprint.
