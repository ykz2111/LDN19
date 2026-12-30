# LDN19 audio matrix

| Place / action | Playback and routing |
| --- | --- |
| Olympic Way / Baker Street / Arena Square | Traffic or arena base, weather and evening layers, distant street or crowd spots; pavement footsteps |
| Thames Walk / bridges | River base, breeze and waterway spots; pavement and bridge decking |
| Regent’s Park / gardens | Bird and air bed, waterfowl and wind; gravel, grass and bridge pools |
| Ticket hall / platforms | Ticket-hall or platform bed, tiled footsteps, gate and door cues; station radio in the hall, positional busker in the Tube |
| Jubilee / Metropolitan carriage | Carriage bed, distinct 1996 Stock/S8 traction playback, rail joints, warning chime and brake/door cues; carriage-floor footsteps |
| Halls / hotel / theatres / university / gallery / retail | Room-specific beds, door spots, material-based steps; radio in selected lobbies and common rooms |
| BOXPARK / market / Designer Outlet | Crowd or mall beds, tills, cutlery and covered rain where applicable; local station defaults |
| Suites / courtyards | Quiet room or garden beds; no suite radio; sleep and wake use separate effects |
| Canary Wharf / concourses | Plaza or covered mall bed, spatial escalator motors, lift sequence and footsteps by level |
| Stadium / O₂ | Event beds and crowd swells |
| Bicycle / scooter / car | Distinct mount or door cues; speed-driven sample playback that ends on dismount |
| Radio / Tube channels | Radio, music and voice buses share the same master. Radio uses timed overlaps. Quiet Car leaves transport and PA audible. |
| Public and Tube NPCs | Ordered positional clips with per-line captions; ambient exchanges use distance, cooldown and menu gating. PA interrupts chatter. |
| HUD and transit actions | Fixed-gain click, complete/deny, doors, lift ding/motor, teleport, rain/wind changes routed as named one-shots. |

Every gait has five takes per surface, with no immediate repeat and up to ±1.5 dB / ±0.3 semitone jitter. Existing PA clips pass through a 300–3,500 Hz filter, compression and a 90 ms reflection. For exact clip source, voice and loop details see the [manifests](manifests/audio_assets.json).
