# Tiny Earth — game requirements

Tiny Earth is a full-screen, installable 3D exploration game for mobile and desktop browsers. A little girl mouse explores one continuous, walkable model of Earth. The player can travel over the horizon, react to discoveries up close, or pull back to see the entire planet and choose another destination. There is one world, one character and no world selector.

This is a cozy toy for a **seven-year-old explorer**. Open directly near Paris, let the player steer toward a silhouette, tap to bring it to life and wander on. Give her something interesting to notice every few seconds, but nothing she has to do. No reading required, scores, missions, achievements, collectibles, unlocks, fail states, timers, feeding or care chores. The only permanent controls are two thumb joysticks, a globe button and a compact settings button.

**Start in steady daylight.** Keep the mouse and the route ahead easy to see, including during optional night play. Show at most one prominent environmental effect at a time. When the child taps something, let that reaction take the foreground and quiet the background. Leave pauses between events; never make the child wait for a discovery or rush to catch one.

- **Settings:** One upper-left button opens and closes a small panel with sound, day/night and separate switches for borders and names in Globe and Explore. Remember each choice. Both layers default on in Globe and off in Explore. Use subtle country lines and distinct continental divides. Label all seven continents and five oceans in English. Reveal large countries first, then every country at least as large as Romania by total surface area, including Romania. Resolve crowded labels in favor of the country nearest the center. In Explore, show quiet terrain lines and the current region when enabled. Do not obscure the mouse, intercept taps or require reading to play.
- **Day and night:** Off by default. When enabled, sweep a soft dusk boundary around the planet once every four minutes of play. Match the local light to the globe without moving the camera or the mouse. Use a luminous twilight sky, moonlight, warm city and landmark lights and readable terrain. Switching off restores daylight immediately.

## World scale and travel speed

The standing mouse is **1 unit** tall. Earth measures **20 units across at sea level**, with a **10-unit radius**. Walking and wading at full speed cover **0.84 surface units per second**. Deep-ocean swimming is **30% faster (1.092 units per second)**. Blend the speed smoothly with swimming depth for joystick, arrow and tap travel, independently of frame rate, slope and direction. The walking-speed reference lap is **74.8 seconds**; an actual mixed-terrain equatorial lap is faster. Derive angular travel, placement offsets and overview framing from the radius.

**Balance landmarks by visual mass, not a common height.** Judge each whole site, including its width, depth, solid surfaces, open arches and negative space, beside the mouse at phone size. The slender Eiffel Tower may stand one mouse tall. The broad Colosseum is about **half a mouse tall (0.5 units)** and retains its wide elliptical footprint. Low rock formations, sprawling buildings and falls should read as part of the landscape, not overwhelm the mouse or hide the horizon. Scale their effects and solid footprints with them, without shrinking touch targets below 44 CSS pixels.

Animals are **0.25–0.45 units** high and trees are **0.25–0.5 units** high. The highest Himalayan summit rises **1 unit above sea level**; all other terrain peaks are lower. Natural landmarks form part of the local relief; do not stack two mountains at the same point.

Give each encounter a unique, stable ID. Use latitude and longitude for placement. Allow small local offsets, narrower footprints or adjusted orientations where toy scale demands it. Preserve the region, land/water relationship and clear approaches. In the opening view the bronze Eiffel Tower is visible beside the mouse, clear of her ears, with the Alps beyond, a curved coastline and room for a thumb below.

## Art direction and character

- **Art:** Use a softly sculpted storybook style with rounded silhouettes, subtle painted surfaces and fabric weave. Combine warm upper-left light, grounded shadows and gentle atmospheric separation with sea-glass shallows, pear-green meadows, pine shadows, lavender rock and ivory snow. No blocky geometry, angular low-poly facets, outlines or noisy textures.
- **Mouse:** Model a rigged, three-dimensional girl mouse with a linen-beige body, long face, round ears, embroidered eyes, brown nose and stitched smile, knotted peach floral headband, pink checked top, flared denim pinafore dress, dusty pink backpack with golden straps and thin tail. Make the bow and skirt readable from behind. Use exactly three animation states: **idle, walk and swim**, with breathing, planted steps, buoyant paddling and procedural ear, knot, pack and tail motion. Wading is a depth blend, not a separate state.

### Let the mouse respond to her surroundings

- Wind catches her ears and scarf in the same direction as the nearby grass or drifting snow. A little snow settles on her head and backpack, then melts away outside the cold.
- Leave fading footprints in mud as well as sand and snow. Flowers bend as she brushes past, then spring back. She stretches out her arms for balance on steep ground and gives herself a quick shake after climbing out of a swim.
- When idle, she occasionally looks around, adjusts a backpack strap or pauses to admire a nearby sight. When an animal responds, she glances toward it. Move her eyes, head and ears, not the camera or the player's chosen heading.
- Blend these gestures into the three animation states. They never delay movement, interrupt steering, force a stop or require another input.

## Controls and camera

- **Installable mobile app:** Provide a home-screen icon, scoped web app manifest and offline play after a complete initial load. Prefer fullscreen when installed, with standalone fallback on iOS. Keep the browser version edge to edge within its available viewport. In Settings, offer **Full screen** and **Install**. Enter or leave fullscreen on request, and open the native installation prompt when available. Otherwise show concise platform-specific instructions, including Safari's Add to Home Screen. No automatic prompts.
- **Typography:** Use a friendly, highly legible rounded sans serif for the map and settings. Keep it available offline. Distinguish continent, country and ocean names by weight, size and contrast without competing with the scenery.
- **Full-screen mobile play:** Fill the entire available mobile viewport edge to edge, without letterboxing, page scrolling or clipping when browser bars change size or the phone rotates. Keep controls clear of notches, rounded corners and the home indicator. On desktop, center a portrait play area and support mouse input and arrow keys, including speed-capped diagonals.
- **Either-thumb steering:** In mobile follow view, show two small translucent joysticks, one at the **bottom left** and one at the **bottom right**, inside the safe area. Leave the center open so neither thumb covers the mouse. Both do the same job. The first one touched controls movement and brightens while the other fades. Drag its knob for proportional, screen-relative movement. On release or cancellation, stop immediately, recenter the knob and restore both to their quiet resting appearance. Hide both in globe overview. A joystick gesture never triggers a tap or turns the camera.
- **Steady follow view:** Keep the upright three-quarter view, curved horizon and rolling Earth. Frame the standing mouse at **12–18% of portrait height**, near 15%. The mouse faces her direction of travel, but **the camera never turns automatically**, during movement or after stopping. Holding Right keeps moving screen-right. Carry the local view orientation smoothly across both poles and the date line without snapping north.
- **Tap to walk:** Tap or click visible ground or water in follow view to send her to that point at normal travel speed. She walks, wades or swims there and stops on arrival; she never teleports in follow view. A new destination replaces the old one. Joystick or arrow input takes over immediately. Opening overview or losing focus cancels travel. Ignore sky taps. A nearby visible encounter takes priority over the ground behind it.
- **Destination marker:** Show one small coral dot on the selected surface point throughout tap-to-walk, even while detouring. Move it on retargeting. Clear it on arrival, cancellation, manual takeover or opening overview. It must not intercept taps.
- **Swipe to look around:** Only while stopped, swipe outside the joystick and globe button, or drag with a mouse, to turn her and the view together in place. She faces forward into the new view. Keep the camera upright at the same tilt and distance. Release to hold that view. Ignore look-around swipes during any travel, including tap-to-walk; they must not interrupt movement, queue a turn or become a tap. No pinch zoom in follow view.
- **Travel:** Walk through woodland and over slopes. All landmarks and animals stay solid: stop or slide around their actual footprints, even on slow frames or during a reaction. For tap-to-walk, go around obstacles where possible and stop at a safe reachable point if blocked. Do not block the surrounding terrain.
- **Explore:** Tap or click a nearby visible encounter for its own repeatable, nonblocking **1–3 second** reaction. Start visibly responding on the tap. Blend rapid taps into the next response without stacking effects or sounds. Never let a drag trigger a tap, activate a hidden target or trigger both members of a pair.
- **Globe overview:** The globe button stops movement and eases out to the whole sphere. Rotate horizontally and vertically by one-finger drag, mouse drag or arrows, north up, with both poles reachable. **Pinch to zoom in and out** on mobile or use the mouse wheel or trackpad on desktop. Keep zoom bounded between the whole sphere and a closer inspection view. Zooming never switches modes, moves the mouse or selects a destination. Keep the marker attached to the surface and hidden on the far side. After rotating or zooming, a separate tap or click on the visible globe jumps to the selected point, landing beside solids on the correct surface. Ignore taps outside the sphere. Toggling back without choosing restores the mouse's position, facing and follow view. Preserve reduced-motion behavior.

## Encounters

There are **31 independently tappable encounters: 15 landmarks and 16 animals**. A group of structures at one site counts as one landmark. A pair of animals counts as two encounters, each in its own habitat.

### Landmarks

Let a few places move subtly before a tap: water flows, mist drifts, a cable car sways. Make the tap visibly different from the idle motion. Keep every effect close to its landmark, without camera cuts, overlays or extra controls.

| Landmark | Geographic anchor | Tap reaction |
| --- | --- | --- |
| Eiffel Tower | Paris, France | Warm lights climb the lattice, ending in a soft golden sparkle at the top. |
| Giza pyramids | Giza, Egypt | A spiral of sand briefly uncovers a small Egyptian carving at the base. |
| Great Wall | Badaling, northern China | Lanterns light one after another along the winding wall. |
| Niagara Falls | Ontario–New York border | A rainbow rises through the mist above flowing water, with a soft rushing sound. |
| Machu Picchu | Peruvian Andes | Drifting clouds part to reveal the terraces. |
| Sydney Opera House | Sydney Harbour, Australia | A note floats up from the sails. Successive taps play different notes from one harmonious scale. |
| Taj Mahal | Agra, India | Ripples carry petals across the reflecting pool. |
| Statue of Liberty | New York Harbor, USA | The torch flares softly gold. |
| Mount Fuji | Honshu, Japan | A gust sends a brief flurry of cherry petals across the snowy cone. |
| Colosseum | Rome, Italy | A band of sunlight travels through the arches, accompanied by a distant echo. |
| Golden Gate Bridge | San Francisco Bay, USA | Fog rolls away to reveal a tiny boat passing under the span. |
| Sugarloaf Mountain | Rio de Janeiro, Brazil | A tiny cable car travels between stations, reversing direction on the next trip. |
| Victoria Falls | Zambia–Zimbabwe border | Mist billows above the gorge. |
| Petra Treasury | Wadi Musa, Jordan | A rosy blush spreads over the carved facade. |
| Uluru | Northern Territory, Australia | A soft heat shimmer dances over the rock. |

### Wildlife

The **16 animals represent 11 species**. Place one animal at each listed location. Each animal has independent reactions and a solid footprint that accounts for its motion.

Animals notice the mouse approaching with a small head turn, ear movement or glance. Keep this quieter than a tap. Give each individual **two or three distinct tap responses** from its row below. The first tap shows the signature action; later taps vary without immediately repeating. No special timing, combinations or progress tracking. Keep natural anatomy, gentle idle motion and a smooth return to rest. Short approaches and swimming alongside must stay near the habitat, respect terrain and leave room for the mouse to pass.

| Count | Animal | Habitat | Signature reaction first, then variations |
| --- | --- | --- | --- |
| 2 | Elephant | Tsavo, Kenya and Chobe, Botswana | Curls and waves its trunk while fanning its ears; sprays a little water toward the mouse; raises its trunk and trumpets softly. |
| 2 | Giant panda | Sichuan and the Qinling Mountains, China | Waves one paw; nibbles bamboo; rolls onto its back. |
| 2 | Kangaroo | Queensland and Western Australia | Crouches, hops and lands; scratches an ear; a joey peeks out of the pouch. |
| 2 | Penguin | Antarctic Peninsula and Adélie Land | Spreads its flippers and belly-slides; waddles toward the mouse; flaps excitedly. |
| 2 | Bottlenose dolphin | North Atlantic southwest of the Azores and central Pacific near Hawaii | Arches out of the water and dives back with spray and a widening splash ring; spins; briefly swims alongside the mouse. |
| 1 | Llama | Bolivian Andes | Tilts its head inquisitively; leans in for a sniff; chews grass. |
| 1 | Bison | Great Plains, North America | Paws the ground with a front hoof; shakes dust from its coat. |
| 1 | Sloth | Brazilian Amazon | Swings gently from a branch; slowly waves; hangs upside down. |
| 1 | Reindeer | Northern Scandinavia | Shakes its antlers; lowers its head to nose through the ground cover. |
| 1 | Fennec fox | Algerian Sahara | Swivels its ears toward the mouse; digs in the sand; curls up. |
| 1 | Green sea turtle | Hawaiian waters, central Pacific | Dips beneath the surface trailing bubbles; blows bubbles at the surface; resurfaces nearby. |

Place the Kenyan elephant in the Amboseli–Tsavo savanna. Give the turtle its own patch of water clear of the Pacific dolphin. Support the sloth with a real canopy branch; the animal, not the forest, is the encounter. Give close neighbors such as Paris and Rome, Giza and Petra, and Chobe and Victoria Falls distinct silhouettes, tap targets and safe landing spots.

## Geography and vegetation

Use a smooth sphere and an offline atlas prepared from documented, licensed Natural Earth coastline, lake, river, bathymetry, land cover and elevation data. Rendering, feet, props, shore transitions and jump destinations must share one terrain sampler and agree on elevation and depth. Make all seven continents recognizable: Africa, Antarctica, Asia, Australia, Europe, North America and South America. Boundaries are illustrative, never physical barriers. No fictional landmasses or runtime map requests.

- **Relief and ice:** Keep the Rockies, Andes, Alps, Atlas, Himalayas and Great Dividing Range as smooth, pronounced, walkable relief. Preserve the northern tundra, traversable Arctic sea ice, Greenland's ice sheet and icy Antarctica. Keep continuous terrain and shading at the poles and longitude seam.
- **Water:** Keep lakes, small bodies of water, enclosed shallows and continental shelves light turquoise and wadeable. Follow the real Amazon and Nile courses, including their outlets, with shallow moving water at local ground height and greener banks. Reserve swimming for connected deep blue ocean. Blend planted steps into paddling with depth; stand on the bottom in shallows and float when stopped in deep water. Preserve ripples, wake and fading wet footprints on exit.
- **Dry ground:** Keep the Sahara, Arabian Desert, Gobi, Australian interior and Atacama distinct in color and texture. Preserve the painted transition from sea to warm wet sand, fine grains, wind-shaped ridges and fading prints in sand and snow.
- **Plants:** Distinguish the Amazon and Congo rainforests, Southeast Asian tropics, European temperate woods, Canadian and Siberian taiga. Scatter **27 noninteractive wildflower patches** in meadows.

Place **120–160 trees across eight families**: broadleaf oak, conifer, tropical canopy, palm, birch, acacia, baobab and eucalyptus. Include at least 14 oaks, 14 conifers, 12 tropical canopy trees and eight palms. Place birch in northern woods, acacia in the East African savanna, baobab in suitable African habitats and eucalyptus in Australia. Make the East African savanna recognizable with warm grasses and spaced crowns around Amboseli and Tsavo. Use ground color for density and sparse groves for silhouettes. Leave clear sightlines, navigable gaps and an unobstructed Paris opening. Flowers and animal models do not count as trees.

## Regional discoveries

Blend these details in and out as the mouse travels. Keep them local to follow view. In overview, leave the globe, marker and selectable terrain clear. Weather never changes speed, blocks a path, hides a target or makes the mouse harder to control.

| Region | What the child can discover |
| --- | --- |
| Arctic | Soft green and violet northern lights ripple across a blue-lavender sky. This is a local sky effect, not a change of time or a darkening of the ground. |
| Antarctica | Sparkling ice and drifting flakes occasionally build into a brief, gentle snow squall. Never a whiteout. |
| Sahara | Thin ribbons of windblown sand skim dune crests; warm air shimmers near the ground. |
| Amazon | A passing tropical shower leaves droplets falling from leaves. Butterflies emerge between showers. |
| African savanna | Wind travels in waves through golden grass. Her steps lift tiny puffs of dust. |
| Himalayas | Clouds drift below the peaks and wisps of snow blow off ridgelines. |
| Tropical islands | Small waves wash over shells in clear turquoise shallows. A tiny crab occasionally scuttles along the beach. |
| Open ocean | Gentle swells catch the sunlight. A small fish occasionally breaks the surface, distinct from the tappable dolphins. |
| European meadows | Butterflies drift between wildflowers. Dandelion seeds lift as the mouse brushes past. |
| Japanese countryside | Cherry blossom canopies shed a few pink petals. Keep the larger gust for a tap on Mount Fuji. |

Butterflies, crabs, small fish, the joey and other incidental details are scenery or part of a reaction. They add no independent targets, collisions or inventory entries. Cherry trees are a flowering broadleaf variant, not a ninth family.

## Graphics and sound

Give land and water the same softly painted quality. Use warm sunlight, soft contact shadows, gently tinted regional haze and slowly moving rounded clouds with faint shadows on the ground. Let shallow water reveal submerged stones beneath moving foam. Break up grass with sparse tufts, pebbles, exposed earth and mud. Forests feature moss, fallen leaves, occasional mushrooms, varied crowns and gently moving branches. Shape rocky outcrops, ridges and snow pockets into the mountain relief. Keep these details small, nonblocking and quiet at a distance.

### Close-up detail and landscape contact

- At walking distance, distinguish grass, wind-cut sand, wet banks, worn rock and snow through fine, softly painted detail. Vary the marks along a coast, let small waves wash over a darker strip of wet sand, and fade fine detail with distance to avoid shimmer. Keep the travel route and destination dot easy to read.
- Landmarks grow out of the surrounding landscape. Fit the whole base to the sampled curvature and slopes, not just the center point. Blend the edges into local soil, vegetation, rock or water. No floating edges, exposed support cylinders, flat display plinths, buried entrances or visible daylight under foundations. Real bridge spans and architectural openings remain open.
- Niagara and Victoria Falls are continuous waterways. Water approaches the brink between rocky banks, spills over a ledge, foams at the bottom and flows out into a shallow channel. The spray and rainbow originate at the impact zone. A tap strengthens the local response, then returns to the gentle continuous flow. The banks meet the terrain from above, behind and both sides. A child can wade across the exposed outflow without walking through the falls.
- Close-up reactions affect their surroundings: spray makes ripples, a landing stirs the ground and a passing foot bends vegetation. Use a few readable marks that settle quickly rather than covering the scene with particles. The mouse remains in control.

Use quiet, location-aware sound: different footfalls on grass, snow, sand and rock; wading splashes and soft paddling; birds in woodland, wind on peaks and waves at the shore. Give animals distinct, gentle sounds and landmarks short, recognizable responses. Add occasional regional musical phrases, not a continuous soundtrack. Crossfade between places, soften ambience during a reaction and prevent repeated taps from stacking loud sounds.

Start audio only after a user gesture. Provide an accessible **Sound** switch inside settings. Remember the setting locally, silence audio when the page is hidden and make every interaction understandable without sound. No sudden loud calls, flashing lights or camera shake. With reduced motion, use quieter gestures, fewer particles and still or slowly fading atmospheric cues.

## Technical requirements

Use Three.js, TypeScript, Vite and WebGL2. Serve a static site compatible with a GitHub Pages project subpath. Store dimensions, geographic placements and asset references in world data. Author reusable models individually offline as optimized GLB/glTF files. Provide a development-only viewer for inspecting them from multiple angles and check them at phone size in the game. Fit bases to slopes and waterlines. Use instanced foliage, culling, a coarser overview mesh and pooled effects. No heavy physics, voxel terrain or runtime model generation.

Load local effects and sounds progressively after the Paris start. Reuse small pools of particles and audio voices. On slower devices, reduce distant detail, particles and shadow cost before sacrificing input responsiveness, clear silhouettes or tap feedback.

## Acceptance criteria

Document setup, controls, installation, data sources and asset generation. Verify the production build and run automated simulation, browser and offline checks (`npm test`, `npm run build`, `npm run test:mobile`, `node tests/installed.mjs`).

1. **Scale and movement:** Measure the sea-level diameter, actual Himalayan maximum, individual model bounds, speed and unobstructed lap time at multiple frame rates. Cross both poles and the date line. Verify that changing direction and stopping never auto-turn the view, that a stopped swipe turns both mouse and view without travel, and that swipes while moving are ignored. Check tap-to-walk arrival, retargeting, solid obstacles, manual takeover, release, diagonal speed, slope contact, forest traversal, river and shelf wading, deep swimming, shore effects and wet prints.
2. **Inventory and placement:** Verify all **31 encounters** individually, including rapid repeat taps, correct reactions, solid approaches head-on and at an angle, and safe overview arrivals. Check all seven continents, eight tree families, flowers, rivers, deserts, ice and forest regions. Inspect crowded locations for blocked routes, buried bases, floating props and ambiguous hits.
3. **Phone and desktop:** Use real touch events in Playwright at **360×780, 375×812, 390×844, 393×852 and 430×932** CSS pixels. Inspect the opening, shoreline and overview at phone size. Check edge-to-edge viewport coverage, safe areas, at least 44×44 CSS pixels per touch target, both corner joysticks, independent thumb choice, recentering, destination marker tracking and removal, cancellation, desktop arrows and clicks. Verify overview rotation, two-finger pinch and desktop wheel zoom in both directions without travel or accidental taps, repeated overview returns, ignored off-globe taps and accurate jumps at different zoom levels to land, shallows and deep water.
4. **Performance:** Target under **8 MB** for the initial playable download. Aim for **13–15 MB or less** for the complete game, prioritizing visible detail rather than filling the allowance. Allow up to **25 MB** only when needed for quality. Load regional content progressively. Target at least **30 fps** on midrange phones and **60 fps** on capable phones. Measure transfer and sustained travel performance. Try real iOS Safari and Android Chrome when available. Report measured results, missed targets and unverified hardware separately from emulation.
5. **Discovery and comfort:** Visit all ten regional settings. Check transitions while walking and after globe jumps, including an encounter tapped during weather. Confirm no competing prominent effects, obscured targets, automatic camera turns or forced pauses. Check all map modes, daylight by default, a full optional night cycle and immediate return to daylight. Exercise every animal variation, both members of each pair independently, mouse gestures, landmark details and reduced motion. Verify first-gesture audio, mute persistence, background silence and playability with sound off.
6. **Installation:** Verify that the manifest, icons and service worker resolve under the deployment path. After a complete online visit, launch offline, travel, rotate the globe and interact with encounters. Confirm fullscreen or standalone presentation on supported devices and that an incomplete update does not break the installed copy.
7. **Landscape contact:** Inspect all 15 sites at walking height from multiple bearings, with particular attention to Niagara, Victoria Falls, Fuji, Uluru, Sugarloaf and Machu Picchu. Compare the waterline, silhouettes and ground contact in follow and overview. Check both waterfall outflows for shallow travel, unbroken water and natural banks during idle and tap reactions.
