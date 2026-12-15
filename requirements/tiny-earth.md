# Tiny Earth — expand the existing globe

Upgrade the playable game in this repository **in place**. The current build is the approved visual reference. Play it first and capture the opening view, a shoreline and the globe overview for comparison. Enlarge the existing Earth to **20 standing mouse heights across**, fill in the missing places, wildlife and vegetation, and enrich the controls, encounters, regional atmosphere and sound as specified below. Keep one Earth, one mouse and the current entry point. Do not start over, generate concepts, wait for an art choice, add a world selector or redesign the game.

This is a cozy toy for a **seven-year-old explorer**. Open directly near Paris, let the player steer toward a silhouette, tap to bring it to life and wander on. Give her something interesting to notice every few seconds, but nothing she has to do. No reading required, scores, missions, achievements, collectibles, unlocks, fail states, timers, feeding or care chores, information panels, labels or menus. The only on-screen controls are the joystick, globe button and a small mute toggle.

**Keep daylight throughout. No day–night cycle.** Let the surroundings change with geography, not the clock. Keep the mouse and the route ahead easy to see. Show at most one prominent environmental effect at a time. When the child taps something, let that reaction take the foreground and quiet the background. Leave pauses between events; never make the child wait for a discovery or rush to catch one.

## Resize the Earth, not its inhabitants

Use the existing standing mouse as **1 unit**. Set the sea-level **radius to 10 units** in `src/world.ts`. Keep full-speed travel at **0.84 surface units per second** on land and in water, independent of frame rate, slope and direction. That is 0.084 radians per second and about **74.8 seconds** for an unobstructed equatorial lap. Derive angular travel, placement offsets and overview framing from the radius. Do not scale the whole scene or speed up the mouse.

Keep each landmark **1 unit** from its local base to its highest point, counting a group of structures once. Keep animals **0.25–0.45 units** high and trees **0.25–0.5 units** high. The highest Himalayan summit stays **1 unit above sea level**; all other terrain peaks stay lower. Integrate natural landmarks into the local terrain without stacking a second mountain on an existing peak.

Keep existing IDs, geographic anchors and individual sizes. Use latitude and longitude for additions. Allow small local offsets, narrower footprints or adjusted orientations where toy scale demands it. Preserve the region, land/water relationship and clear approaches. Check the opening composition at the new radius: the bronze Eiffel Tower should remain visible beside the mouse, clear of her ears, with room for a thumb below.

## Preserve the look and feel

- **Art:** Keep the approved soft sculpted storybook style, rounded silhouettes, subtle painted surfaces and fabric weave. Retain warm upper-left light, grounded shadows, gentle atmospheric separation, sea-glass shallows, pear-green meadows, pine shadows, lavender rock and ivory snow. No blocky geometry, angular low-poly facets, outlines or noisy textures.
- **Mouse:** Reuse the existing rigged girl mouse and her animations. Preserve her linen-beige body, long face, round ears, embroidered eyes, brown nose and stitched smile, knotted peach floral headband, pink checked top, flared denim pinafore dress, dusty pink backpack with golden straps and thin tail. Keep the bow and skirt readable from behind. Retain exactly **idle, walk and swim**, with breathing, planted steps, buoyant paddling and procedural ear, knot, pack and tail motion. Wading is a depth blend, not a new state.

### Let the mouse respond to her surroundings

- Wind catches her ears and scarf in the same direction as the nearby grass or drifting snow. A little snow settles on her head and backpack, then melts away outside the cold.
- Leave fading footprints in mud as well as sand and snow. Flowers bend as she brushes past, then spring back. She stretches out her arms for balance on steep ground and gives herself a quick shake after climbing out of a swim.
- When idle, she occasionally looks around, adjusts a backpack strap or pauses to admire a nearby sight. When an animal responds, she glances toward it. Move her eyes, head and ears, not the camera or the player's chosen heading.
- Blend these gestures into the three existing states. They never delay movement, interrupt steering, force a stop or require another input.

## Controls and camera

- **Full-screen mobile play:** Fill the entire available mobile viewport edge to edge, without letterboxing, page scrolling or clipping when browser bars change size or the phone rotates. Keep controls clear of notches, rounded corners and the home indicator. On desktop, retain the portrait play area, mouse input and arrow keys, including speed-capped diagonals.
- **Persistent joystick:** In mobile follow view, always show a subtle joystick within right-thumb reach at the **bottom right**. Its base stays fixed. Drag the knob for proportional, screen-relative movement. On release or cancellation, stop immediately and center the knob without hiding the base. Hide the joystick in globe overview. A joystick gesture never triggers a tap or turns the camera.
- **Steady follow view:** Keep the upright three-quarter view, curved horizon and rolling Earth. Frame the standing mouse at **12–18% of portrait height**, near 15%. The mouse faces her direction of travel, but **the camera never turns automatically**, during movement or after stopping. Holding Right keeps moving screen-right. Carry the local view orientation smoothly across both poles and the date line without snapping north.
- **Tap to walk:** Tap or click visible ground or water in follow view to send her to that point at normal travel speed. She walks, wades or swims there and stops on arrival; she never teleports in follow view. A new destination replaces the old one. Joystick or arrow input takes over immediately. Opening overview or losing focus cancels travel. Ignore sky taps. A nearby visible encounter takes priority over the ground behind it.
- **Swipe to look around:** Only while stopped, swipe outside the joystick and globe button, or drag with a mouse, to turn her and the view together in place. She faces forward into the new view. Keep the camera upright at the same tilt and distance. Release to hold that view. Ignore look-around swipes during any travel, including tap-to-walk; they must not interrupt movement, queue a turn or become a tap. No pinch zoom in follow view.
- **Travel:** Walk through woodland and over slopes. All landmarks and animals stay solid: stop or slide around their actual footprints, even on slow frames or during a reaction. For tap-to-walk, go around obstacles where possible and stop at a safe reachable point if blocked. Do not block the surrounding terrain.
- **Explore:** Tap or click a nearby visible encounter for its own repeatable, nonblocking **1–3 second** reaction. Start visibly responding on the tap. Blend rapid taps into the next response without stacking effects or sounds. Never let a drag trigger a tap, activate a hidden target or trigger both members of a pair.
- **Globe overview:** The globe button stops movement and eases out to the whole sphere. Rotate horizontally and vertically by one-finger drag, mouse drag or arrows, north up, with both poles reachable. **Pinch to zoom in and out** on mobile or use the mouse wheel or trackpad on desktop. Keep zoom bounded between the whole sphere and a closer inspection view. Zooming never switches modes, moves the mouse or selects a destination. Keep the marker attached to the surface and hidden on the far side. After rotating or zooming, a separate tap or click on the visible globe jumps to the selected point, landing beside solids on the correct surface. Ignore taps outside the sphere. Toggling back without choosing restores the mouse's position, facing and follow view. Preserve reduced-motion behavior.

## Landmark inventory

**Keep six and add nine, for 15 landmarks total.** Each row is one independently tappable site. Let a few places move subtly before a tap: water flows, mist drifts, a cable car sways. Make the tap visibly different from the idle motion. Keep every effect close to its landmark, without camera cuts, overlays or new controls.

| Work | Landmark | Geographic anchor | Tap reaction |
| --- | --- | --- | --- |
| Keep | Eiffel Tower | Paris, France | Warm lights climb the lattice, ending in a soft golden sparkle at the top. |
| Keep | Giza pyramids | Giza, Egypt | A spiral of sand briefly uncovers a small Egyptian carving at the base. |
| Keep | Great Wall | Badaling, northern China | Lanterns light one after another along the winding wall. |
| Keep | Niagara Falls | Ontario–New York border | A rainbow rises through the mist above flowing water, with a soft rushing sound. |
| Keep | Machu Picchu | Peruvian Andes | Drifting clouds part to reveal the terraces. |
| Keep | Sydney Opera House | Sydney Harbour, Australia | A note floats up from the sails. Successive taps play different notes from one harmonious scale. |
| Add | Taj Mahal | Agra, India | Ripples carry petals across the reflecting pool. |
| Add | Statue of Liberty | New York Harbor, USA | The torch flares softly gold. |
| Add | Mount Fuji | Honshu, Japan | A gust sends a brief flurry of cherry petals across the snowy cone. |
| Add | Colosseum | Rome, Italy | A band of sunlight travels through the arches, accompanied by a distant echo. |
| Add | Golden Gate Bridge | San Francisco Bay, USA | Fog rolls away to reveal a tiny boat passing under the span. |
| Add | Sugarloaf Mountain | Rio de Janeiro, Brazil | A tiny cable car travels between stations, reversing direction on the next trip. |
| Add | Victoria Falls | Zambia–Zimbabwe border | Mist billows above the gorge. |
| Add | Petra Treasury | Wadi Musa, Jordan | A rosy blush spreads over the carved facade. |
| Add | Uluru | Northern Territory, Australia | A soft heat shimmer dances over the rock. |

## Wildlife inventory

**Keep all ten individuals and add six, for 16 animals across 11 species.** Keep the five existing pairs in their separate habitats. Add one individual per new species. Give every individual a unique ID, independent reactions and a footprint that accounts for its motion.

Animals notice the mouse approaching with a small head turn, ear movement or glance. Keep this quieter than a tap. Give each individual **two or three distinct tap responses** from its row below. The first tap shows the signature action; later taps vary without immediately repeating. No special timing, combinations or progress tracking. Keep natural anatomy, gentle idle motion and a smooth return to rest. Short approaches and swimming alongside must stay near the habitat, respect terrain and leave room for the mouse to pass.

| Work | Animal | Habitat | Signature reaction first, then variations |
| --- | --- | --- | --- |
| Keep both | Elephant | Tsavo, Kenya and Chobe, Botswana | Curls and waves its trunk while fanning its ears; sprays a little water toward the mouse; raises its trunk and trumpets softly. |
| Keep both | Giant panda | Sichuan and the Qinling Mountains, China | Waves one paw; nibbles bamboo; rolls onto its back. |
| Keep both | Kangaroo | Queensland and Western Australia | Crouches, hops and lands; scratches an ear; a joey peeks out of the pouch. |
| Keep both | Penguin | Antarctic Peninsula and Adélie Land | Spreads its flippers and belly-slides; waddles toward the mouse; flaps excitedly. |
| Keep both | Bottlenose dolphin | North Atlantic southwest of the Azores and central Pacific near Hawaii | Arches out of the water and dives back with spray and a widening splash ring; spins; briefly swims alongside the mouse. |
| Add one | Llama | Bolivian Andes | Tilts its head inquisitively; leans in for a sniff; chews grass. |
| Add one | Bison | Great Plains, North America | Paws the ground with a front hoof; shakes dust from its coat. |
| Add one | Sloth | Brazilian Amazon | Swings gently from a branch; slowly waves; hangs upside down. |
| Add one | Reindeer | Northern Scandinavia | Shakes its antlers; lowers its head to nose through the ground cover. |
| Add one | Fennec fox | Algerian Sahara | Swivels its ears toward the mouse; digs in the sand; curls up. |
| Add one | Green sea turtle | Hawaiian waters, central Pacific | Dips beneath the surface trailing bubbles; blows bubbles at the surface; resurfaces nearby. |

Represent the Amboseli–Tsavo savanna around the existing Kenyan elephant rather than crowding it with a duplicate. Give the turtle its own patch of water clear of the Pacific dolphin. Support the sloth with a real canopy branch; the animal, not the forest, is the encounter. Check close neighbors such as Paris and Rome, Giza and Petra, and Chobe and Victoria Falls for distinct silhouettes, tap targets and safe landing spots.

## Preserve the living surface

Keep the existing offline Natural Earth atlas, smooth sphere and shared terrain sampling. Rendering, feet, props, shore transitions and jump destinations must agree on elevation and depth. Keep all seven continents recognizable: Africa, Antarctica, Asia, Australia, Europe, North America and South America. Retain real simplified coastlines, lakes, bathymetry, land cover and elevation. No political borders, fictional landmasses or runtime map requests.

- **Relief and ice:** Keep the Rockies, Andes, Alps, Atlas, Himalayas and Great Dividing Range as smooth, pronounced, walkable relief. Preserve the northern tundra, traversable Arctic sea ice, Greenland's ice sheet and icy Antarctica. Keep continuous terrain and shading at the poles and longitude seam.
- **Water:** Keep lakes, small bodies of water, enclosed shallows and continental shelves light turquoise and wadeable. Follow the real Amazon and Nile courses, including their outlets, with shallow moving water at local ground height and greener banks. Reserve swimming for connected deep blue ocean. Blend planted steps into paddling with depth; stand on the bottom in shallows and float when stopped in deep water. Preserve ripples, wake and fading wet footprints on exit.
- **Dry ground:** Keep the Sahara, Arabian Desert, Gobi, Australian interior and Atacama distinct in color and texture. Preserve the painted transition from sea to warm wet sand, fine grains, wind-shaped ridges and fading prints in sand and snow.
- **Plants:** Retain the Amazon and Congo rainforests, Southeast Asian tropics, European temperate woods, Canadian and Siberian taiga, and all 27 noninteractive meadow wildflower patches. Keep the existing 48 trees: 14 broadleaf oaks, 14 conifers, 12 tropical canopy trees and eight palms.

**Fill the vegetation gaps:** Expand to **120–160 trees total across eight families**, including the retained trees. Add birch in northern woods, acacia in the East African savanna, baobab in suitable African habitats and eucalyptus in Australia. Make the East African savanna recognizable with warm grasses and spaced crowns around Amboseli and Tsavo. Use ground color for density and sparse groves for silhouettes. Keep sightlines, navigable gaps and the Paris opening clear. Flowers and animal models do not count as trees.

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

Butterflies, crabs, small fish, the joey and other incidental details are scenery or part of an existing reaction. They add no independent targets, collisions or inventory entries. Keep **31 tappable encounters**. Use a flowering broadleaf variant within the eight tree families, not a ninth family.

## Graphics and sound

Refine the current materials, not the art style. Give land and water the same softly painted quality. Use warmer sunlight, soft contact shadows, gently tinted regional haze and slowly moving rounded clouds with faint shadows on the ground. Let shallow water reveal submerged stones beneath moving foam. Break up grass with sparse tufts, pebbles, exposed earth and mud. Add moss, fallen leaves, occasional mushrooms, varied crowns and gently moving branches to forests. Shape rocky outcrops, ridges and snow pockets into the existing mountain relief. Keep these details small, nonblocking and quiet at a distance.

Use quiet, location-aware sound: different footfalls on grass, snow, sand and rock; wading splashes and soft paddling; birds in woodland, wind on peaks and waves at the shore. Give animals distinct, gentle sounds and landmarks short, recognizable responses. Add occasional regional musical phrases, not a continuous soundtrack. Crossfade between places, soften ambience during a reaction and prevent repeated taps from stacking loud sounds.

Start audio only after a user gesture. Provide one unobtrusive, accessible **mute/unmute** button outside the joystick and globe targets. Remember the setting locally, silence audio when the page is hidden and make every interaction understandable without sound. No sudden loud calls, flashing lights or camera shake. With reduced motion, use quieter gestures, fewer particles and still or slowly fading atmospheric cues.

## Integrate and verify

Extend the existing Three.js, TypeScript, Vite and WebGL2 implementation. Reuse the world data, offline model tools, atlas pipeline and existing assets. Author each missing model individually as optimized GLB/glTF, matching the current scale and materials. Inspect it in the development-only viewer and in the game at phone size. Fit bases to slopes and waterlines. Keep the Paris-first progressive loading order, instanced foliage, culling, coarser overview mesh and pooled effects. No heavy physics, voxel terrain or runtime asset generation.

Load local effects and sounds progressively after the Paris start. Reuse small pools of particles and audio voices. On slower devices, reduce distant detail, particles and shadow cost before sacrificing input responsiveness, clear silhouettes or tap feedback.

Update the existing tests and documentation for the new dimensions, controls, inventory and regional effects. Run `npm test`, `npm run build` and `npm run test:mobile`. Verify the following before handing back the upgrade:

1. **Scale and movement:** Measure the sea-level diameter, actual Himalayan maximum, individual model bounds, speed and unobstructed lap time at multiple frame rates. Cross both poles and the date line. Verify that changing direction and stopping never auto-turn the view, that a stopped swipe turns both mouse and view without travel, and that swipes while moving are ignored. Check tap-to-walk arrival, retargeting, solid obstacles, manual takeover, release, diagonal speed, slope contact, forest traversal, river and shelf wading, deep swimming, shore effects and wet prints.
2. **Inventory and placement:** Verify all **31 encounters** individually, including rapid repeat taps, correct reactions, solid approaches head-on and at an angle, and safe overview arrivals. Check all seven continents, eight tree families, flowers, rivers, deserts, ice and forest regions. Inspect crowded locations for blocked routes, buried bases, floating props and ambiguous hits.
3. **Phone and desktop:** Use real touch events in Playwright at **360×780, 375×812, 390×844, 393×852 and 430×932** CSS pixels. Inspect follow and overview screenshots against the original build. Check edge-to-edge viewport coverage, safe areas, at least 44×44 CSS pixels per touch target, fixed bottom-right joystick visibility and recentering, cancellation, desktop arrows and clicks. Verify overview rotation, two-finger pinch and desktop wheel zoom in both directions without travel or accidental taps, repeated overview returns, ignored off-globe taps and accurate jumps at different zoom levels to land, shallows and deep water.
4. **Performance:** Target under **8 MB** for the initial playable download. The complete game may grow to **20–25 MB** if needed for quality; load the rest progressively. Target at least **30 fps** on midrange phones and **60 fps** on capable phones. Measure transfer and sustained travel performance. Try real iOS Safari and Android Chrome when available. Report measured results, missed targets and unverified hardware separately from emulation.
5. **Discovery and comfort:** Visit all ten regional settings. Check transitions while walking and after globe jumps, including an encounter tapped during weather. Confirm no competing prominent effects, obscured targets, automatic camera turns, forced pauses or day–night cycle. Exercise every animal variation, both members of each pair independently, mouse gestures, landmark details and reduced motion. Verify first-gesture audio, mute persistence, background silence and playability with sound off.
