# Small Earth — stop for art direction before writing game code

**Hard gate: generate six separate concept images before writing any game code.** Do not build a prototype, model assets or start implementation until I choose a direction. If image generation is unavailable, say so and stop. If either reference below is missing, ask me to reattach it by its descriptive name and stop until you have both. Do not substitute a different picture or treat a written description as the reference.

- **Palm-island globe illustration:** borrow only its pronounced curvature and the way the ground rolls out of sight. Use real Earth geography, not the island, its layout or its vegetation.
- **My Maileg mouse photograph:** use the supplied photo for the mouse's proportions, face, clothing, fabrics and personality. Keep the same identifiable mouse in every direction and in the final 3D model.

Make three pairs, one each for **painted wooden globe** (satin paint and faint grain), **soft sculpted storybook** (rounded, gently modeled forms) and **handmade textile/felt** (soft edges, fine fibers and restrained stitching). Each pair contains two individual portrait 9:16 images, not a contact sheet:

1. **Gameplay:** show the mouse near Paris from an upright three-quarter follow view, the Eiffel Tower nearby, the Alps beyond and a real stretch of coastline curving away. Show a plausible phone frame with the mouse about 15% of screen height and only the tiny overview control.
2. **Overview:** pull back to the whole sphere, centered on Europe and Africa, with ocean around the silhouette and a discreet mark at the mouse's position. Show the same world, not a flat map.

Match framing, scale, pose, geography, lighting and control placement **across the three versions of each view**. Change the art treatment, not the composition. Favor soft shapes, readable silhouettes and subtle materials that can survive a phone-sized render. Present all six images, explain each direction's strengths and mobile rendering costs, and recommend one with reasons. **Stop and wait for my explicit choice.** If you cannot produce all six, explain what is missing and stop.

**Approved art direction: B — soft sculpted storybook.** Use the chosen gameplay and overview pair as the visual benchmark. The updated scale and interaction rules below supersede the concept images.

## Build only after I choose

Make Small Earth a cozy digital toy for portrait mobile browsers and desktop browsers with a portrait play area. Open directly on a little mouse near Paris. A player steers toward whatever catches their eye, taps to see it respond, then wanders over the horizon. Let curiosity set the pace. No scores, missions, collectibles, fail states, tutorials, menu screens or feature layers. No blocky, Minecraft-like or generic low-poly look.

Use the mouse's standing height as **1 unit**. Earth's sea-level diameter is **15 mouse heights (15 units)**, giving it a **7.5-unit radius**. At full drag, walking and swimming both cover **0.84 surface units per second**. A continuous equatorial lap should take about **56 seconds**. Keep travel speed independent of frame rate and relief. This should feel like a small globe you can cross in a sitting, not a landscape with a curved backdrop.

## Two actions, one thumb

1. **Drag to travel.** Touch an empty spot in the lower part of the screen to anchor a floating joystick under the thumb. Drag in a screen-relative direction to move; release or cancel to stop immediately and hide the stick. Walk over slopes and through woodland. **Landmarks and animals are solid:** stop at their footprint or slide along the edge when steering around them. Never walk or swim through a structure or animal, even at low frame rates. Wade or swim automatically according to depth. No jump button, swim button or manual camera.
2. **Tap to explore or travel.** Tap a nearby visible landmark or animal for its local 1–3 second reaction. Tap the globe control to open overview. **Tap a visible point on the globe to jump there** and ease back to follow view. Land beside a landmark or animal rather than inside it; arrive walking, wading or swimming as appropriate. Tapping the globe control again without choosing a point returns to the same position and heading. Ignore taps outside the sphere. Never turn a drag into a tap. Keep reactions repeatable and nonblocking, without panels, labels or rewards.

**Rotate in overview.** Drag with a finger or mouse to turn Earth horizontally and vertically, keeping north up and allowing both poles to come into view. The position marker follows the surface and disappears on the far side. Releasing a drag leaves the globe in place, never triggers a jump and never moves the mouse character. A separate tap or click selects a destination on the rotated globe.

**PC controls:** Hold the arrow keys to move relative to the screen; combine two keys for diagonal travel at the same maximum speed. Releasing the keys, switching away or opening overview stops movement. In overview the arrow keys rotate Earth instead. Click to interact or choose a globe destination.

**Follow her heading.** When she changes direction, rotate the planet smoothly around her local upright axis until the camera is behind her. A held direction makes one turn, then continues straight, never in circles. For example, holding Right turns her 90° to the right once. Interpret a fresh arrow direction or new drag relative to the view at that moment. Keep the joystick's reference steady within a drag until it returns to center. Releasing stops travel immediately while the view finishes settling. Preserve the follow heading across overview round trips.

Keep the automatic three-quarter camera upright and steady, with a clearly curved horizon. In follow view, keep the standing mouse **12–18% of screen height** as Earth rolls underneath. Carry the local direction of travel smoothly across both poles and the longitude seam; never snap north, flip, roll the camera or teleport during continuous travel. Only a deliberate overview selection jumps to a new place. Ease the overview transition without adding pinch or manual zoom gestures. Manual rotation is available only in overview.

## Make the mouse feel handmade

**The mouse is a girl.** Faithfully adapt my Maileg mouse photograph into a standalone, rigged 3D character, not a cutout or a photo projected onto geometry. Preserve her linen-beige body, long face, round ears, embroidered eyes, brown nose and smile, knotted peach floral headband, pink checked top, flared denim pinafore dress, pink backpack with golden straps and thin tail. Make the bow and skirt recognizable from behind as well as from the front at phone size.

Use exactly three character states: **idle, walk, swim**. Blend a breathing idle, small planted steps and buoyant paddling. Add procedural ear movement, headband flutter, backpack bounce and a trailing tail within those states. Let footfalls leave fading prints in snow and sand. At the shore, blend foot contact into buoyancy, add ripples and a swimming wake, then leave a short trail of wet prints on land. She stands on the bottom in shallows and floats when stopped in deep water.

## Shape a real, walkable Earth

Preprocess documented, appropriately licensed coastline, biome and elevation data into simplified offline assets. No live map services, political borders or invented continents. Keep Africa, Antarctica, Asia, Australia, Europe, North America and South America recognizable. Place terrain, trees, landmarks and animals by latitude and longitude. Compress widths and make small placement adjustments for legibility, but preserve the right region, relative positions and land/water relationships.

- Raise the Rockies, Andes, Alps, Atlas, Himalayas and Great Dividing Range as pronounced, smooth, traversable relief, not pasted-on mountain icons. The highest Himalayan summit rises **1 unit (one standing mouse)** above sea level; keep other ranges lower. Follow the same ground surface with the mouse's feet and every placed object.
- **Water depth varies.** Keep lakes, small bodies of water and coastal shelves shallow enough to wade through with planted steps and gentle ripples. Reserve swimming for deep ocean water. Blend the waterline and motion continuously as depth changes. Make shallow water visibly lighter and more turquoise than deep blue ocean, using the same depth data for rendering and movement.
- Follow real **Amazon and Nile** river courses with shallow, gently moving water and greener banks. Carry the same soft painted texture from the sea into the land, with warm wet sand, fine grains and wind-shaped ridges. Scatter small clusters of wildflowers in meadows without adding interactions or obscuring the tree silhouettes.
- Distinguish the Amazon and Congo rainforests, Southeast Asian tropics, European temperate woods and Canadian and Siberian taiga. Use ground color and texture to suggest density. Place **48 individual trees total** in four reusable families: broadleaf, conifer, tropical canopy and palm. Leave sightlines and open ground between clusters.
- Give the Sahara, Arabian Desert, Gobi, Australian interior and Atacama distinct warm or stony surfaces. Show Arctic sea ice, Greenland's ice sheet, northern tundra and an icy Antarctic landmass. Keep polar travel seamless.

Make each landmark **1 unit high**, the same height as the standing mouse. For a landmark with several structures, measure from the base to the highest point of the group. Make animals **0.25–0.45 units** high and trees **0.25–0.5 units** high. Preserve distinctive silhouettes rather than literal scale. Spread nearby features just enough to keep them separately readable and tappable.

Match the approved storybook quality throughout: softly sculpted silhouettes, fine fabric and painted material detail, rounded foliage, readable landmark craftsmanship, grounded contact shadows and gentle atmospheric separation. Avoid noisy surfaces, floating props and clutter that hides the mouse.

## Place exactly these encounters

Build **six separate landmarks** and **ten individual animals** worldwide. Each landmark counts once, even when it contains several structures. Place two of each species in distinct natural habitats. Each individual reacts independently when tapped. Keep every reaction local and legible at gameplay scale. Give the animals natural proportions, recognizable anatomy and lifelike motion while keeping the softly sculpted storybook materials.

| Landmark | Geographic anchor | Tap reaction |
| --- | --- | --- |
| Eiffel Tower | Paris, France | Warm lights twinkle up the lattice. |
| Giza pyramids | Giza, Egypt | A little spiral of sand curls around the bases. |
| Great Wall | Badaling, northern China | Lanterns glow in sequence along the wall. |
| Niagara Falls | Ontario–New York border | A rainbow forms in the spray. |
| Machu Picchu | Peruvian Andes | Clouds part to reveal the terraces. |
| Sydney Opera House | Sydney Harbour, Australia | A musical note floats up from the sails. |

| Animal | Geographic anchor | Tap reaction |
| --- | --- | --- |
| Elephant | Tsavo, Kenya and Chobe, Botswana | Lifts and curls its trunk. |
| Giant panda | Sichuan and the Qinling Mountains, China | Waves one paw. |
| Kangaroo | Queensland and Western Australia | Makes one springy hop. |
| Penguin | Antarctic Peninsula and Adélie Land | Slides on its belly. |
| Bottlenose dolphin | North Atlantic southwest of the Azores and central Pacific near Hawaii | Arches out of the water and splashes back in. |

## Build in approval stages

1. **Globe and movement.** Use Three.js, TypeScript, Vite and WebGL2. Start with a smooth sphere and a temporary scale marker. Use one shared height sampler for rendering, surface placement, ground contact and shore transitions. Prove travel, camera continuity and overview before adding detail. No voxels or heavy physics. Keep world dimensions, layers, placements and asset references in data so the engine and assets can be reused. Build only Small Earth; do not create another world or a world selector.
2. **Mouse and assets.** Establish a shared art guide from the chosen pair, including palette, material detail, silhouettes and unit scale. Model, generate or hand-author each reusable 3D asset individually in an offline workflow; export optimized GLB/glTF. Inspect each in a development-only viewer from multiple angles and at actual phone size in the scene. Replace stand-ins before review. If useful after style selection, give specialist subagents bounded asset tasks under that guide, with one owner responsible for integration and consistency.
3. **Western Europe benchmark.** Polish the Paris start, Eiffel Tower and its reaction, western Alps, nearby woodland and coast. Show walking, swimming, shore effects, the curved horizon and overview on a phone-sized viewport. The Eiffel Tower is the only encounter here. No Colosseum, extra animals or decorative substitute landmarks. Present the playable slice and mobile captures. **Stop for my approval before expanding to the rest of Earth.**
4. **World completion (approved).** Finish the listed regions and encounters to benchmark quality. Count benchmark assets toward the worldwide totals. Keep the initial playable download **under 8 MB** as a target; progressively load the rest from packaged assets. Use instancing, culling, levels of detail and pooled effects. Aim for at least **30 fps on midrange phones** and **60 fps on capable phones**.

## Mobile acceptance tests

- Run Playwright with touch enabled at **360×780, 375×812, 390×844, 393×852 and 430×932** CSS pixels in portrait. Send actual touch starts, moves, releases, cancels and taps, not mouse-only simulations. Inspect gameplay and overview screenshots at every size. Check safe areas, thumb clearance, at least **44×44 CSS pixels** per touch target, and the mouse's on-screen height.
- Test stopping, tap versus drag, all sixteen encounters, repeated overview round trips, jumps to land, shallow water, deep ocean, animals and landmarks, and ignored taps outside the sphere. Test solid landmarks and animals head-on and at an angle, forest traversal, steep slopes, lake and shelf wading, both shore directions, tracks and wake. Cross both poles and the date line and time a full-speed equatorial lap. Check for camera jumps, sliding feet, buried props and visible seams.
- Inspect the seven continents and verify the global counts, scale and placement. Measure initial transfer and sustained frame rate during travel. Test real iOS Safari and Android Chrome when available. Report devices, results, missed targets and unverified hardware explicitly; do not present emulation as a real-device pass.
