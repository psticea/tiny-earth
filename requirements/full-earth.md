# Full Earth — stop for art direction before writing game code

**Hard gate: generate six separate concept images before writing any game code.** Do not modify an existing game, build a prototype or model assets until I choose a direction. If image generation is unavailable, say so and stop. If either reference below is missing, ask me to reattach it by its descriptive name and stop until you have both. Do not substitute a different picture or treat a written description as the reference.

- **Palm-island globe illustration:** borrow only its pronounced curvature and the way the ground rolls out of sight. Use real Earth geography, not the island, its layout or its vegetation.
- **My Maileg mouse photograph:** use the supplied photo for the mouse's proportions, face, clothing, fabrics and personality. Keep the same identifiable mouse in every direction and in the final 3D model.

Make three pairs, one each for **painted wooden globe** (satin paint and faint grain), **soft sculpted storybook** (rounded, gently modeled forms) and **handmade textile/felt** (soft edges, fine fibers and restrained stitching). Each pair contains two individual portrait 9:16 images, not a contact sheet:

1. **Gameplay:** show the mouse near Paris from an upright three-quarter follow view, the Eiffel Tower nearby, the Alps beyond and a real stretch of coastline curving away. Show a plausible phone frame with the mouse about 15% of screen height and only the tiny overview control.
2. **Overview:** pull back to the whole sphere, centered on Europe and Africa, with ocean around the silhouette and a discreet mark at the mouse's position. Show the same world, not a flat map.

Match framing, scale, pose, geography, lighting and control placement **across the three versions of each view**. Change the art treatment, not the composition. Favor soft shapes, readable silhouettes and subtle materials that can survive a phone-sized render. Present all six images, explain each direction's strengths and mobile rendering costs, and recommend one with reasons. **Stop and wait for my explicit choice.** If you cannot produce all six, explain what is missing and stop.

## Build only after I choose

Make Full Earth a cozy digital toy for portrait mobile browsers only. Open directly on a little mouse near Paris. A player steers toward whatever catches their eye, taps to see it respond, then wanders over the horizon. Give the player room to travel between discoveries. The richness comes from different places, not more rules. No scores, missions, collectibles, fail states, tutorials, menu screens or feature layers. No blocky, Minecraft-like or generic low-poly look.

Full Earth is the richer second world. If Small Earth already exists, reuse compatible engine code, models, animation and materials, preserving its data, appearance, controls and entry point. If it does not exist, build Full Earth directly from this brief. Do not build Small Earth as a prerequisite or add a world-selection screen.

Use the mouse's standing height as **1 unit**. Earth's sea-level diameter is **40 units**. At full drag, walking and swimming both cover **0.84 surface units per second**. A continuous equatorial lap should take about **150 seconds**. Keep travel speed independent of frame rate and relief. This should feel like a little globe, not a landscape with a curved backdrop.

## Two actions, one thumb

1. **Drag to travel.** Touch an empty spot in the lower part of the screen to anchor a floating joystick under the thumb. Drag in a screen-relative direction to move; release or cancel to stop immediately and hide the stick. Walk over slopes, pass through trees and landmarks, wade into water, swim and climb out automatically. Nothing blocks travel. No jump, swim button or manual camera.
2. **Tap to explore.** Tap a nearby visible landmark or animal for its local 1–3 second reaction. A tap on the small globe control toggles between follow and overview; tap again to return to the same position and heading. Never turn a drag into a tap. Keep reactions repeatable and nonblocking, without panels, labels or rewards.

Keep the automatic three-quarter camera upright and steady, with a clearly curved horizon. In follow view, keep the mouse **12–18% of screen height** as Earth rolls underneath. Carry the local direction of travel smoothly across both poles and the longitude seam; never snap north, flip, roll the camera or teleport. Ease the overview transition without adding pinch, orbit or zoom gestures.

## Make the mouse feel handmade

Faithfully adapt my Maileg mouse photograph into a standalone, rigged 3D character, not a cutout or a photo projected onto geometry. Preserve the linen-beige body, long face, round ears, embroidered eyes, brown nose and smile, knotted peach floral headband, pink checked top, denim pinafore, pink backpack with golden straps and thin tail. Check the silhouette from behind as well as from the front.

Use exactly three character states: **idle, walk, swim**. Blend a breathing idle, small planted steps and buoyant paddling. Add procedural ear movement, headband flutter, backpack bounce and a trailing tail within those states. Let footfalls leave fading prints in snow and sand. At the shore, blend foot contact into buoyancy, add ripples and a swimming wake, then leave a short trail of wet prints on land. Stopping in water should look afloat, not like standing on the sea.

## Shape a real, walkable Earth

Preprocess documented, appropriately licensed coastline, biome and elevation data into simplified offline assets. No live map services, political borders or invented continents. Keep Africa, Antarctica, Asia, Australia, Europe, North America and South America recognizable. Place terrain, trees, landmarks and animals by latitude and longitude. Compress widths and make small placement adjustments for legibility, but preserve the right region, relative positions and land/water relationships.

- Raise the Rockies, Andes, Alps, Atlas, Himalayas and Great Dividing Range as smooth, traversable relief, not pasted-on mountain icons. The highest Himalayan summit rises **0.5 units** above sea level; keep other ranges lower. Follow the same ground surface with the mouse's feet and every placed object.
- Distinguish the Amazon and Congo rainforests, Southeast Asian tropics, European temperate woods, East African savanna and Canadian and Siberian taiga. Use ground color and texture to suggest density. Place **120–160 individual trees total** in eight reusable families: broadleaf, conifer, tropical canopy, palm, birch, acacia, baobab and eucalyptus. Keep clusters sparse enough to see the mouse and walk through them.
- Give the Sahara, Arabian Desert, Gobi, Australian interior and Atacama distinct warm or stony surfaces. Show Arctic sea ice, Greenland's ice sheet, northern tundra and an icy Antarctic landmass. Keep polar travel seamless.

Relative to the **1-unit mouse**, make landmarks about **0.4–0.5** high, animals **0.2–0.35** and trees **0.2–0.4**. Preserve distinctive silhouettes rather than literal scale. Integrate natural landmarks into the relief rather than stacking duplicate peaks or rocks on top. Spread nearby features just enough to keep them separately readable and tappable.

## Place exactly these encounters

Build **15 separate landmarks** and **10 individual animals** worldwide. Each row is one encounter, even when a landmark contains several structures. Keep every reaction local and legible at gameplay scale. The last five rows of each table are suggested design choices: use them unless I choose replacements, one for one. They are included in the totals, not optional extras.

| Landmark | Geographic anchor | Tap reaction |
| --- | --- | --- |
| Eiffel Tower | Paris, France | Warm lights twinkle up the lattice. |
| Giza pyramids | Giza, Egypt | A little spiral of sand curls around the bases. |
| Great Wall | Badaling, northern China | Lanterns glow in sequence along the wall. |
| Niagara Falls | Ontario–New York border | A rainbow forms in the spray. |
| Machu Picchu | Peruvian Andes | Clouds part to reveal the terraces. |
| Sydney Opera House | Sydney Harbour, Australia | A musical note floats up from the sails. |
| Taj Mahal | Agra, India | Ripples spread across the reflecting pool. |
| Statue of Liberty | New York Harbor, USA | The torch flares softly gold. |
| Mount Fuji | Honshu, Japan | Pink petals drift across the snowy cone. |
| Colosseum | Rome, Italy | A band of sunlight travels through the arches. |
| Golden Gate Bridge | San Francisco Bay, USA | A ribbon of fog slips under the span. |
| Sugarloaf Mountain | Rio de Janeiro, Brazil | A tiny cable car glides toward the summit. |
| Victoria Falls | Zambia–Zimbabwe border | A plume of mist billows above the gorge. |
| Petra Treasury | Wadi Musa, Jordan | A rosy blush spreads over the carved facade. |
| Uluru | Northern Territory, Australia | A soft heat shimmer dances over the rock. |

| Animal | Geographic anchor | Tap reaction |
| --- | --- | --- |
| Elephant | Amboseli, Kenya, Africa | Lifts and curls its trunk. |
| Giant panda | Sichuan, China, Asia | Waves one paw. |
| Kangaroo | Eastern Australia | Makes one springy hop. |
| Penguin | Antarctic Peninsula, Antarctica | Slides on its belly. |
| Llama | Bolivian Andes, South America | Tilts its head inquisitively. |
| Bison | Great Plains, North America | Paws the ground with a front hoof. |
| Sloth | Brazilian Amazon, South America | Swings gently from a branch. |
| Reindeer | Northern Scandinavia, Europe | Shakes its antlers. |
| Fennec fox | Algerian Sahara, Africa | Swivels its enormous ears toward the mouse. |
| Green sea turtle | Hawaiian waters, central Pacific | Dips below the surface in a trail of bubbles. |

## Build in approval stages

1. **Globe and movement.** Use Three.js, TypeScript, Vite and WebGL2. Start with a smooth sphere and a temporary scale marker or an existing compatible mouse. Use one shared height sampler for rendering, surface placement, ground contact and shore transitions. Prove travel, camera continuity and overview before adding detail. No voxels or heavy physics. Keep world dimensions, layers, placements and asset references in data, separate from reusable engine code. Keep Full Earth's data independent of any other world.
2. **Mouse and assets.** Establish a shared art guide from the chosen pair, including palette, material detail, silhouettes and unit scale. Review reusable assets against it. Model, generate or hand-author each missing 3D asset individually in an offline workflow; export optimized GLB/glTF. Inspect each in a development-only viewer from multiple angles and at actual phone size in the scene. Replace stand-ins before review. If useful after style selection, give specialist subagents bounded asset tasks under that guide, with one owner responsible for integration and consistency.
3. **Western Europe benchmark.** Polish the Paris start, Eiffel Tower and its reaction, western Alps, nearby woodland and coast. Show walking, swimming, shore effects, the curved horizon and overview on a phone-sized viewport. Use only the listed content appropriate to this area; do not add sample animals or move distant landmarks into the slice. Present the playable slice and mobile captures. **Stop for my approval before expanding to the rest of Earth.**
4. **World completion.** After approval, finish the listed regions and encounters to benchmark quality. Count benchmark assets toward the worldwide totals. Keep the initial playable download **under 8 MB** as a target; progressively load the rest from packaged assets. Use instancing, culling, levels of detail and pooled effects. Aim for at least **30 fps on midrange phones** and **60 fps on capable phones**.

## Mobile acceptance tests

- Run Playwright with touch enabled at **360×780, 375×812, 390×844, 393×852 and 430×932** CSS pixels in portrait. Send actual touch starts, moves, releases, cancels and taps, not mouse-only simulations. Inspect gameplay and overview screenshots at every size. Check safe areas, thumb clearance, at least **44×44 CSS pixels** per touch target, and the mouse's on-screen height.
- Test stopping, tap versus drag, all 25 reactions, repeated overview round trips, forest traversal, steep slopes, both shore directions, tracks and wake. Cross both poles and the date line and time a full-speed equatorial lap. Check for camera jumps, sliding feet, buried props and visible seams.
- Inspect the seven continents and verify the global counts, scale and placement. If Small Earth was present, confirm it still opens and plays unchanged. Measure initial transfer and sustained frame rate during travel. Test real iOS Safari and Android Chrome when available. Report devices, results, missed targets and unverified hardware explicitly; do not present emulation as a real-device pass.
