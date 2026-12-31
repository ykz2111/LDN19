# LDN19 · Technical Architecture Reference

This document maps the implemented architecture across [src/](../src/), [assets/](../assets/), and [tools/](../tools/) so contributors and agents share one source of truth.

## 1. High-Level System Architecture

```mermaid
flowchart TB
    Entry["index.html + src/main.js"] --> Loader["preloadWembleyTextures() + preloadHeroModels() + initCityTextures()"]
    Entry --> Backend{?backend=webgpu}
    Backend -->|Default| WebGL["THREE.WebGLRenderer -> postfx.js"]
    Backend -->|WebGPU Available| WebGPU["nativeRenderer.js (WebGPURenderer + TSL)"]
    WebGL --> SceneMgr["SceneManager (scene.js) + AdaptiveQuality (quality.js)"]
    WebGPU --> SceneMgr
    SceneMgr --> Boot["BootScene (src/scenes/BootScene.js)"]

    subgraph World["District Builders & Spatial Plans"]
        Way["way.js (Wembley + Streets + Terrain + Brook)"]
        Baker["bakerStreet.js + marylebone.js + westminsterExterior.js"]
        Park["regentsPark.js + parkPlants.js + parkBirds.js"]
        Wharf["wharf.js + wharfEscalator.js + mallDisplays.js"]
        Thames["thames.js + venue.js (O2)"]
        Interiors["interiors.js + publicRooms.js + tube.js"]
    end

    subgraph Simulation["Simulation, Navigation & Audio"]
        Physics["physics.js (WallIndex, stepWalker)"]
        Pop["population.js + crowdMotion.js + crowdSkin.js + crowdBatches.js"]
        Vehicles["traffic.js + busModel.js + bicycle.js + scooter.js"]
        Nav["navigation.js + teleport.js + minimap.js"]
        Audio["sounds.js + soundPools.js + radio.js + npcChatter.js"]
    end

    Boot --> World
    Boot --> Simulation
```

## 2. Coordinate & Spatial Contract

All outdoor world geometry uses a right-handed local tangent frame in metres centered at the **Wembley Park Station Bridge Road threshold** (`51.56287° N, -0.27962° E`):

- **`+x`** = metres **West** (`LON0 = -0.27962`, `M_PER_DEG_LON = 69202`)
- **`+s`** = metres **South** (`LAT0 = 51.56287`, `M_PER_DEG_LAT = 111258`)
- **`Three.js z`** = **`-s`**
- **`+y`** = up (`groundAt(x, s)` in [src/coords.js](../src/coords.js) arbitrates walkable height across Wembley terrain, station stairs, Olympic/Spanish steps, stadium podium/pitch, Baker Street/M35, Regent's Park bridges, Thames, and Canary Wharf).

### Staged World Anchors

| Region | Local `(x, s)` or Staging Origin | Floor Plan Owner |
| --- | --- | --- |
| **Wembley Park** | `x ∈ [-1810..1890], s ∈ [-1430..2270]` | [coords.js](../src/coords.js), [streets.js](../src/streets.js), [brookPlan.js](../src/brookPlan.js) |
| **Regent’s Park (South)** | `x ∈ [-465..137], s ∈ [1900..2450]` | [regentsPlan.js](../src/regentsPlan.js) |
| **Baker Street & Marylebone** | `x ∈ [-150..150], s ∈ [2370..2690]` | [bakerPlan.js](../src/bakerPlan.js), [maryleboneGrid.js](../src/maryleboneGrid.js) |
| **Canary Wharf & B1 Mall** | `s_origin = 4040` (`y = 0` street, `y = -5` B1) | [wharfPlan.js](../src/wharfPlan.js) |
| **Thames Walk** | `(-11000, 0, -6800)`, rotated `π` around `Y` | [thamesPlan.js](../src/thamesPlan.js) |
| **The O2 (North Greenwich)** | Staging origin `12500` | [venue.js](../src/venue.js) |
| **Interiors & Tube** | Disjoint staging coordinates (`[4400..14600]`) | [interiors.js](../src/interiors.js), [publicAccessPlan.js](../src/publicAccessPlan.js), [railPlan.js](../src/railPlan.js) |

## 3. Dual-Backend Rendering Pipeline

Both backends share one scene graph, one sun vector (`surfaces.sunDirection`), and one set of material/weather uniforms.

```mermaid
flowchart LR
    subgraph WebGL2["WebGL2 Pipeline (src/postfx.js)"]
        WPass["Scene MSAAx4 Half-Float + DepthTexture + Halton Jitter"] --> WMotion["motionVectors.js (Skinned/Moving Velocity)"]
        WPass --> WCity["cityLighting.js (CityShadow 3-Cascade CSM + 3D GI Grid + Half-Res GTAO/Bent-Normals)"]
        WCity --> WAtmos["atmosphere.js (Rayleigh/Mie Sky + Volumetric Clouds + Half-Res Shadowed Shafts)"]
        WMotion --> WTAA["ACCUM_FRAGMENT (Depth/Variance/Reactive History Resolve)"]
        WAtmos --> WTAA
        WTAA --> WFinish["finish.js (Karis Bloom Pyramid, 64x36 Exposure Meter, AgX, 32³ Film LUT, Grade)"]
    end

    subgraph WebGPU["WebGPU / TSL Pipeline (src/nativeRenderer.js)"]
        GPre["Opaque PrePass (depth + normalView)"] --> GLight["nativeLighting.js (CSMShadowNode + TSL GTAO via builtinAOContext)"]
        GPass["PassNode MRT (output + velocity)"] --> GAir["weatherNodes.js (Rayleigh/Mie nativeAtmosphere + TSL Sky/Clouds)"]
        GLight --> GPass
        GAir --> GTAA["TRAANode + Reactive Luminance Reject"]
        GTAA --> GBloom["BloomNode (HDR Threshold 1.7)"]
        GBloom --> GGrade["nativeGrade.js (64x36 Meter, Asymmetric Adaptation, Film Grade, AgX)"]
    end
```

### Key Graphics Subsystems

| Subsystem | WebGL2 Owner | WebGPU / TSL Owner | Notes |
| --- | --- | --- | --- |
| **Renderer & Pipeline** | [src/postfx.js](../src/postfx.js) | [src/nativeRenderer.js](../src/nativeRenderer.js) | `ShaderMaterial`s are mapped dynamically to TSL `NodeMaterial`s via `renderObject` hook |
| **Shadows & GI & AO** | [src/cityLighting.js](../src/cityLighting.js), [src/cityShadows.js](../src/cityShadows.js), [src/irradianceGrid.js](../src/irradianceGrid.js), [src/contactLight.js](../src/contactLight.js) | [src/nativeLighting.js](../src/nativeLighting.js) | 3-cascade texel-snapped CSM (`0.085 / 0.31 / 1.0` of `196 m`), indirect-only AO |
| **Sky & Atmosphere** | [src/atmosphere.js](../src/atmosphere.js), [src/atmosphereFields.js](../src/atmosphereFields.js) | [src/weatherNodes.js](../src/weatherNodes.js) | Shared `128×64` Rayleigh/Mie sky LUT + `128×128×32` volumetric cloud field |
| **Water Optics** | [src/waterOptics.js](../src/waterOptics.js) | `waterNode` in [src/nativeRenderer.js](../src/nativeRenderer.js) | Multi-band Gerstner + capillary dispersion + Kelvin wakes + rain ripples + Beer-Lambert bed + planar mirror |
| **Terrain & Relief** | [src/terrain.js](../src/terrain.js), [src/photoSurfaces.js](../src/photoSurfaces.js) | Same materials + POM fallback | Multi-scale slope/elevation/scree fields + tangent-space POM on Poly Haven scans |
| **Tone Map & Grade** | [src/finish.js](../src/finish.js) | [src/nativeGrade.js](../src/nativeGrade.js) | Single AgX pass, `64×36` weighted log-luminance metering, asymmetric eye adaptation (`0.26s` / `1.05s`) |

## 4. Asset, Geometry & Crowd Pipeline

1. **Metric Surfaces (`src/textures.js`, `src/cityTextures.js`, `src/photoSurfaces.js`)**:
   - Poly Haven CC0 KTX2 UASTC scans (`512` mobile/perf, `1024` auto/cinematic) with packed `ORM` (AO in R, roughness in G, height in A) and JPEG fallbacks in `assets/textures/wembley/` & `assets/textures/transit/`.
2. **CC0 Hero Props (`src/assetLoader.js`, `src/heroProps.js`, `assets/models/`)**:
   - Bundled Meshopt/KTX2/WebP GLBs normalized to real-world metre height and `y = 0` floor contact, with procedural fallbacks in headless Node tests.
3. **Procedural Mesh & Architecture Grammar (`src/procedural-mesh.js`, `src/proceduralArchitecture.js`)**:
   - Polygon-first modeling (`MeshData` quads/n-gons -> `revolve`, `loft`, `bevel`, `solidify`, `tubeAlong`, `smoothShade`) + architectural footprint subtraction (`exposedEdgesFor`) and material-slot compilation (`KitMeshWriter`).
   - Verified with topology & world-space audits (`src/mesh-topology-audit.js`, `src/geometry-audit.js`).
4. **Vehicles & Crowd Animation (`src/traffic.js`, `src/busModel.js`, `src/characters.js`, `src/crowdSkin.js`, `src/crowdMotion.js`, `src/crowdBatches.js`)**:
   - GPU-skinned garments (`crowdSkin.js`) across pooled articulated rigs (`crowdBatches.js`), closed-form damped cloth drape & escalator handrail IK (`crowdMotion.js`), and distance-tiered instanced actors (`distantCrowd`).

## 5. Quality Tiers & Verification Matrix

- **Adaptive Quality (`src/quality.js`)**: `auto`, `cinematic`, `performance` adjust resolution scale (`0.55–1.0`), MSAA (`0×` / `4×`), POM range (`0–52 m`), shadow tile size (`1024–3072`), and bloom mip count (`0 / 2 / 4`).
- **Diagnostic Views (`finish.js` / `nativeRenderer.js`)**: `final`, `lighting`, `history`, `bloom`, `linear`, `materials`, `pregrade`, `meter`, `weights`, `clipping`, `city-ao`, `city-bent`, `city-gi`, `city-cascade`.
- **Automated Verification (`tools/`)**:
  - Domain & Physics Node Suites: `ai.mjs`, `physics.mjs`, `weather.mjs`, `flats.mjs`, `regents.mjs`, `thames.mjs`, `wharf.mjs`, `tube.mjs`, `audio_check.mjs`, and `*.test.mjs`.
  - Headless Chromium CDP Runner (`tools/verify.mjs`): executes full gameplay/route/rendering checks, captures matched views across `postfx`, `forward`, `clay`, `nudge`, and `motion` (`0.3 px` flicker sweeps via `tools/visual.mjs`).
