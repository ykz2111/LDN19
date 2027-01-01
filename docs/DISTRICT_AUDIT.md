# District route and interior audit

Scope: audit the existing **Marylebone campus**, **SSE Arena Wembley**, **London
Designer Outlet** and **LDO Level 4 cinema** routes and interiors before any
extension work, then add only the thresholds, public circulation or interior
details that the checks identified as missing. The controlled visual benchmark
remains the [Phase VII walk](VISUAL_BAR.md); no new district footprint was
built in this pass.

## Checks run

- `node --test tools/districtAudit.test.mjs` — threshold presence and approach
  clearance for every public room; arena foyer/bowl lift round trip and clear
  lit aisle; outlet arcade/gallery/dining/cinema lobby loop by lift and both
  escalator lanes for each adjacent pair; the full cinema visit from the street
  door through the lobby and concessions into the auditorium and back by the
  accessible route; four original outlet shopfront interiors; campus lift
  returns, named room zones and thresholds for 1F–3F public rooms.
- `node --test tools/publicAccess.test.mjs tools/wharf.mjs` — existing access,
  glazing and Wharf route/geometry regressions.
- Matched forward captures via `node tools/visualBar.mjs --metal --districts`
  using the new fixed audit cameras in `tools/verify.mjs`:
  `campus`, `m35`, `studio`, `campus-library`, `campus-cafe`,
  `campus-teaching`, `arena-square`, `night-arena`, `arena-foyer`,
  `arena-bowl`, `outlet-front`, `night-outlet`, `outlet-arcade`,
  `outlet-gallery`, `outlet-dining`, `outlet-cinema-lobby`, `outlet-cinema`.

### Campus extension check

The focused public-access, district-audit and Tuesday-plan suites passed 34/34.
They cover both directions of the 1F–2F and 2F–3F stairs, tread support, headroom,
side walls, safe arrivals, lift returns, the lecture aisles and the teaching wall.
A player-height geometry review and 960×540 / 390×844 camera projections caught
cropped signs; the resized signs and screen pass the projection checks. The new
`campus-stairs-up`, `campus-stairs-down`, `campus-lecture-entry` and `campus-lecture`
views are registered for future district captures, not part of the earlier Metal run.

## Findings and actions

| District | Existing route / interior | Gaps identified by checks or matched captures | Added in this pass | Deferred (not built here) |
| --- | --- | --- | --- | --- |
| Marylebone campus | M35 foyer, P3 Ambika, P1 print/CAT, 1F library/study, 2F café/common, 3F six seminars, 4F/5F studio/gallery, Learning Platform; all eight lift stops return to M35. | Public rooms built through the generic public-room builder had no named entry threshold; 1F–3F rooms had signs and coloured reveals but no threshold mat. | Shared named entry thresholds on P1 and 1F–3F. The campus extension adds walkable 1F↔2F↔3F stairs, a half-landing door on each route and a separate 40-seat lecture room past A3/B3. The lift remains step-free. | Stair dimensions and the teaching layout are estimates. Ambika/studio/foyer retain their existing custom thresholds. |
| SSE Arena Wembley | Street door at Arena Square, foyer with box office/refreshments, auditorium bowl with staged seating and lift choice. | Foyer and bowl had no threshold mat; bowl rows had no aisle step lights or handrails; the central aisle was walkable but visually unmarked. | Named foyer and auditorium thresholds; low-level step lights along each tier edge and guarded handrails on both aisle edges; step-free accessible wheelchair viewing bays (`x = ±7.2`), outer tier gangways & vomitory block portals, line-array PA clusters, and Arena Square of Fame flush bronze plaques & event monoliths. | Dimensions and tier counts remain representative estimates. |
| London Designer Outlet | Ground arcade, upper gallery, dining terrace and Level 4 cinema lobby and auditorium connected by lift and paired up/down escalator lanes; four original shop interiors (wagamama, Prezzo, GAP, Treatz). | Staged public levels lacked thresholds; matched `outlet-front` capture showed the portal reading almost black under the shaded canopy; escalator up/down coverage was tested only for ground↔upper pair. | Named thresholds on all levels; portal canopy soffit lights, jamb strips, brass threshold; exterior skybridge, glazed lift shaft, terrace parasols/tables, multi-level wayfinding totems, and walkable **Cabana Rio Street Food (Unit 67a)** opening off Level 2 Dining Terrace. | All unit envelopes and multi-level dimensions remain labelled estimates. |
| Jubilee Place B1 and One Canada Square | B1 shopfronts were glazed displays. The One Canada Square south porch was a revolving-door silhouette. | Florist, tailor and café were display-only. The porch had no enterable lobby. | Walkable florist, tailor, café and reception lobby, each returning to its own door. | Dimensions and tenancy are estimates. |
| The O2 Entertainment Avenue | Closed box fronts, with a Jubilee pavilion on Peninsula Square. | No walk-in restaurants and no bus standing row. | Lounge, grill, coffee and dining rooms return to the avenue. East bus stands sit clear of the dome door. | Fit-outs and shelter positions are estimates. |
| LDO Level 4 cinema lobby & auditorium | The Level 4 lift and dining-terrace escalator now land in a representative lobby and concessions room (30 × 28 m estimate): concessions counter, back bar, popcorn warmers, drinks and menu boards, box office desks, pick & mix, poster lightboxes and the Screen 1 doorway beyond. The auditorium keeps its screen, nine tiered rows, named threshold, step lights and guarded aisle handrails and is entered through the lobby doorway. | Earlier pass arrived straight in the auditorium with only a `LOBBY & CONCESSIONS · EST.` disclosure and no lobby/concessions room. | Built the representative lobby and concessions fit-out; moved the Level 4 lift and up-escalator arrival into it; connected lobby and auditorium with a labelled doorway and matching return; `districtAudit.test.mjs` now walks the full visit from the street door to the auditorium and back to the arcade by the lift. | Dimensions, finishes, stock, staff and visitor counts are estimates; no film is screened. |

## Result

All audit checks pass under Node:

```sh
node --test tools/districtAudit.test.mjs tools/publicAccess.test.mjs tools/wharf.mjs
```

The audit is limited to authored geometry, room access, thresholds and
circulation. It is not a measured 2019 survey and does not certify physical
device performance; those remain open as recorded in the
[visual bar](VISUAL_BAR.md) and [implementation progress](IMPLEMENTATION_PROGRESS.md).
