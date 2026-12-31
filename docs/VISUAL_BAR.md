# Visual bar · Phase VII benchmark walk

This record turns the Phase VII brief into a repeatable visual bar. The controlled
benchmark is the existing walk from **Reuters Plaza** past the six world clocks,
down the **Jubilee entrance** and its moving lanes, to **Jubilee Place B1** and the
florist/tailor shopfronts. The same bar is then applied to the existing campus,
arena, outlet and cinema routes through the [district audit](DISTRICT_AUDIT.md).

## How the bar is repeated

1. **Fix the camera and mode first.** All comparisons use the fixed gameplay
   cameras in [verify.mjs](../tools/verify.mjs), vertical gameplay FOV (52° in
   landscape), the same viewport, and **forward rendering** for the benchmark so
   silhouettes, exits and lights must survive without post-processing. A second
   post-processing stack is not added.
2. **Capture the matched baseline before editing.** Run:

   ```sh
   node tools/visualBar.mjs --metal --out /tmp/ldn19-bar-before
   ```

   The runner delegates to `tools/verify.mjs --mode forward --strict` for the
   controlled view list, then writes `visual-bar.json` with the revision,
   viewport, per-view draw calls, triangles, frame timing and a checks contract
   (zero browser errors, zero shader failures, every PNG present).
3. **Change one cause and recapture the identical set.** Compare with a saved
   baseline report:

   ```sh
   node tools/visualBar.mjs --metal --baseline /tmp/ldn19-bar-before/report.json --out /tmp/ldn19-bar-after
   ```

   Use `--districts` to add the existing campus, arena, outlet and cinema audit
   views. Use `--touch` or `--width/--height` for the same bar on the portrait
   layout. Never compare captures from different render modes as art evidence.
4. **Review the image before the assertions.** The runner proves the capture is
   reproducible; the bar is passed only when the PNGs also read correctly.

## The bar, gate by gate

| Gate | What must read in the forward gameplay camera | Benchmark views |
| --- | --- | --- |
| Silhouette & massing | Every tower face meets the pavement as a framed podium: granite/stone plinth, recessed glazed bays with mullions, projecting cornice, resolved corner piers. No window grid runs unchanged to ground. No sign floats in the middle of an opening. | `wharf`, `wharf-clocks` |
| Depth & thresholds | The canopy mouth is open; the recessed lobby glazing is transparent over a lit interior with desk/column silhouettes. Each entrance has a steel sill, dark granite landing band, drainage channel, tactile strip and 1.5 m slab grid. | `wharf`, `wharf-landing`, `wharf-ramp` |
| Ground joins & material reuse | Paving joints, thresholds and guide lines share the existing textured material library and meter UVs; no per-object material clones or new texture downloads. Tower podium relief reuses the compiled architecture slots. | `wharf`, `wharf-clocks` |
| Paving & ground contact | Slab module is legible at eye height; wet and dry states agree with the base joint lines; furniture, planters and clock bases remain grounded. | `wharf-rain`, `wharf-clocks` |
| Glazing & interiors | Lobby glass carries a reflective sheen without hiding the warm interior; B1 ceiling is panelled with a bay rhythm, shopfronts have stall risers, brass thresholds and recessed fascia signs. | `wharf-mall`, `wharf-mall-rain` |
| Lighting without bloom | At dusk the canopy interior, lobby backdrop and entry sill brighten; warm light spill is one additive instanced quad, not a second light bank. In B1, cool exterior light and fog stay outside the slab. | `wharf-night`, `wharf-ramp-up`, `wharf-rain` |
| Legible route & shops | Down/up lane indicators, comb plates, handrails and the lift read at the landing; the florist and tailor are distinguishable from their displays before reading the fascia, including with fascias hidden. | `wharf-landing`, `wharf-shop-florist`, `wharf-shop-tailor` |
| Existing district routes | Every public room has a named threshold; arena and cinema have clear central aisles with step lights and handrails; outlet levels loop by lift and both escalator lanes; the Level 4 cinema lobby and concessions open onto the auditorium through a labelled doorway; four original outlet shopfronts stay reachable. | `--districts` views |

## Captured reference set (this pass)

Matched forward captures at 960 × 540, gameplay FOV 52°, saved under
[visual-bar](visual-bar/):

| View | Baseline | After |
| --- | --- | --- |
| Reuters Plaza / Jubilee entrance (`wharf`) | ![Baseline wharf](visual-bar/wharf-before.png) | ![After wharf](visual-bar/wharf-after.png) |
| Reuters Plaza clocks and tower bases (`wharf-clocks`) | ![Baseline clocks](visual-bar/wharf-clocks-before.png) | ![After clocks](visual-bar/wharf-clocks-after.png) |
| Jubilee Place B1 concourse (`wharf-mall`) | ![Baseline mall](visual-bar/wharf-mall-before.png) | ![After mall](visual-bar/wharf-mall-after.png) |
| Evening entrance (`wharf-night`) | ![Baseline night](visual-bar/wharf-night-before.png) | ![After night](visual-bar/wharf-night-after.png) |
| LDO portal threshold (`outlet-front`) | ![Baseline outlet](visual-bar/outlet-front-before.png) | ![After outlet](visual-bar/outlet-front-after.png) |

New audit references captured for the existing routes:
[arena foyer](visual-bar/arena-foyer-after.png),
[arena auditorium](visual-bar/arena-bowl-after.png),
[outlet arcade](visual-bar/outlet-arcade-after.png),
[cinema auditorium](visual-bar/outlet-cinema-after.png).

### Forward manifest evidence

`node tools/visualBar.mjs --metal --baseline /tmp/ldn19-bar-before/report.json --out /tmp/ldn19-bar-final`
passed 11 matched forward captures with 0 browser errors, 0 shader errors and
106 browser checks (0 failed, 1 warning already present in the baseline suite).
Five-frame timings are smoke samples, not device certification.

| Benchmark view | Calls (before → after) | Triangles (before → after) |
| --- | --- | --- |
| `wharf` | 506 → 511 (+5) | 4.943M → 5.031M (+88k) |
| `wharf-clocks` | 479 → 486 (+7) | 4.808M → 4.897M (+88k) |
| `wharf-landing` | 419 → 423 (+4) | 5.414M → 5.503M (+88k) |
| `wharf-ramp` | 520 → 523 (+3) | 5.531M → 5.613M (+81k) |
| `wharf-rain` | 508 → 514 (+6) | 4.942M → 5.030M (+88k) |
| `wharf-night` | 281 → 288 (+7) | 0.826M → 0.867M (+41k) |
| `wharf-mall` | 226 → 231 (+5) | 1.121M → 1.161M (+41k) |

The extra calls are the architecture material-slot meshes and the single
instanced spill quad; triangle growth is under 2% and adds no new light,
texture file or post-processing pass.

## What this pass changed

- `wharf.js`: all-face tower podium (plinth, piers, dark recessed bays, louvres,
  portals, cornice, corner piers); transparent lobby glazing over lit reception
  silhouettes and a soffit strip; darker slab joints plus per-gate threshold
  aprons (1.5 m grid, granite landing, steel sill, drain, tactile studs, bronze
  guide lines); B1 suspended ceiling panels, bay reveals and edge bulkheads;
  shopfront stall risers and brass door thresholds; portal sign moved above the
  arch crown; B1 way-out sign hung on visible hangers; tiled stairwell walls;
  higher canopy light intensity with one instanced warm spill quad. No new
  lights, materials sources, textures files or post-processing passes.
- `outlet.js`: canopy soffit downlights, jamb light strips, door pulls and a
  brass threshold at the LDO portal.
- `publicRooms.js` / `roomBase.js`: every public room now carries a named entry
  threshold (`entry-threshold` decal plus steel sill and safety edge); arena and
  cinema auditoria add low-level step lights and guarded aisle handrails; the
  cinema records the estimated lobby/concessions disclosure.
- `tools/visualBar.mjs`, `tools/districtAudit.test.mjs`, `tools/wharf.mjs` and
  `tools/verify.mjs`: repeatable manifest runner, district audit checks, locked
  geometry regressions and new fixed interior camera views.

## Not claimed by this pass

- No independent photographic/measured survey or physical-phone performance
  run. Frame timings in the manifest are five-frame smoke samples.
- No second post-processing stack, no new offline asset downloads, no GLB or
  texture regeneration.
- The campus stairs, 3F lecture room and Cineworld lobby were added after this
  pass. See the [district audit](DISTRICT_AUDIT.md) for their separate checks;
  they are not part of the Reuters Plaza benchmark.
