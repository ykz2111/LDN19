# Phase VII · London at walking height

**Art direction and production plan · 29 December 2026**

Start with Canary Wharf. Bring the walk from Reuters Plaza through the Jubilee entrance to the first two B1 shopfronts up to Wembley’s standard. Then take that same walk further, aiming for the material detail, lighting and human movement of a high-end real-time game. Use it to decide what to carry into the Thames, Regent’s Park, Marylebone and Wembley itself.

The pictures below are **current game captures**. The work proposed here is still to be built. The [phase audit](IMPLEMENTATION_PROGRESS.md) distinguishes the playable game from the expansion brief.

## What the camera tells us

### The benchmark · Olympic Way

![Olympic Way in forward rendering. Brick bays, paving, the BOXPARK entrance, pedestrians and the arch form distinct layers.](phase-vii/02-olympic-way-mid-day--forward.png)

The eye can follow the paving joint across the foreground, a person through the middle distance and the arch beyond. Window reveals alternate between light and dark. BOXPARK has a bright opening under a dark fascia. These cues still work with post-processing off. Use this stretch for comparison. Wembley also has sparse plazas and unfinished interiors.

### The first target · Canary Wharf station

![Canary Wharf in forward rendering. The entrance ribs and roundel read clearly against flat window grids and an open plaza.](phase-vii/wharf--forward.png)

Keep the silver canopy silhouette, red circle and the view through to One Canada Square. The paving currently offers little sense of scale. The façade grid continues almost unchanged to the pavement. The signs stack in the same sightline. At night, rectangles light up high on the towers while the escalator mouth stays dark. The first improvement should be visible in the bottom half of this picture.

### The second target · the mall

![Jubilee Place in forward rendering. Repeated shelves and identical ceiling strips run to the vanishing point.](phase-vii/wharf-mall--forward.png)

Cover the fascia text. The florist and tailor currently look like two branches of the same shop. Give the florist a low cluster of buckets, wet stone and translucent wrapping. Give the tailor a tall, warm window with a hanging jacket, a rail and a fitting mirror. Make a visitor able to name both businesses before reading either sign.

## Pass A · Reach Wembley quality

### A1 · Establish one repeatable walk

Use the main entrance, its lift and two adjacent shop bays as the first deliverable. Keep every other gate operational. Start at the six clocks, cross the forecourt, look up under the ribs, descend the moving lane, turn at the ticket barriers and reach the florist. Return by lift. Repeat in clear daylight, rain and evening. Keep the route readable without the HUD.

- Use the **threejs-reference-reading** and **threejs-camera-direction** skills for reference work. Gather dated, permitted eye-level views of the canopy from front and side, a glazed tower base, the clock line, the escalator landing and a shop threshold. Log date, source, reuse rights and inferred dimensions in [LONDON_ATLAS.md](LONDON_ATLAS.md). The estate map anchors layout. It cannot establish the shape of a glazing joint.
- Match the playable camera first. The walker’s eye is approximately 1.68 m above the floor, with a 52° vertical field of view on landscape screens and 68° in portrait. Match parapets, door heads and vanishing lines before adjusting materials. Keep the November 2019 setting and the exceptions in the expansion brief.
- Use the fixed views at the end of this guide. Keep screenshots from the same commit, camera, weather, render mode and viewport together. Record adaptive scale, time, seed and crowd state for future comparisons. The current harness controls the camera and selected weather states. Actor and water motion still advance.

**Review gate** — A wide view shows the entrance and its route from the clocks. At the landing, a player can distinguish the down lane, up lane and lift. From B1, the exit is legible through the crowd.

### A2 · Give buildings thickness and join them to the ground

Use **threejs-procedural-architecture** for the podium and towers and **threejs-procedural-geometry** for the canopy, handrails and escalators.

1. Keep positions and floor openings in [wharfPlan.js](../src/wharfPlan.js). Derive the deck cut, steps, guards, movement limits, signs and map pins from the same gate definition. The estate root already applies the 4,000 m offset. Convert south to negative Z once.
2. In [wharf.js](../src/wharf.js), replace one ground-floor grid with a recessed lobby. Build the opening through the backing wall, then add a return, soffit, door jamb, floor mat, transom and the first few metres of interior. Keep the security line visible where a lobby is closed to the player. Reserve the walking envelope before placing bins or planters.
3. Use the existing plan, compilation and material steps in [buildings.js](../src/buildings.js) and [proceduralArchitecture.js](../src/proceduralArchitecture.js). Add a curtain-wall bay with a recessed pane, projecting aluminium cap, opaque spandrel and resolved corner. Keep One Canada Square’s pyramid and use distinct bay widths and podium heights for its neighbours. Use the tower example in the architecture skill to plan exposed edges and reserved openings.
4. Build the canopy glass and metal ribs along one curved section. Add shoe plates, gaskets, panel seams, side returns and a drainage channel where the glass lands. Fit the handrails to the tread profile. Give the moving lanes visible tread motion synced to the belt speed. Check that the escalator still works unattended.
5. Inspect front-facing clay from the walk and four oblique angles. Check the sides, underside and roof junction. Raycast every landing and repeat the lift test in both directions. Check the docks too. The two decorative spans in the current scene sit away from the mapped crossing to West India Quay. Resolve their shore connections or clearly mark them as scenery.

**Review gate** — A sideways step reveals depth in the lobby and glazing. Every rib meets a support, every railing follows a deck, and the flooring continues to the last tread. No sign floats in the middle of the opening.

### A3 · Reuse Wembley’s material library

The main Wharf boxes are collected into a standard material and an unlit batch. A blue instance colour currently has to stand in for several kinds of glass. The Thames structures similarly share a single roughness value. Split geometry by surface type and spatial cell before adding more detail.

- Pass the shared surface library from [BootScene.js](../src/scenes/BootScene.js) into the district builders. Preserve a minimal fallback for the standalone geometry tests. Use [surfaceBoxes.js](../src/surfaceBoxes.js) for metre-scaled mineral faces and contact strips. Keep metal fittings instanced. Reuse shared maps and dispose only resources owned by the district.
- Use **threejs-procedural-materials** and **three-js-texture-management**. Start with the local stone, granite, concrete, brushed metal and glass in [textures.js](../src/textures.js) and [photoSurfaces.js](../src/photoSurfaces.js). Use real slab dimensions for UVs. Give Wharf pale cut stone and metal joints, leaving Wembley’s herringbone pattern on Olympic Way.
- Load colour as sRGB. Keep normal, height, roughness and occlusion data linear. Check that repeats are applied once across all maps. Test one missing map and the existing procedural fallback. Add height relief selectively to paving where it survives a low viewing angle.
- Give polished metal a narrow moving highlight, rough paving a broad one and glass a reflected sky with a darker room behind it. Use opaque reflective glazing above pedestrian level and reserve transparency for the canopy and shop windows where players see through it.

**Review gate** — A slow sideways walk in forward mode shows three distinct highlight shapes. Tile size holds across the deck seams. Lift sills, bollards and planter feet stay grounded in shade.

### A4 · Light the route and put people on it

Use **threejs-lighting-and-gi**, **threejs-shadow-systems** and **threejs-gameplay-systems**.

- Carry the existing sun and sky direction in [way.js](../src/way.js) into the canopy and tower materials. Test in low, glancing light. Wharf’s big box batches currently receive shadows without casting them. Add simple opaque caster geometry for the podium, mullions and canopy supports. Keep glass and shelf contents out of the expensive shadow pass.
- Check [contactLight.js](../src/contactLight.js) on first entry from Wembley. Its cache key can stay at the same street value while a new district is created. Bind newly visible materials on district or cell changes. Check the first visit and the return from Baker Street under identical lighting.
- Extend the existing pool of nearby lights and pavement spill in [streetLighting.js](../src/streetLighting.js) and [way.js](../src/way.js). Under the canopy, a warm strip should light the tread noses and the underside of the steel. At B1, use a dedicated retail lighting context while keeping the estate and its collision active. Blend from cool daylight to warm shop light along the descent. The current covered flag stops precipitation and outdoor slip but leaves the street lighting active.
- Introduce one small commuter loop from the clocks to the gates and one pair pausing at a display. The current twelve estate figures are local to the scene and some drift around fixed points. Reuse [population.js](../src/population.js), [crowdMotion.js](../src/crowdMotion.js) and [crowdBatches.js](../src/crowdBatches.js). Pass floor and lane information to the walker. Keep the queue outside the lift exit and avoid steering into the opposite escalator lane.

**Wembley parity gate** — Review the full walk in forward rendering. Check recesses, pavement scale, foot shadows and a readable route at night. Switch bloom off. Light must remain on the steps. Hide the signs. The two shops should still be distinguishable. Only then extend the kit to the other three gates.

## Pass B · Push the same walk towards AAA quality

The art direction is a cold November transition from day to evening. Use cool silver and slate on the skyline, warm interiors behind dark frames, and a few strong red transport cues. The light nearest the player should explain where to go. Preserve Wembley’s brick warmth, the river’s open sky and the park’s softer colours.

### B1 · Detail the places a player can touch

Use **threejs-asset-pipeline** and **threejs-gltf-loading** for the special pieces. Start with one clock, a canopy foot, one escalator end and the shop windows. Build or license a small set of high-quality meshes, record provenance, dimensions, pivots, collision shapes and texture rights, then package everything for offline use. Check the bundled loader and decoder paths before choosing a compressed format.

- **At arm’s length** give the clock a lens, rim, recessed face, separate hands and a bolted base. Check the six faces against dated reference material. Give the escalator a comb plate, contrasting edge, rubber return and brushed trim. Break up roughness where hands, shoes and maintenance change a surface.
- **Across the plaza** keep the opening depth, shadow line, main mullions, room silhouettes and changing blind heights. Bake fine fasteners and ribs into normal and occlusion maps once their silhouettes disappear. Vary occupied rooms in plausible groups by floor and time of day.
- **Across the dock** preserve the pyramid, skyline gaps, stepped roofs and large alternating light values. Simplify the window assemblies before they shimmer. Use projected pixel size and separate enter/leave thresholds. A distant building must have the same silhouette and lit floors as its close version.

Review the switch by walking backwards and then turning quickly. Reject visible changes to roof shape, doorway size, lighting pattern or contact with the ground.

### B2 · Make reflections and weather describe the place

Use **threejs-lighting-and-gi**, **threejs-precipitation-surfaces** and **threejs-water-optics**.

1. Establish direct light, sky fill and occlusion in a neutral material view. Check the same grey surface outside, under the canopy and in the mall. The underside should darken as the sky becomes occluded. Bake soft indirect light for the fixed ceiling, shop recesses and columns. Keep one movable light budget for people and doors. Prevent light leaking through the slab between street and B1.
2. Use a prefiltered, locally captured environment for tower glazing. Test a box-projected reflection probe in the shop corridor and a separate one outside. Blend between volumes along the ramp. Reserve a planar reflection for a broad, visible water surface. The existing dock uses coloured geometry. Prototype a calmer dock preset with the shared [waterOptics.js](../src/waterOptics.js) material. Hide the water during reflection rendering and count that extra pass.
3. Use [groundWeather.js](../src/groundWeather.js) as the single source for water film, pooling, ice and snow. Replace the visible circle and rectangle overlays with masks based on slab joints, slopes, kerbs, cover and drains. Leave a dry patch under the canopy, beads along the glass seams and a short damp track inside the doors. Keep B1 clear of falling rain and snow.
4. Observe the red roundel from a low oblique angle. In rain it should produce a broken, view-dependent streak across wet stone that stops at a dry joint. Turn away and back. Reject sudden reflection loss, a second sun or a bright seam at the waterline.

### B3 · Give the crowd weight and intent

Use **threejs-procedural-animation** and **game-ai**. Build a short arrival sequence around a train-sized pulse of commuters. One worker checks the time, two colleagues separate at a turn, a person folds an umbrella at the threshold and a shopper steps aside to browse. Drive this with local schedules until the rail extension supplies real arrival events.

Use shared rigs with coats, bags, hair and shoe variations. Match stride distance to travel speed, lock the stance foot and transfer riders to the moving step until they reach the landing. Use gaze shifts before turns and brief pauses at route decisions. Pool nearby actors and use simpler animated batches farther away. Record the busiest descent on a phone-sized screen and check for sliding feet, clipped handrails, identical phases and blocked doors.

### B4 · Keep the image stable in motion

Use **threejs-temporal-stability**, **threejs-image-pipeline** and **threejs-exposure-color-grading**. Capture a slow pan across the mullions, the moving escalator, an umbrella crossing a sign and a quick turn out of B1.

- Compare the direct view, lighting, history, pregrade and final output in [postfx.js](../src/postfx.js). The current history reprojection uses camera and depth. Test a reactive mask on moving people, water, glass and displays before investing in object motion vectors. Reduce history only where the previous sample cannot be trusted. Reset it on lifts and teleports.
- Check a thin chrome line and bright shop lettering at oblique angles. Filter undersized highlights, preserve the stroke width of signage and check mip transitions. Keep the existing single AgX output transform. Tune exposure transitions and restrained glow last. A bright sign should retain its lettering and throw light onto the framing.
- Run the same route with post-processing disabled. If a silhouette, exit or gameplay cue disappears, fix the geometry, material or light that owns it.

## What transfers to the other phases

### I · Regent’s Park

Keep the bridge lattice and lake reflection. The repeated faceted crowns dominate the skyline. Use **threejs-procedural-vegetation** for bare plane-tree branch structures, sparse ochre crowns, reed clumps, patchy grass and leaf litter gathered against walls. Preserve silhouettes across the existing 128 m cell boundaries. In [regentsPark.js](../src/regentsPark.js), the grass sheet extends beneath the lake. Check that the deepest wave trough stays clear of turf, then shape a basin using the same shoreline as collision. Keep the birds and reflection plane at the water datum. Validate with `bridge`, `park-rain` and `park-snow`.

### II · Marylebone campus

Settle the new footprint, floor heights and accessible route first. Reuse the canopy and concrete joint work for M35. Give the Learning Platform a roof that changes the light on the floor, then test the yellow studio floor, model benches and mezzanine shadows. Use `campus`, `m35`, `studio` and `p3`. Photograph or capture each doorway from both sides to verify headroom and wayfinding.

### III · Wembley

Bring the better window depth, shadows and crowd work back to the original district. Verify the arch’s vertical dimension after tilt and rebuild its diaphragm spacing before refining cable highlights. Populate Arena Square with activity around specific entrances. For the outlet, agree the public circulation and floor openings before expanding the retail kit. Use `stadium-front`, `pitch`, `arena-square` and `outlet-front`. The old `10-ldo-row` camera faces across Lakeside Way.

### IV · Thames Walk

From City Hall, retain the reading of two towers and blue suspension links. Cut real arches, recess the windows, build projecting stone courses and articulate the upper steel walkways. Give the foreground quay coping, drainage slots, worn fixings and lighter splash marks at the wall. Add a market queue and walkers who stop at the rail. Use **threejs-atmosphere-aerial-perspective** to separate the far bank from the crossing in damp air. Test `thames-tower`, `thames-glass`, `thames-night` and `thames-rain`. Check the moving boats and their wakes together from both banks.

## What to measure before adding detail

The 960 × 540 desktop review used Chromium with Metal requested. In the sampled forward frame, the Wharf entrance took 429 draw calls, 369 from the estate itself. Olympic Way took 302 overall. These are individual samples from an adaptive run. The camera content, culling and shadow updates differ. Use this evidence to start profiling the estate. It gives no reliable frame-rate comparison.

1. **Batch the existing scene first.** Use **threejs-performance**. Group repeated lights, rail posts, benches, clocks and shelf stock by material and cell. Atlas repeated labels with padded mip levels. Check the named Canary Wharf group in the profiler. Keep individual culling for large structures. Require the same forward image and fewer submissions before spending the savings.
2. **Stream detail where it matters.** Follow the park’s 128 m cell model. Separate permanent skyline and collision from detailed façades, retail props and pedestrians. Load B1 on approach to a gate. Keep both tiers visible through the stair opening. Unload the distant tier after leaving its visibility range. Test ten repeated district visits and confirm that unique geometry, texture and render-target counts settle after warm-up.
3. **Choose tiers by what the player sees.** Keep silhouettes, entrances, stair edges, transport colours and route signs on every tier. Auto can use near-field reflections and a limited shadow pool. Cinematic adds higher-detail façades, interiors and reflection resolution. Performance and mobile use baked indirect lighting, prefiltered probes, smaller texture variants and fewer distant animated actors. Preserve the existing direct WebGL fallback in [scene.js](../src/scene.js) and preferences in [quality.js](../src/quality.js).
4. **Account for memory.** Package mipmapped KTX2/Basis variants only after testing local transcoder support and fallback. Inventory the colour and depth targets, both history buffers, bloom chain, shadow maps and water reflection separately. Record decoded texture sizes alongside download sizes. Keep the current local assets working offline.
5. **Measure on the intended machines.** Target 60 FPS at 1080p on RTX 3060-class desktop hardware and 30 FPS on a physical phone, equivalent to about 16.7 ms and 33.3 ms per frame. Use a proposed 30 s warm-up and three 60 s walks per profile. Record actual resolution scale, CPU and GPU timings where available, median, p95, loads and stalls. Measure the cold first visit separately. Browser animation intervals include scheduling. The current five-frame sample makes p95 the slowest of five values. Extend the recorder before claiming sustained performance.

## Reproduce the review

Use **web-game-playtest** for inputs and **threejs-visual-validation** for captures. Run from the repository root with recent Node and local Chromium. These examples use Metal on macOS. Omit `--metal` for the software renderer and allow a longer timeout. Use a new output directory for each revision.

### Compare the districts

```sh
node tools/verify.mjs --metal --strict --timeout 360000 --mode both \
  --width 960 --height 540 --profile --journey \
  --views station-front,02-olympic-way-mid-day,04-boxpark-exterior,stadium-front,outlet-front,bridge,park-rain,campus,studio,thames-tower,thames-night,wharf,wharf-landing,wharf-rain,wharf-night,wharf-clocks,wharf-mall,wharf-mall-rain \
  --out /tmp/ldn19-vii-review
```

`--mode both` adds a direct render for views marked `compare` in [verify.mjs](../tools/verify.mjs). Use `--mode forward` for direct captures of every selected view. The three embedded PNGs came from the direct path in the desktop review. Do not compare screenshots from different render modes to judge an art change.

### Inspect structure and touch controls

```sh
node tools/verify.mjs --metal --strict --timeout 360000 --inspect \
  --width 800 --height 450 \
  --views station-front,wharf,wharf-landing,wharf-clocks,wharf-mall-rain,bridge,thames-tower \
  --out /tmp/ldn19-vii-inspect

node tools/verify.mjs --metal --strict --timeout 360000 --touch --journey \
  --mode forward --width 390 --height 844 \
  --views station-front,bridge,wharf,wharf-landing,wharf-mall-rain,thames-tower \
  --out /tmp/ldn19-vii-portrait
```

Inspection produces forward, slightly rotated and single-sided clay frames. Clay also overrides transparent surfaces, so inspect canopy transparency and water in the normal render. Repeat at 844 × 390 for landscape controls. The input replay covers the existing journey. The Wharf actions are tested through game state. Add a real input replay of the full clocks-to-mall walk as the first Pass A test.

### Sign-off checklist

- [ ] Save the revision, reference rights, settings, matched captures, slow pan and a busy walking sequence in the phase record.
- [ ] Walk the complete route and its reverse at street and B1 levels with keyboard and touch. Check lifts, both escalator lanes, collisions, queues, signs and handrail support.
- [ ] Compare clear, evening, rain and snow at both ends of a lift journey. Check wetness, shadows and reflection alignment with post-processing on and off.
- [ ] Check the mall and street for light leaking through the ceiling. Test the direct Wembley-to-Wharf visit as well as a return via Baker Street.
- [ ] Run the seven Node checks in [IMPLEMENTATION_PROGRESS.md](IMPLEMENTATION_PROGRESS.md) and the strict browser suite. Inspect the screenshots even when assertions pass.
- [ ] Attach sustained target-device measurements and document remaining compromises before extending the visual treatment to the rest of the city.

### Capture contract and validation

Use the [Wharf photo register](LONDON_ATLAS.md#wharf-photographic-reference-and-reuse-register--checked-2026-12-29) for external references. Parity uses the gameplay lens, including suite exceptions. For cinematic framing only, append a repeatable option such as `--cinematic-fov wharf=42 --cinematic-fov wharf-mall=58`. Angles are vertical degrees. Each overridden filename includes its lens. Compare `cameraInfo.gameplayFov` and `cameraInfo.fov` in report.json. Cinematic depth of field, motion blur, god rays and the full volumetric chain each remain a separate future pass.

```sh
node tools/verify.mjs --strict --timeout 360000 --mode postfx --motion \
  --views wharf,wharf-landing,pom-paving,cloud-deck --out /tmp/wharf-motion
node --test tools/visual.test.mjs
```

The optional motion run resets history once per sequence, warms four frames, then renders eight consecutive 1/60 s resolves with local yaw increments of about 0.3 output pixels at centre. Scene updates pause during the sweep. The visible cloud deck's shared weather clock steps from zero at 60 Hz, including precipitation. The starting crowd and adaptive scale can vary between runs. Check the recorded scale before comparing. Inspect mullions, oblique Olympic Way paving and clouds in the numbered PNGs. The flicker PNG shows the largest absolute consecutive display-luma difference at each pixel, amplified 8× and clipped to white. The report retains unscaled peak-delta percentiles. Moving edges and rain also register, so review the sequence before attributing shimmer.

Frame zero supplies two half-float readbacks of the same visible crop after sharpening and bloom. Pre-tonemap is scene-linear before exposure. Pregrade is linear after AgX and exposure, before grading, sRGB and dither. Both report Rec. 709 luminance and local RMS contrast (population standard deviation within non-overlapping 8×8 tiles, including partial edges) at p1, p5, p50, p95 and p99. Check shadow crush, highlight loss and flat patches against a matched baseline. Readback cost is outside the frame benchmark.

### Physical phone gate

On a physical handset open the game from a trusted server including the tools directory with `?phoneCheck=MODEL` (supply the actual model). Record OS, browser, build, thermal state and cold first visit separately. Select a quality profile and tap **Start phone walk** at the clocks. Warm up for 30 seconds, then repeat the A1 loop once per minute for three minutes. Keep the tab visible and orientation fixed. Save the JSON and repeat per profile. Reject idle runs by checking sampled positions and floor changes. Record stalls and inspect the slowest descent with platform profiling tools when available.

The recorder logs one-second position, buffer, scale and quality samples, navigation timing and per-walk animation intervals. Its conservative check requires mean ≥30 FPS and p95 ≤33⅓ ms on each walk. Stalls exceed 100 ms. These intervals include scheduling and do not measure GPU time. Model is operator supplied. Touch emulation and synthetic tests cannot certify hardware. Physical results pending.
