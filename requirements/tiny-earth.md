# Tiny Earth — expand the existing globe

Upgrade the playable game in this repository **in place**. The current build is the approved visual and interaction reference. Play it first and capture the opening view, a shoreline and the globe overview for comparison. Make only two changes to the experience: enlarge the existing Earth to **20 standing mouse heights across**, and fill in the missing places, wildlife and vegetation listed below. Keep one Earth, one mouse and the current entry point. Do not start over, generate concepts, wait for an art choice, add a world selector or redesign the game.

This is a cozy toy. Open directly near Paris, let the player steer toward a silhouette, tap to bring it to life and wander on. Keep the screen quiet: no scores, missions, collectibles, fail states, instructions, labels, menus or extra controls.

## Resize the Earth, not its inhabitants

Use the existing standing mouse as **1 unit**. Set the sea-level **radius to 10 units** in `src/world.ts`. Keep full-speed travel at **0.84 surface units per second** on land and in water, independent of frame rate, slope and direction. That is 0.084 radians per second and about **74.8 seconds** for an unobstructed equatorial lap. Derive angular travel, placement offsets and overview framing from the radius. Do not scale the whole scene or speed up the mouse.

Keep each landmark **1 unit** from its local base to its highest point, counting a group of structures once. Keep animals **0.25–0.45 units** high and trees **0.25–0.5 units** high. The highest Himalayan summit stays **1 unit above sea level**; all other terrain peaks stay lower. Integrate natural landmarks into the local terrain without stacking a second mountain on an existing peak.

Keep existing IDs, geographic anchors and individual sizes. Use latitude and longitude for additions. Allow small local offsets, narrower footprints or adjusted orientations where toy scale demands it. Preserve the region, land/water relationship and clear approaches. Check the opening composition at the new radius: the bronze Eiffel Tower should remain visible beside the mouse, clear of her ears, with room for a thumb below.

## Preserve the look and feel

- **Art:** Keep the approved soft sculpted storybook style, rounded silhouettes, subtle painted surfaces and fabric weave. Retain warm upper-left light, grounded shadows, gentle atmospheric separation, sea-glass shallows, pear-green meadows, pine shadows, lavender rock and ivory snow. No blocky geometry, angular low-poly facets, outlines or noisy textures.
- **Mouse:** Reuse the existing rigged girl mouse and her animations. Preserve her linen-beige body, long face, round ears, embroidered eyes, brown nose and stitched smile, knotted peach floral headband, pink checked top, flared denim pinafore dress, dusty pink backpack with golden straps and thin tail. Keep the bow and skirt readable from behind. Retain exactly **idle, walk and swim**, with breathing, planted steps, buoyant paddling and procedural ear, knot, pack and tail motion. Wading is a depth blend, not a new state.
- **Follow view:** Keep the stable upright three-quarter view, curved horizon and rolling Earth. Frame the standing mouse at **12–18% of portrait height**, near 15%. Turn smoothly behind her as she changes heading. Holding Right turns once by 90 degrees and continues straight, never in circles. Base each fresh direction on the current view; keep the drag reference fixed until recentered. On release, stop travel immediately while the view settles. Carry heading continuously through both poles and across the date line. No manual follow camera or pinch zoom.
- **Travel:** Keep the one-thumb floating joystick on empty lower-screen space, proportional drag and the current release, cancellation and focus-loss behavior. On desktop, retain the portrait play area, mouse input and arrow keys, including speed-capped diagonals. Walk through woodland and over slopes. All landmarks and animals stay solid: stop or slide around their actual footprints, even on slow frames or during a reaction. Do not block the surrounding terrain.
- **Explore:** Tap or click a nearby visible encounter for its own repeatable, nonblocking **1–3 second** reaction. Keep subtle animal idles, natural anatomy and smooth restarts on rapid taps. Never let a drag trigger a tap, activate a hidden target or animate both members of a pair.
- **Overview:** The existing globe button stops movement and eases out to the whole sphere. Rotate horizontally and vertically by touch, mouse drag or arrows, north up, with both poles reachable. Keep the position marker attached to the surface and hidden on the far side. Releasing a drag leaves the globe rotated without moving the mouse. A separate tap or click on the visible globe travels there, landing beside solids on the correct surface. Ignore taps outside the sphere. Toggling back without choosing restores position and heading. Preserve reduced-motion behavior.

## Landmark inventory

**Keep six and add nine, for 15 landmarks total.** Each row is one independently tappable site. Keep the existing reactions and give the additions the same small, local sense of movement.

| Work | Landmark | Geographic anchor | Tap reaction |
| --- | --- | --- | --- |
| Keep | Eiffel Tower | Paris, France | Warm lights twinkle up the lattice. |
| Keep | Giza pyramids | Giza, Egypt | Sand spirals around the bases. |
| Keep | Great Wall | Badaling, northern China | Lanterns glow in sequence along the wall. |
| Keep | Niagara Falls | Ontario–New York border | A rainbow rises in the spray. |
| Keep | Machu Picchu | Peruvian Andes | Drifting clouds part to reveal the terraces. |
| Keep | Sydney Opera House | Sydney Harbour, Australia | A musical note floats up from the sails. |
| Add | Taj Mahal | Agra, India | Ripples spread across the reflecting pool. |
| Add | Statue of Liberty | New York Harbor, USA | The torch flares softly gold. |
| Add | Mount Fuji | Honshu, Japan | Pink petals drift across the snowy cone. |
| Add | Colosseum | Rome, Italy | A band of sunlight travels through the arches. |
| Add | Golden Gate Bridge | San Francisco Bay, USA | A ribbon of fog slips under the span. |
| Add | Sugarloaf Mountain | Rio de Janeiro, Brazil | A tiny cable car glides toward the summit. |
| Add | Victoria Falls | Zambia–Zimbabwe border | Mist billows above the gorge. |
| Add | Petra Treasury | Wadi Musa, Jordan | A rosy blush spreads over the carved facade. |
| Add | Uluru | Northern Territory, Australia | A soft heat shimmer dances over the rock. |

## Wildlife inventory

**Keep all ten individuals and add six, for 16 animals across 11 species.** Keep the five existing pairs in their separate habitats. Add one individual per new species. Give every individual a unique ID, an independent reaction and a footprint that accounts for its motion.

| Work | Animal | Habitat | Tap reaction |
| --- | --- | --- | --- |
| Keep both | Elephant | Tsavo, Kenya and Chobe, Botswana | Lifts and curls its trunk, fanning its ears. |
| Keep both | Giant panda | Sichuan and the Qinling Mountains, China | Waves one paw. |
| Keep both | Kangaroo | Queensland and Western Australia | Crouches, makes one springy hop and lands. |
| Keep both | Penguin | Antarctic Peninsula and Adélie Land | Spreads its flippers and slides on its belly. |
| Keep both | Bottlenose dolphin | North Atlantic southwest of the Azores and central Pacific near Hawaii | Arches out of the water and dives back in with spray and a widening splash ring. |
| Add one | Llama | Bolivian Andes | Tilts its head inquisitively. |
| Add one | Bison | Great Plains, North America | Paws the ground with a front hoof. |
| Add one | Sloth | Brazilian Amazon | Swings gently from a branch. |
| Add one | Reindeer | Northern Scandinavia | Shakes its antlers. |
| Add one | Fennec fox | Algerian Sahara | Swivels its enormous ears toward the mouse. |
| Add one | Green sea turtle | Hawaiian waters, central Pacific | Dips below the surface in a trail of bubbles. |

Represent the Amboseli–Tsavo savanna around the existing Kenyan elephant rather than crowding it with a duplicate. Give the turtle its own patch of water clear of the Pacific dolphin. Support the sloth with a real canopy branch; the animal, not the forest, is the encounter. Check close neighbors such as Paris and Rome, Giza and Petra, and Chobe and Victoria Falls for distinct silhouettes, tap targets and safe landing spots.

## Preserve the living surface

Keep the existing offline Natural Earth atlas, smooth sphere and shared terrain sampling. Rendering, feet, props, shore transitions and jump destinations must agree on elevation and depth. Keep all seven continents recognizable: Africa, Antarctica, Asia, Australia, Europe, North America and South America. Retain real simplified coastlines, lakes, bathymetry, land cover and elevation. No political borders, fictional landmasses or runtime map requests.

- **Relief and ice:** Keep the Rockies, Andes, Alps, Atlas, Himalayas and Great Dividing Range as smooth, pronounced, walkable relief. Preserve the northern tundra, traversable Arctic sea ice, Greenland's ice sheet and icy Antarctica. Keep continuous terrain and shading at the poles and longitude seam.
- **Water:** Keep lakes, small bodies of water, enclosed shallows and continental shelves light turquoise and wadeable. Follow the real Amazon and Nile courses, including their outlets, with shallow moving water at local ground height and greener banks. Reserve swimming for connected deep blue ocean. Blend planted steps into paddling with depth; stand on the bottom in shallows and float when stopped in deep water. Preserve ripples, wake and fading wet footprints on exit.
- **Dry ground:** Keep the Sahara, Arabian Desert, Gobi, Australian interior and Atacama distinct in color and texture. Preserve the painted transition from sea to warm wet sand, fine grains, wind-shaped ridges and fading prints in sand and snow.
- **Plants:** Retain the Amazon and Congo rainforests, Southeast Asian tropics, European temperate woods, Canadian and Siberian taiga, and all 27 noninteractive meadow wildflower patches. Keep the existing 48 trees: 14 broadleaf oaks, 14 conifers, 12 tropical canopy trees and eight palms.

**Fill the vegetation gaps:** Expand to **120–160 trees total across eight families**, including the retained trees. Add birch in northern woods, acacia in the East African savanna, baobab in suitable African habitats and eucalyptus in Australia. Make the East African savanna recognizable with warm grasses and spaced crowns around Amboseli and Tsavo. Use ground color for density and sparse groves for silhouettes. Keep sightlines, navigable gaps and the Paris opening clear. Flowers and animal models do not count as trees.

## Integrate and verify

Extend the existing Three.js, TypeScript, Vite and WebGL2 implementation. Reuse the world data, offline model tools, atlas pipeline and existing assets. Author each missing model individually as optimized GLB/glTF, matching the current scale and materials. Inspect it in the development-only viewer and in the game at phone size. Fit bases to slopes and waterlines. Keep the Paris-first progressive loading order, instanced foliage, culling, coarser overview mesh and pooled effects. No heavy physics, voxel terrain or runtime asset generation.

Update the existing tests and documentation for the new dimensions and inventory. Run `npm test`, `npm run build` and `npm run test:mobile`. Verify the following before handing back the upgrade:

1. **Scale and movement:** Measure the sea-level diameter, actual Himalayan maximum, individual model bounds, speed and unobstructed lap time at multiple frame rates. Cross both poles and the date line. Check held turns, release, diagonal speed, slope contact, forest traversal, river and shelf wading, deep swimming, shore effects and wet prints.
2. **Inventory and placement:** Verify all **31 encounters** individually, including rapid repeat taps, correct reactions, solid approaches head-on and at an angle, and safe overview arrivals. Check all seven continents, eight tree families, flowers, rivers, deserts, ice and forest regions. Inspect crowded locations for blocked routes, buried bases, floating props and ambiguous hits.
3. **Phone and desktop:** Use real touch events in Playwright at **360×780, 375×812, 390×844, 393×852 and 430×932** CSS pixels. Inspect follow and overview screenshots against the original build. Check safe areas, at least 44×44 CSS pixels per touch target, joystick cancellation, desktop arrows and clicks, rotation without travel, repeated overview returns, ignored off-globe taps and jumps to land, shallows and deep water.
4. **Performance:** Target under **8 MB** for the initial playable download, at least **30 fps** on midrange phones and **60 fps** on capable phones. Measure transfer and sustained travel performance. Try real iOS Safari and Android Chrome when available. Report measured results, missed targets and unverified hardware separately from emulation.
