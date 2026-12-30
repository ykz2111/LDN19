# London map fidelity pass

- The local map shows collision-derived building silhouettes, the Regent’s Park outline, a north indicator and a distance scale. Marylebone and Canary Wharf now use equal horizontal and vertical map scale. Wembley adds the retail park, Fulton crossing and Olympic Steps as destinations. The map shows playable geometry and distances, not a survey.
- Olympic Way navigation starts on the public landing rather than inside the ticket hall. Bridge Road side walk lines stop at the raised pavement; barriers show the deck and stair edges. The stadium’s elevated west apron no longer overlaps the Olympic Steps treads. The central lift guideway remains blocked.
- The existing weather volume now samples 32 vertical slices and adds a finer high-cloud component for more variation between clear and covered skies. No new render pass.
- Olympic Way’s original procedural herringbone generates a 4096 × 4096 colour texture when a desktop WebGL device supports it and Cinematic quality was selected before reloading. The normal and roughness data stay smaller. Auto and touch retain the existing resolutions. Existing licensed Poly Haven scans remain in use for other surfaces; no Google Street View imagery was copied or bundled.

## Verification and recommended follow-up

GitHub verification covers stair and pavement heights and the texture quality gate. For visual sign-off, compare clear and overcast across Wembley, Regent’s Park, the river and Canary Wharf, and walk both directions between the Wembley station landing, Fulton Road and both stadium stair lanes on desktop and a physical phone.

Next, collect dated, reusable 2019 references and survey street widths and terrain transitions. Prioritise the Wembley–retail park approach and side streets, then align rendering, walkable floor and routing against a single measured plan per district. Profile texture memory before extending 4K treatment to other surfaces. Measure the physical-device frame budget before increasing cloud detail further.
