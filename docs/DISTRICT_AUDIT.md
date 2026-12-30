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
  lit aisle; outlet arcade/gallery/dining/cinema lift loop and both escalator
  lanes for each adjacent pair; cinema aisle and single accessible return link;
  four original outlet shopfront interiors; campus lift returns, named room
  zones and thresholds for 1F–3F public rooms.
- `node --test tools/publicAccess.test.mjs tools/wharf.mjs` — existing access,
  glazing and Wharf route/geometry regressions.
- Matched forward captures via `node tools/visualBar.mjs --metal --districts`
  using the new fixed audit cameras in `tools/verify.mjs`:
  `campus`, `m35`, `studio`, `campus-library`, `campus-cafe`,
  `campus-teaching`, `arena-square`, `night-arena`, `arena-foyer`,
  `arena-bowl`, `outlet-front`, `night-outlet`, `outlet-arcade`,
  `outlet-gallery`, `outlet-dining`, `outlet-cinema`.

## Findings and actions

| District | Existing route / interior | Gaps identified by checks or matched captures | Added in this pass | Deferred (not built here) |
| --- | --- | --- | --- | --- |
| Marylebone campus | M35 foyer, P3 Ambika, P1 print/CAT, 1F library/study, 2F café/common, 3F six seminars, 4F/5F studio/gallery, Learning Platform; all eight lift stops return to M35. | Public rooms built through the generic public-room builder had no named entry threshold; 1F–3F rooms had signs and coloured reveals but no threshold mat. | Shared named entry threshold (steel sill, safety edge, `entry-threshold` mat) on P1, 1F, 2F and 3F; campus test locks lift returns, zone names and thresholds. | No stairs between 1F and 3F and no dedicated lecture theatre were identified; both stay on the pending campus roadmap ticket. Ambika/studio/foyer retain their existing custom thresholds. |
| SSE Arena Wembley | Street door at Arena Square, foyer with box office/refreshments, auditorium bowl with staged seating and lift choice. | Foyer and bowl had no threshold mat; bowl rows had no aisle step lights or handrails; the central aisle was walkable but visually unmarked. | Named foyer and auditorium thresholds; low-level step lights along each tier edge and guarded handrails on both aisle edges; foyer circulation from the lift checked clear. | Full tier circulation/accessible seating positions and Arena Square activation remain on the pending arena ticket. |
| London Designer Outlet | Ground arcade, upper gallery, dining terrace and Level 4 cinema connected by lift and paired up/down escalator lanes; four original shop interiors (wagamama, Prezzo, GAP, Treatz). | Staged public levels lacked thresholds; matched `outlet-front` capture showed the portal reading almost black under the shaded canopy; escalator up/down coverage was tested only for ground↔upper pair. | Named thresholds on all four levels; portal canopy soffit lights, jamb light strips, door pulls and brass threshold; audit test exercises all three adjacent escalator pairs in both directions, the lift loop and the four shopfront interiors. | Physical multi-level retail street geometry, clear lifts/escalators beyond the representative rooms and wayfinding to the upper terraces remain on the pending outlet ticket. |
| LDO Level 4 cinema | Lift-accessible auditorium with screen and nine tiered rows; single down link to dining terrace. | Auditorium had no threshold mat, no aisle step lights or handrails, and arrives directly into the auditorium with no separate lobby/concessions room. | Named cinema threshold; step lights and handrails along both aisle edges; explicit `LOBBY & CONCESSIONS · EST.` disclosure; return link and clear central aisle locked by tests. | Dedicated public lobby and concessions fit-out remain on the pending Cineworld ticket. |

## Result

All audit checks pass under Node:

```sh
node --test tools/districtAudit.test.mjs tools/publicAccess.test.mjs tools/wharf.mjs
```

The audit is limited to authored geometry, room access, thresholds and
circulation. It is not a measured 2019 survey and does not certify physical
device performance; those remain open as recorded in the
[visual bar](VISUAL_BAR.md) and [implementation progress](IMPLEMENTATION_PROGRESS.md).
