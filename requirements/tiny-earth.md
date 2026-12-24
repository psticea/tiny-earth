# Tiny Earth — game requirements

[Vision](vision.md) · Why Tiny Earth exists and who it is for.

Tiny Earth is a full-screen, installable 3D exploration game for mobile and desktop browsers. The player can travel over the horizon, react to discoveries up close, or pull back to see the entire planet and choose another destination. There is one continuous world, two playable mice and a wooden toy excavator, with only one explorer on screen at a time.

This is a cozy toy for **children ages 5–14**. Keep the controls simple enough for a five-year-old who cannot read yet and the discoveries interesting for a teenager. Start with Digger on a fresh stretch of dry land. Let the player steer toward a silhouette, tap to bring it to life and wander on. Give them something interesting to notice every few seconds, but nothing they have to do. No scores, missions, achievements, collectibles, unlocks, fail states, timers, feeding or care chores. The only permanent controls are two thumb joysticks, a globe button and a compact settings button.

**Every explorer can make every discovery.** Give Bow, Stripes and Digger the same places, clues, interactions and Learning subjects. Change how they respond, not what they can find. Bow is playful and adventurous, Stripes curious and affectionate, and Digger expressive through its scoop, wheels and chassis. Never require a character switch, tool selection or new control.

**Start in steady daylight.** Keep the mouse and the route ahead easy to see, including during optional night play. Show at most one prominent environmental effect at a time. When the child taps something, let that reaction take the foreground and quiet the background. Leave pauses between events; never make the child wait for a discovery or rush to catch one.

- **Opening:** On every launch or reload, online or offline, pick at random from **100 tested locations** spread across the world's continents on dry land, clear of obstacles. Skip the last ten starts when local storage is available. Face both Digger and the camera toward geographic north. Use an illustrated icon of Bow peeking over Earth, readable at phone size and under circular masks. Keep the globe capture still while loading. Replace it with the live globe and use the normal Globe-to-Explore camera transition to the chosen location, with no image fade, added wait or start button. Keep controls inactive until arrival. Skip the animation for reduced motion.
- **Settings:** One upper-left button opens and closes a small panel with language, sound, day/night and separate switches for borders and names in Globe and Explore. Show a close icon when open, check marks on enabled switches and a heading for the map options. Remember each choice. Both map layers default on in Globe and off in Explore. Use subtle country lines and distinct continental divides. Label all seven continents and five oceans. Reveal large countries first, then every country with a total surface area of at least **55,000 km²**. Resolve crowded labels in favor of the country nearest the center. In Explore, show quiet terrain lines and the current region when enabled. Do not obscure the mouse, intercept taps or require reading to play.
- **Language:** Offer English (default) and Română. Switch the interface, accessibility labels, installation help and geographic names immediately without resetting the view or the journey. Support Romanian diacritics and keep both languages available offline.
- **Day and night:** Off by default. When enabled, sweep a soft dusk boundary around the planet once every four minutes of play. Match the local light to the globe without moving the camera or the mouse. Keep the terrain readable by moonlight and leave large regions unlit. Warm only the window panes of the city homes at local dusk. Keep the landmark lights but never scatter glowing dots across the ground. Switching off restores daylight immediately.

### Homes in major cities

Use a single, separately authored miniature home at each of eight very large metropolitan areas. Each is a glimpse of a particular local residential tradition, not a generic house assigned to a continent. Give each its own GLB, footprint, roofline, entrance and window treatment. A recolor of the same shell is not a different home.

| City | Residential miniature |
| --- | --- |
| Mexico City | A brightly painted courtyard house with a flat parapet, tiled trim and recessed entrance. |
| Buenos Aires | A narrow *casa chorizo* with tall shuttered openings, a decorative cornice and a glimpse of its side patio. |
| Moscow | A warm brick apartment house with a steep metal roof, dormers and a projecting bay. |
| Tehran | A brick courtyard home with an arched porch, patterned masonry and a turquoise pool. |
| Lagos | A Lagos Island Brazilian-style family house with arched windows, an ornamental pediment and balcony. |
| Kinshasa | A low urban veranda house with deep eaves, a folded metal roof and a shaded porch behind patterned breeze blocks. |
| Dhaka | An old Dhaka townhouse with a projecting shaded balcony, pierced screens and a planted roof terrace. |
| Shanghai | A *shikumen* lane house with a carved stone door frame, dark tiled roof and walled entrance court. |

Keep these homes small beside the mouse and secondary to landmarks. Ground each on dry land within its city region, clear of trees and encounter approaches. Let the mouse slide around the walls and land safely beside them. All eight homes can be inspected in the Learning view, but short taps and contact never trigger a home reaction. They do not count as encounters. Santa's house remains an interactive landmark on the Arctic ice.

For each home, show a localized title, city and country, and a **20–30 word** museum label in English or Romanian. Count only the description. Help children spot a distinctive feature and understand what it tells them about the local building tradition or everyday life.

## World scale and travel speed

The standing mouse is **1 unit** tall. Earth measures **20 units across at sea level**, with a **10-unit radius**. Walking and wading at full speed cover **0.84 surface units per second**. Deep-ocean swimming is **30% faster (1.092 units per second)**. Blend the speed smoothly with swimming depth for joystick, arrow and tap travel, independently of frame rate, slope and direction. The walking-speed reference lap is **74.8 seconds**; an actual mixed-terrain equatorial lap is faster. Derive angular travel, placement offsets and overview framing from the radius.

**Stable world scale:** Keep animals, landmarks, houses, trees and plants at their authored size in Explore, in Globe and throughout the transition. Only camera perspective and zoom should change their apparent size. Foundations must stay on the same patch of land as the explorer approaches. Fade distant ground details without shrinking them.

**Balance landmarks by visual mass, not a common height.** Judge each whole site, including its width, depth, solid surfaces, open arches and negative space, beside the mouse at phone size. The slender Eiffel Tower may stand one mouse tall. The broad Colosseum is about **0.4 units** high and retains its wide elliptical footprint. Low rock formations, sprawling buildings and falls should read as part of the landscape, not overwhelm the mouse or hide the horizon. Scale their effects and solid footprints with them, without shrinking touch targets below 44 CSS pixels.

**Balance animals by silhouette and mass, not a fixed height range.** Compare the whole resting animal with the mouse at phone size. Keep small species noticeably smaller, but give both penguins, the fennec fox and other slight animals enough visible body mass to stand out from scenery as tappable friends in normal Explore. Judge the body itself, not just the reach of ears, tails or a supporting branch. Allow natural variation between individuals. Give the elephants unmistakable bulk, let the bear and bison feel sturdy and the antlered reindeer stand tall. A low manta can have a broad wingspan and a mostly submerged humpback can be longer than the mouse is tall. Keep approaches, animated poses and the path ahead readable. Scale solid footprints and effects with each animal and keep touch targets at least 44×44 CSS pixels.

Trees are **0.25–0.5 units** high. The highest Himalayan summit rises **1 unit above sea level**; all other terrain peaks are lower. Natural landmarks form part of the local relief; do not stack two mountains at the same point.

Give each encounter a unique, stable ID. Use latitude and longitude for placement. Allow small local offsets, narrower footprints or adjusted orientations where toy scale demands it. Preserve the region, land/water relationship and clear approaches. Looking north from near Ioannina, Greece, show Peleș Castle ahead to the right, clear of the mouse's ears, with a curved coastline and room for a thumb below.

## Art direction and character

- **Art:** Use a softly sculpted storybook style with rounded silhouettes, subtle painted surfaces and fabric weave. Combine warm upper-left light, grounded shadows and gentle atmospheric separation with sea-glass shallows, pear-green meadows, pine shadows, lavender rock and ivory snow. No blocky geometry, angular low-poly facets, outlines or noisy textures.
- **Choose an explorer:** Always start with Digger, even if the player last chose a mouse. Offer all three illustrated, touch-sized choices in Settings in English and Romanian, including offline. Keep the choice for this session only; remember other settings as before. Switch in place without changing location, route, heading, zoom, lighting or discoveries. Both mice stand exactly one unit tall. Use the same **idle, walk and swim** states for the mice, with breathing, planted steps, buoyant paddling and procedural ear, pack and tail motion. Wading is a depth blend, not a separate state.
- **Bow:** Follow the supplied fabric-doll photos. Keep her long seam-stitched linen muzzle, tiny embroidered eyes, brown nose and smile, softly folded felt ears and thin tail. Give her a knotted peach floral headscarf, coral gingham top, flared blue denim pinafore with visible topstitching, and a dusty pink quilt rolled across her back on golden straps. Show distinct fabric textures up close.
- **Stripes:** Follow the two supplied fabric-mouse references. Give her a tapered, seam-stitched linen muzzle, tiny dark embroidered eyes, round folded ears without a bow, a coral and cream striped short-sleeve knit shirt, a gathered cream skirt printed with green sprigs and small flowers, a sage-green satchel with ochre straps, soft feet and a slender tail. Keep the print and satchel visible from behind.

- **Digger (Excavator):** A **0.5-unit** wooden toy with a rounded orange cab, a cream gear badge on the red roof, chunky treaded wheels, visible wood grain and an articulated scoop with five blunt teeth. The scoop is empty between actions. Turn the wheels with actual travel and follow the slope. In water, widen the wheels into striped floats, lift the scoop between pours and bob gently above the wake. Reverse the change on land. Travel **15% faster** than the mice at the same depth (0.966 units per second on land and 1.2558 in deep water).
- **Driving:** Share the mice's steering, routes, collisions, encounters, camera controls, zoom levels and Globe travel. Keep the same camera scale. Tapping the cab, wheels or scoop uses the same minimum 44-pixel target and greeting rules. Cycle through a scoop wave, wheelie and spin without moving the camera or changing the route. Answer encounters with the scoop and chassis rather than mouse poses. Keep movement gentle on water and replace spins and bouncing with smaller gestures for reduced motion.
- **Tire tracks:** Leave two soft rows of tread marks behind the rolling wheels on dry ground. Follow turns and slopes, fading gradually. Leave no marks while stopped, turning in place, floating or jumping across the globe.
- **Night driving:** At local dusk, bring up warm front lamps that light the surface ahead and small red lights on the back. Follow Digger's heading on land and water, fade at dawn and switch off immediately in steady daylight.

### Let the mouse respond to her surroundings

- Wind catches her ears and scarf in the same direction as the nearby grass or drifting snow. A little snow settles on her head and backpack, then melts away outside the cold.
- Leave fading footprints in mud as well as sand and snow. Flowers bend as she brushes past, then spring back. She stretches out her arms for balance on steep ground and gives herself a quick shake after climbing out of a swim.
- When idle, she occasionally looks around, adjusts a backpack strap or pauses to admire a nearby sight. When an animal responds, she glances toward it. Move her eyes, head and ears, not the camera or the player's chosen heading.
- **Three greetings each:** Bow looks over her shoulder and waves, plays peekaboo, then does a happy twirl. Stripes is affectionate and curious: she blows a little heart kiss, checks her whiskers in a little gold hand mirror and banks from side to side like an airplane. She sometimes cups a paw to listen instead of adjusting her strap. They share responses to the world. Keep separate greeting cycles and cancel a departing mouse's pose when switching. Make each readable from behind and gentle in water and with reduced motion.
- **Tap the gear:** In Explore, tap the visible pink bedroll or green satchel while stopped on dry ground. Give each a forgiving phone target without taking over the head or feet. A tap elsewhere on the mouse still greets. Gear play never advances the greeting cycle, adds a control or opens Learning. Never start it on a swipe, pinch, hidden pack, moving mouse or in water. Steering interrupts immediately; restore the gear on interruption, switching or leaving Explore.
- **Bow's picnic blanket:** She unrolls her quilt with a flick, sits and leans back on her paws to enjoy the view. A corner curls over her toes. She pats it flat, it curls up again, and she rolls it back up.
- **Stripes' magnifying glass:** She rummages in her satchel, studies a little leaf, pebble or shell through a magnifier, then turns to the player. One eye looks enormous through the glass. She blinks and puts it away. Keep this distinct from her mirror greeting.
- **A long pause:** After about 15–20 seconds standing still on dry land, she stretches up onto her toes, lets out a tiny yawn and settles back down. At most once per uninterrupted rest. She never falls asleep or asks for attention.
- **Cold paws:** On her first quiet pause in snow or on polar ice, she cups her paws and warms them with a little puff of breath. Her ears relax as she finishes. Do not repeat until she has spent time somewhere warmer. Cold is never a problem the player has to solve.
- **Playing in the water:** After a few quiet seconds floating in deep water, she pats the surface with one paw and watches two small ripples spread from it. Do this once per rest, distinct from her regular wake.
- **Answer a friend:** Wave back when Santa waves, try a penguin's waddle after seeing it, and shake off an elephant's spray. Time the response to the specific action, not every tap on that place. Use the existing tap or bump; don't take over steering, move her across the map or advance her own greeting sequence.
- **React to the landscape:** After about three seconds of quiet rest, reach for a falling cherry blossom, offer a paw to a butterfly, shield her eyes from blowing desert sand or occasionally sit on dry ground to admire the ocean. Give her room to sit without touching water. Favor these gestures over adjusting her backpack. Coordinate the petal, butterfly and wind with her pose. Never turn the camera or move her to a special spot.
- Blend these gestures into the three animation states. Play one expressive gesture at a time, with several quiet seconds between spontaneous gestures. An encounter or player-directed action takes priority over an idle gesture. Never queue missed gestures, count time in overview or in the background toward a rest, or make the player wait. Steering works immediately; use small head, ear and paw movements instead of big stretches or splashes with reduced motion.

## Playing with the landscape

**One familiar action, different places.** Tap a subject to play, tap the ground to travel, or hold a nearby surface to scoop. Let the material, motion and sound explain the result. Passing through the world leaves little traces; stopping sometimes reveals a surprise. Never make the explorer wait for an animation to finish or add a tool menu, progress counter or reward.

### Dig, scoop and pour

While stopped in Explore, **hold nearby bare ground or water for 650 ms** with one finger or the primary mouse button. Show the existing filling ring. Face the spot without turning the camera. On land, take only the short, clear approach needed to reach it, never crossing water or a solid. Scoop water only within reach, from the bank, while wading or afloat. Never enter water automatically to scoop. Perform one action per hold; release and hold again to repeat.

**Show the material moving.** Bow and Stripes kneel, scrape with both paws, lift a handful and tip it beside the hole. Digger bites into the surface, curls the bucket visibly full, lifts, swings a little sideways and tips out a larger load. Time the cut, sound, falling material and growing heap to the paws or teeth. Keep the empty bucket raised while parked so the hollow stays visible and a child can hold the same spot again. Never carry a load between places.

**Make depth visible at Normal zoom on a phone.** Suggest a hollow with an uneven rim, shaded inner wall and darker bottom, plus a raised pile beside it. Use a visual illusion, not a terrain simulation. A second and third scoop in the same hollow visibly deepen it and grow the same pile. Further holds can move loose material without increasing depth or spawning more piles there. Let the sides settle and the pile subside gradually after the last scoop. Keep the effect local, fitted to the slope and clear of water, scenery and foundations. It never changes the terrain sampler, travel, collisions, Globe landings or saved world.

| Surface at the chosen spot | What comes up and where it goes |
| --- | --- |
| Soil — grassland, forest and bare earth | A tuft with fine roots gives way to dark, crumbling soil. |
| Sand — desert and beach | Golden grains stream between paws or bucket teeth and build a soft mound. |
| Snow — both poles and snowy peaks | Fluffy snow falls in small rounded clumps beside a blue-shadowed hollow. Ice stays intact. |
| Gravel — exposed mountain rock | Loose gravel and small pebbles tumble down the pile and settle close by. |
| Open water, rivers and shallows | The mice cup water and splash it back. Digger fills the bucket and pours a little waterfall. Show the stream hitting the surface, droplets and spreading rings, never a hole or heap. |

Match what the child sees under the pointer, not just the surrounding region or the explorer's feet. Use the same material for the load, hollow, pile and sound. Snow on a mountain takes precedence over gravel. A muddy bank uses soil for digging; water beside it always pours. Mud affects travel and tracks, not a sixth digging material.

### Trees and passing scenery

Keep woodland passable. In Explore, react at the point of contact and in the direction of travel, once per pass. Trees bend gently as either mouse brushes past. Digger tips the tree over like a hinged wooden toy. It shakes, then rights itself gently. Keep roots planted, never break a tree permanently and never topple a branch supporting an animal.

**Tap a nearby tree** to shake its crown. An oak drops a bouncing acorn, a palm a rolling coconut, a snowy pine a soft shower of snow and a flowering cherry a swirl of pink petals. Other trees share a simple leafy rustle. Occasionally a little bird flies out when any explorer disturbs a tree. Keep the taiga's occasional falling cone distinct. Give trees a **44×44 CSS pixel** minimum tap area without stealing taps from the explorer, encounters or controls. Trees are scenery, not solid obstacles or Learning subjects.

**On the move:** Tall grass parts around paws or wheels and springs back. Scatter a few fallen leaves in autumn-colored woodland. On muddy banks, splash mud onto paws or wheels and leave a short trail of muddy prints or paired treads. Water washes the mud away; otherwise it wears off with travel. No permanent litter or obstacles.

### Three quiet character moments

| A quiet stop | Bow and Stripes | Digger |
| --- | --- | --- |
| Deep snow | Set the gear beside her, sit, rock back onto her shoulders and sweep paws and heels. Bow makes two eager sweeps; Stripes takes her time and finishes with a foot wiggle. Sit up, admire the print, brush snow from the ears and put the gear back on. | Scrape two curved wing tracks with the bucket, pushing a little mound to the end of each. |
| Sandy beach | Lift an empty shell to an ear, listen and put it back. | Lift the shell toward the cab, tilt it and set it down. |
| Autumn woodland | Catch a falling leaf and let it go. | A leaf settles on the scoop and slips off. |

Snow compresses only where the body, paws, heels or scoop have touched. Build up shallow, uneven ridges, a dusting of powder and a soft crunch with the motion, not a stamped outline. Interrupting a sweep leaves only the partial print. Keep the marks fitted to the ground until they fade.

Occasionally a hermit crab peeks from an occupied shell instead of the explorer lifting it. Give both mice the full range, varying their poses and timing. Keep these moments rare, local and out of Globe. No precision tap, extra icon or interruption to travel. Never stack them with another pose or discovery. Give steering and deliberate actions immediate priority. Let any marks fade.

### Water in motion

Keep the painted sea-glass shallows and deep blue ocean. Let broad, slow swells carry light and shadow across open water. In the shallows, move patterns of sunlight over fixed stones and shells beneath the foam. Bob the floating explorer with the swell without moving the camera, changing depth or shifting the coastline.

- **Entering and moving:** A small splash and droplets mark entry. Planted steps push water aside in the shallows. In deep water, time two widening trails to the mice's paddle strokes to form a soft V. Give Digger two foamy wakes starting at the striped floats, not repeated circles at its center.
- **Turning and stopping:** Curve the wake along the path already travelled, pushing more water out on the outside of a turn. On stopping, let the last waves catch up, spread and settle. Keep idle bobbing, the mouse's paw pat, deliberate pours and the night glow distinct. Never leave a wake across a Globe jump.
- **Nearby life:** Small fish scatter away from an approaching swimmer or vehicle and regroup behind it. Leave the occasional leaping fish and tappable marine animals recognizable. Keep the route, silhouettes and destination dot clear.

## Controls and camera

- **Installable mobile app:** Provide a home-screen icon, scoped web app manifest and offline play after a complete initial load. Prefer fullscreen when installed, with standalone fallback on iOS. Keep the browser version edge to edge within its available viewport. In Settings, offer **Full screen** and **Install**. Enter or leave fullscreen on request, and open the native installation prompt when available. Otherwise show concise platform-specific instructions, including Safari's Add to Home Screen. No automatic prompts.
- **Typography:** Use a friendly, highly legible rounded sans serif for the map and settings. Keep it available offline. Distinguish continent, country and ocean names by weight, size and contrast without competing with the scenery. Keep Globe country names at least **16 CSS pixels** on mobile in both orientations. Hide overlapping names rather than shrinking the text.
- **Full-page play:** Fill the available browser viewport edge to edge on desktop and mobile, including ordinary windowed tabs. On a wide display, show more world to the sides rather than stretching the scene or centering a phone-shaped frame. Resize with the browser window, browser bars and phone rotation, without letterboxing, scrolling or clipping. Keep controls clear of notches, rounded corners and the home indicator. Support mouse input and arrow keys, including speed-capped diagonals.
- **Either-thumb steering:** In mobile follow view, show two small translucent joysticks, one at the **bottom left** and one at the **bottom right**, inside the safe area. Give the rings and knobs a subtle light and dark edge so they stay visible over snow, sand and grass without competing with the scenery. Leave the center open so neither thumb covers the mouse. Both do the same job. The first one touched controls movement and brightens while the other fades. Drag its knob for proportional, screen-relative movement. On release or cancellation, stop immediately, recenter the knob and restore both to their quiet resting appearance. Hide both in globe overview. A joystick gesture never triggers a tap or turns the camera.
- **Steady follow view:** Keep the upright three-quarter view, curved horizon and rolling Earth. At the normal zoom level frame the standing mouse at **12–18% of portrait height**, near 15%. The mouse faces her direction of travel, but **the camera never turns automatically**, during movement or after stopping. Holding Right keeps moving screen-right. Carry the local view orientation smoothly across both poles and the date line without snapping north.
- **Desktop Space:** In Explore, press Space for one smooth turn behind the mouse, looking along her heading. Preserve her location, direction of travel, destination and zoom. If an arrow is held, continue the same course until steering changes. New arrow presses remain screen-relative. Do not follow later turns automatically. Respect reduced motion, ignore key repeat and keep normal Space activation for focused buttons.
- **Explore zoom:** Offer Wide, Normal (default), Close and Detail in Settings in both languages. Center the mouse horizontally at every level, about 60% down the screen. Show more ground ahead without enlarging the mouse. On lowlands the centerline sky targets are about 30%, 25%, 20% and 15% respectively; let hills and scenery break the skyline naturally. On the Explore scene, spread two fingers to step closer or pinch together to step wider. Change at most one level per gesture, ignoring small movements and stopping at the end levels. Keep Settings in sync and remember the selection offline. A pinch must not turn the view, trigger a tap or interrupt travel. Ease between levels without changing heading, speed, active route or destination. Apply immediately with reduced motion. Keep continuous Globe zoom independent and restore the selected Explore view on return.
- **Tap to walk:** Tap or click visible ground or water in follow view to send her to that point at normal travel speed. She walks, wades or swims there and stops on arrival; she never teleports in follow view. A new destination replaces the old one. Joystick or arrow input takes over immediately. Opening overview or losing focus cancels travel. Ignore sky taps. A nearby visible encounter takes priority over the ground behind it.
- **Destination marker:** Show one small coral dot on the selected surface point throughout tap-to-walk, even while detouring. Move it on retargeting. Clear it on arrival, cancellation, manual takeover or opening overview. It must not intercept taps.
- **Swipe to look around:** Only while stopped, swipe with one finger outside the joystick and globe button, or drag with a mouse, to turn her and the view together in place. On touchscreens, match the motion of the ground ahead to the horizontal drag at each zoom level. Use the starting point throughout a swipe, cap the turn near the mouse and stop on release without momentum. She faces forward into the new view. Keep the camera upright at the same tilt and distance. Release to hold that view. Ignore look-around swipes during any travel, including tap-to-walk; they must not interrupt movement, queue a turn or become a tap.
- **Travel:** Walk through woodland and over slopes. All encounters and city homes stay solid: stop or slide around their actual footprints, even on slow frames or during a reaction. For tap-to-walk, go around obstacles where possible and stop at a safe reachable point if blocked. Do not block the surrounding terrain.
- **One gesture, one action:** Controls and the book take priority, then the visible explorer, encounter or study subject, then a nearby tree, then bare ground or water. Short surface taps still travel. A hold on a study subject uses the two-second Learning gesture, never the shorter scoop gesture. Never scoop through scenery or behind a target. Cancel a pending hold on drag, second touch, pinch, steering, pointer cancellation, loss of focus or target, Settings, explorer or view change. Recheck reach and surface before contact. A completed hold consumes release. Steering or retargeting interrupts an approach or action immediately; clear any load without a delayed scoop or pour.
- **Explore:** Tap or click a nearby visible encounter for its own repeatable, nonblocking **1–3 second** reaction. Start visibly responding on the tap. Blend rapid taps into the next response without stacking effects or sounds. Never let a drag trigger a tap, activate a hidden target or trigger both members of a pair.
- **Tap the mouse:** A short tap or click on her visible head or body in follow view triggers the next greeting, not the ground or an animal behind her. Keep the target at least 44 CSS pixels across without capturing the space around her tail. Preserve any active route, destination dot, heading and camera. Swipes starting on her still follow the usual look-around rules. Ignore taps during an active greeting rather than queuing animations or sounds.
- **Encounter contact:** Walking, driving, wading or swimming into an encounter triggers the same reaction, sound and explorer response as tapping it. React once per contact, even when pushing or sliding against it. Move clear and return to trigger the next response. Taps still work independently. Route planning, globe jumps and bumping into decorative city homes never trigger a reaction.
- **Globe overview:** The globe button stops movement and eases out to the whole sphere. Rotate horizontally and vertically by one-finger drag, mouse drag or arrows, north up, with both poles reachable. **Pinch to zoom in and out** on mobile or use the mouse wheel or trackpad on desktop. Keep zoom bounded between the whole sphere and a closer inspection view. Zooming never switches modes, moves the mouse or selects a destination. Keep the marker attached to the surface and hidden on the far side. After rotating or zooming, a separate tap or click on the visible globe jumps to the selected point, landing beside solids on the correct surface. Ignore taps outside the sphere. Toggling back without choosing restores the mouse's position, facing and follow view. Preserve reduced-motion behavior.

### Learning view

- **A book beside a discovery:** When the explorer approaches a visible encounter or city home, or the child taps one, show one small, wordless open book beside it. Let it gently lift into view once (fade only with reduced motion). Keep it tappable without a time limit while stopped nearby, so the child can watch the reaction first. Let it settle to a quieter opacity without pulsing. Follow the subject as the view moves, fade away when leaving and hide when the subject leaves view. After reading, leave the book hidden until another tap or a fresh approach. Keep the controls clear and extend the book's invisible tap area to at least **44×44 CSS pixels**. Tapping it opens that subject's Learning view without another reaction or movement. Keep the two-second hold as an alternative.
- **Explore only:** Hold a visible encounter or city home with one finger or the primary mouse button for **two seconds**. Give a quiet, filling ring beside the finger before opening. A short tap triggers the normal reaction for encounters only, not city homes. A completed hold never also triggers a reaction, scoop, walk or jump, even on release. Do not inspect the active explorer, other scenery, ground or anything in Globe.
- **Cancel cleanly:** A drag past the normal tap tolerance, second touch, pinch, cancellation, losing focus, opening Settings, changing views or losing the target cancels the hold. Never count hidden time. Preserve normal steering and gestures.
- **Layout:** Split the screen equally. In portrait place the model above the text; in landscape place the model on the left and text on the right. Rotate the device without resetting the model's pose or closing the view.
- **Model half:** Dim and pause the world. Open every 3D subject alone, fully framed and well lit. Drag horizontally like the globe through repeatable 360° turns. Drag vertically to look a little above and below, with limits to prevent flipping. Over the model half, spread two fingers to zoom in or pinch to zoom out, or use a mouse wheel or trackpad. Keep the model centered and limit zoom to **80–135%** of its opening size. Zooming must not turn the model or dismiss the view. Keep the chosen zoom through turns and orientation changes, and start fully framed each time the view opens. No pan or automatic spin. Give a small visual cue for rotation and zoom.
- **Text half:** Show the name, then a separate location line, then a **20–30 word** museum-style description, all in the selected language (English or Romanian). Do not count the name or location as part of the description. Identify the actual place or region of each encounter, including different locations for animals of the same species. Give a seven-year-old one clear, memorable idea about the subject: what a place was built for, how a landscape formed or how a feature helps an animal survive. Use a curiosity only when it helps explain the subject, not as unrelated trivia. Check accuracy, usefulness, interest and clarity in both languages. Revise any description rated below 8/10. Use large, high-contrast, rounded lettering with no scrolling or truncation, even on short landscape screens. Clearly indicate that tapping or clicking **anywhere in this half** returns to Explore. Do not require a precise close target. Support arrow keys to turn and Escape to leave.
- **Resume in place:** Preserve location, heading, selected explorer, zoom, journey and reaction sequence. Block background input and sounds while reading. Do not advance travel, weather or animations by the time spent inspecting. Keep the feature available offline, with no new permanent HUD or collection.

## Encounters

There are **56 world encounters: 25 landmarks, 29 animals and two hidden discoveries**. Each is independently tappable. A group of structures at one site counts as one landmark. A pair of animals counts as two encounters, each in its own habitat. Explorer greetings, reactive trees and incidental scenery are not world encounters.

### Hidden discoveries

Santa's cottage remains one of the 25 landmarks. Give two other places the same pleasure of spotting a clue and revealing a surprise. Keep each clue visible at rest and readable from different approaches at Normal phone zoom. Make it a single **44×44 CSS pixel** minimum target throughout the reveal. Use the same tap, contact, book and hold rules as other encounters. No map pins, countdowns, prerequisite digs or items to take away.

| Place and clue | Reveal for all three explorers |
| --- | --- |
| **Buried dinosaur — Mongolian Gobi**, clear of the camel. A curved fossil bone protrudes from a dune. | Sand slips away to reveal a miniature dinosaur skeleton. The bones stay still. Within reach, the mice brush off sand with their paws and Digger lifts sand away with the scoop. Wind gently covers the find again, leaving the bone visible. |
| **Pearl oyster — shallow coastal waters off Bahrain.** A fluted shell rests on the seabed with a few bubbles rising above it. | The mice reach out with a paw or Digger nudges with the scoop when close. Digger swings the scoop aside so the luminous pearl stays visible as the shell opens. Soft reflections play across the water and little fish gather before the shell closes again. |

Digging in the bare sand immediately beside the exposed bone also reveals the dinosaur on the first scoop. Use that scoop as the reveal, not a second action or a pit through the model. A hold **on the bone** still opens Learning. Scooping ordinary water near the oyster never digs up the seabed. Neither discovery depends on waiting for an idle animation. Leave each clue in place for repeat visits and keep the solid footprint stable throughout.

Show the uncovered fossil and open oyster in Learning without requiring a prior reveal. In English and Romanian, explain what fossil bones tell us about dinosaurs in the Gobi and how pearl oysters connect to Bahrain's pearling tradition. Treat the glow as a playful cue, not a claim about real pearls. The pearl, bubbles and visiting fish are not separate subjects.

### Landmarks

Let a few places move subtly before a tap: water flows, mist drifts, a cable car sways. Make the tap visibly different from the idle motion. Keep every effect close to its landmark, without camera cuts, overlays or extra controls.

Each real-world miniature must be recognizable by its own silhouette and materials, not a generic building or mountain of the same kind. Simplify and exaggerate the identifying features for a storybook, keeping detail legible at the normal phone scale and especially in Detail. At Peleș, show the long cream garden façade, dark half-timbered galleries, tall square clock tower, octagonal turret and varied slate spires from Greece as well as from the Romanian approach.

Keep the first tap's signature reaction. On second and third taps give each landmark a related variation in movement, pattern or reveal, not just a change in volume or color. While stopped the mouse points, claps and cheers in turn, except that she waves back at Santa instead of pointing. Keep this separate from her own greetings. Cycle back naturally, with no collection, timers or progress UI. In particular:

- At Peleș, let two tiny dancing silhouettes appear behind warmly lit windows on the second tap.
- Santa shows a wrapped present on the second tap; he remains a friendly visitor, not a reward dispenser.
- Give the Eiffel Tower a different light choreography at local night. In daylight too, distinguish climbing lights, a blue-white-red spiral and a crown of stars on successive taps.
- Let a second, fainter rainbow occasionally appear above Niagara's first arc.

| Landmark | Geographic anchor | Tap reaction |
| --- | --- | --- |
| Eiffel Tower | Paris, France | Warm lights climb the lattice, ending in a soft golden sparkle at the top. |
| Giza pyramids | Giza, Egypt | A spiral of sand briefly uncovers a small Egyptian carving at the base. |
| Great Wall | Badaling, northern China | Lanterns light one after another along the winding wall. |
| Niagara Falls | Ontario–New York border | A rainbow rises through the mist above flowing water, with a soft rushing sound. |
| Machu Picchu | Peruvian Andes | Soft, translucent wisps part to reveal the terraces. Keep the stonework visible through the mist. |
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
| El Castillo, Chichén Itzá | Yucatán, Mexico | A feathered-serpent shadow travels down the side of the broad staircase. Keep the stepped terraces and small summit temple distinct from the smooth-sided Giza pyramids. |
| Registan Square | Samarkand, Uzbekistan | A short ripple of turquoise and cobalt travels through the tiled arches, ending in a soft courtyard echo. Leave open space between the façades. |
| Borobudur | Central Java, Indonesia | A few small birds lift from the bell-shaped stupas, circle the upper terrace and settle. Keep the stone tiers low against the hillside. |
| Torres del Paine | Chilean Patagonia | A wisp of cloud slips between three granite towers, briefly revealing their pale tips. The rock rises directly out of the surrounding ridge. |
| Great Mosque of Djenné | Djenné, Mali | Sunlight travels across the textured earthen walls and rounded towers. Small birds lift off the projecting wooden beams and settle again. Warm evening light gathers around the entrances. |
| Monument Valley | Arizona–Utah border, USA | A small dust devil curls across ochre soil below the two Mittens and Merrick Butte. An eagle circles above them. Sunset sweeps across the red sandstone layers. |
| Angkor Wat | Siem Reap, Cambodia | Pink lotuses open in front of carved galleries and five lotus-bud towers. Their reflections shimmer in the pool. Butterflies rise from the tropical garden. |
| Gastown Steam Clock | Vancouver, Canada | Four little puffs of steam curl from the brass whistles in time with a gentle four-note chime. Light the clock faces without a loud whistle or a sudden blast. |
| Peleș Castle | Sinaia, Romania | Warm light climbs from the timber-framed wings to the tallest tower. A blue, yellow and red Romanian flag unfurls to a soft music-box tune. Keep the castle bright and welcoming. |
| Santa's cottage | Arctic sea ice near the North Pole, north of Canada | Tap the snowy cottage to light the windows and find Santa. He peeks out of the chimney, waves a mitten to soft sleigh bells and ducks back inside. Make the greeting visible from every side and leave a walkable route across the pole. |

Leave generous stretches of uninterrupted travel between discoveries. Check tree clearance around El Castillo and the Alaskan bear. On narrow land in Java, Madagascar and Patagonia, turn the footprint to fit the land and choose an inland approach. Do not widen the coast, add platforms or land the mouse in the sea to fit a site.

**Italy:** Keep the boot of the peninsula, its heel and toe, the Adriatic and Tyrrhenian coasts, and distinct Sicily and Sardinia. The Colosseum stays anchored at Rome. Let its toy-sized outer foundation extend partly over the water rather than filling the sea with land. Fit the masonry down to the surface and provide an inland arrival.

### Wildlife

The **29 animals represent 24 species**. Place one animal at each listed location. Each animal has independent reactions and a solid footprint that accounts for its motion.

Animals notice the mouse approaching with a small head turn, ear movement or glance. Keep this quieter than a tap. Give each individual **two or three distinct responses** from its row below. The first tap or bump shows the signature action; later interactions vary without immediately repeating. No special timing, combinations or progress tracking. Keep natural anatomy, gentle idle motion and a smooth return to rest. Short approaches and swimming alongside must stay near the habitat, respect terrain and leave room for the mouse to pass.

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
| 1 | Brown bear | Interior Alaska, near a forest clearing | Rises partway on its hind legs to sniff the breeze, then settles on all fours; rubs its muzzle with a paw. No roaring, looming or chasing. |
| 1 | Ring-tailed lemur | Dry woodland in southern Madagascar | Makes a short sideways hop, balancing with its striped tail; sits upright and spreads its arms to bask. |
| 1 | Oceanic manta ray | Deep Indian Ocean near the Chagos Archipelago | Banks gently past the mouse, showing its pale underside; dips one wing and turns in a small arc beneath the surface. |
| 1 | Humpback whale | South Pacific near French Polynesia | Arches its back and lifts its two-lobed flukes before slipping under; surfaces with a soft breath and a short misty spout. |
| 1 | North Island brown kiwi | North Island, New Zealand | Probes the ground with its long bill, then looks up; takes a quick pair of curious steps and fluffs its feathers. |
| 1 | North American beaver | Boreal forest in Québec, Canada | Holds a leafy twig in its paws and nibbles it; pats its broad flat tail and looks up. Keep the tail visible beside the body. |
| 1 | Musk ox | Taymyr tundra, northern Siberia | Shakes its long woolly coat; lowers its head to nose the snow, then looks up. |
| 1 | Bactrian camel | Mongolian Gobi | Lifts its head to chew with a sideways jaw movement; flicks its ears and swishes its tail. Give it two distinct humps. |
| 1 | Southern giraffe | Open woodland in southern Africa | Bends its long neck to browse and chews; lifts its head and flicks both ears. Keep its silhouette clear of the elephants and falls. |
| 1 | Sea otter | Coastal North Pacific near the Aleutian Islands | Floats belly-up, turning a shell between its paws; rolls gently and smooths its whiskers. Stay afloat and leave room for the mouse to swim alongside. |
| 1 | Atlantic puffin | Iceland | Rapidly beats its short wings; returns with several little fish held across its striped bill; tilts its head toward the explorer. Give it black and white plumage and orange webbed feet. |
| 1 | Bornean orangutan | Indonesian Borneo | Swings on long arms between tropical branches; lifts a broad leaf like an umbrella; reaches for fruit. Keep the expressive face clear of the shaggy orange fur. |
| 1 | Capybara | Pantanal, Brazil | A little bird flies up and lands back on its back; the capybara slowly chews grass; its eyes close for a nap. |

Place the Kenyan elephant in the Amboseli–Tsavo savanna. Give the turtle its own patch of water clear of the Pacific dolphin. Support the sloth with a real canopy branch; the animal, not the forest, is the encounter. Give close neighbors such as Paris and Rome, Giza and Petra, and Chobe and Victoria Falls distinct silhouettes, tap targets and safe landing spots.

## Geography and vegetation

**New Zealand:** Keep both main islands distinct, with open water in Cook Strait. Give the North Island a kiwi in a clearing and native tree ferns. Shape a narrow, walkable Southern Alps ridge with pale high points on the South Island and place small trees below the ridge. Keep both islands recognizable and reachable without enlarging their coastlines.

Use a smooth sphere and an offline atlas prepared from documented, licensed Natural Earth coastline, lake, river, bathymetry, land cover and elevation data. Rendering, feet, props, shore transitions and jump destinations must share one terrain sampler and agree on elevation and depth. Make all seven continents recognizable: Africa, Antarctica, Asia, Australia, Europe, North America and South America. Boundaries are illustrative, never physical barriers. No fictional landmasses or runtime map requests.

- **Relief and ice:** Keep the Rockies, Andes, Alps, Atlas, Himalayas and Great Dividing Range as smooth, pronounced, walkable relief. Preserve the northern tundra, traversable Arctic sea ice, Greenland's ice sheet and icy Antarctica. Keep continuous terrain and shading at the poles and longitude seam.
- **Water:** Keep lakes, small bodies of water, enclosed shallows and continental shelves light turquoise and wadeable. Follow the real Amazon and Nile courses, including their outlets, with shallow moving water at local ground height and greener banks. Reserve swimming for connected deep blue ocean. Blend planted steps into paddling with depth; stand on the bottom in shallows and float when stopped in deep water. Preserve ripples, wake and fading wet footprints on exit.
- **Dry ground:** Keep the Sahara, Arabian Desert, Gobi, Australian interior and Atacama distinct in color and texture. Preserve the painted transition from sea to warm wet sand, fine grains, wind-shaped ridges and fading prints in sand and snow.
- **Plants:** Distinguish the Amazon and Congo rainforests, Southeast Asian tropics, European temperate woods, Canadian and Siberian taiga. Scatter **27 noninteractive wildflower patches** in meadows.

Place **120–160 trees across nine families**: broadleaf oak, conifer, tropical canopy, palm, birch, acacia, baobab, eucalyptus and tree fern. Include at least 14 oaks, 14 conifers, 12 tropical canopy trees and eight palms. Place birch in northern woods, acacia in the East African savanna, baobab in suitable African habitats, eucalyptus in Australia and silver tree ferns in New Zealand. Make the East African savanna recognizable with warm grasses and spaced crowns around Amboseli and Tsavo. Use ground color for density and sparse groves for silhouettes. Leave clear sightlines, navigable gaps and an unobstructed view from Greece. Flowers and animal models do not count as trees.

## Regional discoveries

Blend these details in and out as the mouse travels. Keep them local to follow view. In overview, leave the globe, marker and selectable terrain clear. Weather never changes speed, blocks a path, hides a target or makes the mouse harder to control.

Make each signature movement recognizable at phone size with contrast against the local terrain, not a constant shower of particles. Keep foreground details clear of the mouse and nearby encounters. Show a cause and result where possible: drops splash, a fish leaves a ring, a bouncing cone scatters needles. Preserve the main action at lower rendering quality; reduce secondary detail first. Respect reduced motion and quiet the scene during an encounter.

| Region | What the child can discover |
| --- | --- |
| Arctic | Layered green and violet curtains of northern lights ripple across a blue-lavender sky. Keep them behind the actual terrain and silhouettes at every zoom, without changing time or tinting the ground. |
| Antarctica | Sparkling ice and drifting flakes occasionally build into a brief, gentle snow squall. Never a whiteout. |
| Sahara | Thin ribbons of windblown sand skim dune crests; warm air shimmers near the ground. |
| Amazon | The sky cools as a passing tropical shower falls in layers. Drops splash, water drips from leaves and blue butterflies emerge between showers. |
| African savanna | Wind travels in waves through golden grass. Her steps lift tiny puffs of dust. |
| Himalayas | Thin, broken banks of mist drift through the valleys below the peaks. Keep them anchored to the terrain as the camera turns, clear of the explorer, nearby path and discoveries. Wisps of snow blow off ridgelines. |
| Tropical islands | A bright edge of foam washes over ridged shells. A small red crab occasionally scuttles sideways, pauses and raises its claws. |
| Open ocean | Gentle swells catch the sunlight. A small fish occasionally leaps and returns with a splash and widening ring, distinct from the tappable dolphins. |
| European meadows | Butterflies drift between wildflowers. Dandelion seeds lift as the mouse brushes past. |
| Japanese countryside | Cherry blossom canopies shed a few pink petals. Keep the larger gust for a tap on Mount Fuji. |
| Canadian and Siberian taiga | On a quiet stretch below the Arctic, a conifer branch springs back as a single pine cone drops, bounces once and rolls to a stop on the forest floor. |
| Southern Ocean | In open water north of the Antarctic ice, an albatross occasionally glides low on long, still wings. Its soft shadow follows the swells and disappears as it banks away. Replace the generic jumping fish during the pass. |

Butterflies, crabs, small fish, circling birds, the albatross, pine cones, the joey and other incidental details are scenery or part of a reaction. They add no independent targets, collisions or inventory entries. Cherry trees are a flowering broadleaf variant. Their tap scatters local petals; reserve the larger gust for Mount Fuji.

### Occasional quiet surprises

These moments are scenery, not extra encounters, markers or controls. Allow only one prominent environmental moment at a time, with long stretches of ordinary travel in between. A tap or greeting takes priority. Never queue a missed moment, count hidden time, replay it on every arrival or require a player to wait. Keep paths, silhouettes and the mouse visible. In reduced motion substitute still or gently fading cues for fast movement.

- A single shooting star crosses the night sky; a few fireflies glow low in warm forests after dark.
- A small rainbow follows a clearing Amazon shower, not dry weather or ongoing rain.
- A distant migrating flock occasionally crosses a quiet horizon. These are brief sky silhouettes, not new animal encounters.
- Only while swimming in deep water at night, leave a short trail of softly fading blue bioluminescence in the wake. Use real local night, never turn night on automatically.

## Graphics and sound

Give land and water the same softly painted quality. Use warm sunlight, soft contact shadows, gently tinted regional haze and slowly moving rounded clouds with faint shadows on the ground. Let shallow water reveal submerged stones beneath moving foam. Break up grass with sparse tufts, pebbles, exposed earth and mud. Forests feature moss, fallen leaves, occasional mushrooms, varied crowns and gently moving branches. Shape rocky outcrops, ridges and snow pockets into the mountain relief. Keep these details small, nonblocking and quiet at a distance.

### Close-up detail and landscape contact

- Let the existing **Close** zoom reveal individual petals and leaves, embroidery on the mouse's clothes, more expressive animal faces, wood grain, worn masonry and roof details, and submerged details beneath clear shallows. Preserve the softly painted look. Fade fine detail at a distance, leave Wide and Globe uncluttered, and never change hit targets or collision shapes to add decoration.
- At walking distance, distinguish grass, wind-cut sand, wet banks, worn rock and snow through fine, softly painted detail. Vary the marks along a coast, let small waves wash over a darker strip of wet sand, and fade fine detail with distance to avoid shimmer. Keep the travel route and destination dot easy to read.
- At high Globe and Explore zoom, keep land textures crisp without adding noise to the water. Draw thin, smooth country boundaries and slightly heavier continental divides without enlarging blurry overview lines. Keep the current coastline, foamy shallows and ocean shading.
- Landmarks grow out of the surrounding landscape. Fit the whole base to the sampled curvature and slopes, not just the center point. Blend the edges into local soil, vegetation, rock or water. No floating edges, exposed support cylinders, flat display plinths, buried entrances or visible daylight under foundations. Real bridge spans and architectural openings remain open.
- Niagara and Victoria Falls are continuous waterways. Water approaches the brink between rocky banks, spills over a ledge, foams at the bottom and flows out into a shallow channel. The spray and rainbow originate at the impact zone. A tap strengthens the local response, then returns to the gentle continuous flow. The banks meet the terrain from above, behind and both sides. A child can wade across the exposed outflow without walking through the falls.
- Close-up reactions affect their surroundings: spray makes ripples, a landing stirs the ground and a passing foot bends vegetation. Use a few readable marks that settle quickly rather than covering the scene with particles. The mouse remains in control.

Use quiet, location-aware sound: softly alternating footfalls on grass, snow, sand and rock; short wading splashes and slower, deeper paddle strokes; woodland birds by day, occasional crickets on warm nights, wind on peaks and uneven waves at the shore. Give animals distinct, gentle sounds and landmarks short, recognizable responses. Position these cues subtly toward their source on stereo devices while keeping them clear in mono. Add occasional regional musical phrases, not a continuous soundtrack. Crossfade between places, soften ambience during a reaction and prevent repeated taps from stacking loud sounds.

Blend short, locally packaged field recordings of rainforest birds, gentle surf, snow crunches and mountain ambience with the synthesized sounds. Let distant mountain sounds echo softly. Select only recordings with verified redistribution rights; document their origin, license and edits. Use sparse, varied playback, not four simultaneous loops. Keep them available offline and out of the initial playable download.

Leave real gaps of silence on the water. Play at most one quiet wash of surf after 3.5 seconds at the waterline, with at least 40 seconds of quiet between visits. Do not layer continuous wave noise underneath, play surf on rivers or in deep water, or trigger it on every crossing. Keep wading and swimming cues brief and soft, once per full stroke cycle and only while moving.

Match short local sounds to contact: rustling leaves, crunching snow, trickling sand, clattering gravel, soft mud and pouring water. Keep these distinct from footsteps and ambient surf. Give the fossil reveal a sandy whisper and the oyster a soft bubbling sound.

Start audio only after a user gesture. Provide an accessible **Sound** switch inside settings. Remember the setting locally, silence audio when the page is hidden and make every interaction understandable without sound. No sudden loud calls, flashing lights or camera shake. With reduced motion, use quieter gestures, fewer particles and still or slowly fading atmospheric cues. Substitute a slight bend for a falling tree, short lifts for throws and quiet surface trails for large splashes. Keep the load, hollow, pile and both revealed discoveries legible.

## Technical requirements

Use Three.js, TypeScript, Vite and WebGL2. Serve a static site compatible with a GitHub Pages project subpath. Store dimensions, geographic placements and asset references in world data. Author reusable models individually offline as optimized GLB/glTF files. Provide a development-only viewer for inspecting them from multiple angles and check them at phone size in the game. Fit bases to slopes and waterlines. Use instanced foliage, culling, a coarser overview mesh and pooled effects. No heavy physics, voxel terrain or runtime model generation.

Load local effects and sounds progressively after arrival. Reuse small pools of particles and audio voices. Bound the number of active hollows, moving props and wake segments. Animate individual nearby trees without turning whole forests into separate physics objects. On slower devices, reduce distant detail, particles and shadow cost before sacrificing input responsiveness, clear silhouettes or tap feedback.

## Acceptance criteria

Document setup, controls, installation, data sources and asset generation. Verify the production build and run automated simulation, browser and offline checks (`npm test`, `npm run build`, `npm run test:mobile`, `node tests/installed.mjs`).

Use a representative half of the browser suite by default, with focused checks for changed features. Keep the full coverage below available, but run the full browser regression (`npm run test:full`) only on explicit request.

1. **Scale and movement:** Measure the sea-level diameter, actual Himalayan maximum, individual model bounds, speed and unobstructed lap time at multiple frame rates. Cross both poles and the date line. Verify that changing direction and stopping never auto-turn the view, that a stopped swipe turns both mouse and view without travel, and that swipes while moving are ignored. Check tap-to-walk arrival, retargeting, solid obstacles, manual takeover, release, diagonal speed, slope contact, forest traversal, river and shelf wading, deep swimming, shore effects and wet prints.
2. **Inventory and placement:** Verify all **56 world encounters** individually, including rapid repeat taps, correct reactions, solid approaches head-on and at an angle, and safe overview arrivals. Check first contact, sustained contact and re-approach for all 29 animals and both hidden discoveries. Confirm the manta, whale and sea otter have deep-water approaches and remain easy to locate and tap. Check all seven continents, nine tree families, flowers, rivers, deserts, ice and forest regions. Inspect crowded locations for blocked routes, buried bases, floating props and ambiguous hits.
3. **Phone and desktop:** Use real touch events in Playwright at **360×780, 375×812, 390×844, 393×852 and 430×932** CSS pixels. Inspect the opening, shoreline and overview at phone size. Check edge-to-edge viewport coverage, safe areas, at least 44×44 CSS pixels per touch target, both corner joysticks, independent thumb choice, recentering, destination marker tracking and removal, cancellation, desktop arrows and clicks. Verify overview rotation, two-finger pinch and desktop wheel zoom in both directions without travel or accidental taps, repeated overview returns, ignored off-globe taps and accurate jumps at different zoom levels to land, shallows and deep water.
4. **Performance:** Target under **8 MB** for the initial playable download. Keep the complete packaged game at or below **17 MB**. Load regional content progressively. Target at least **30 fps** on midrange phones and **60 fps** on capable phones. Measure transfer and sustained travel performance. Try real iOS Safari and Android Chrome when available. Report measured results, missed targets and unverified hardware separately from emulation.
5. **Discovery and comfort:** Visit all 12 regional settings. Check transitions while walking and after globe jumps, including an encounter tapped during weather. Confirm no competing prominent effects, obscured targets, automatic camera turns or forced pauses. Check all map modes, daylight by default, a full optional night cycle and immediate return to daylight. Exercise every animal variation, both members of each pair independently, mouse gestures, landmark details and reduced motion. Verify first-gesture audio, mute persistence, background silence and playability with sound off.
6. **Installation:** Verify that the manifest, icons and service worker resolve under the deployment path. After a complete online visit, launch offline, travel, rotate the globe and interact with encounters. Confirm fullscreen or standalone presentation on supported devices and that an incomplete update does not break the installed copy.
7. **Landscape contact:** Inspect all 25 landmarks at walking height from multiple bearings, with particular attention to Niagara, Victoria Falls, Fuji, Uluru, Sugarloaf, Machu Picchu and Torres del Paine. Compare the waterline, silhouettes and ground contact in follow and overview. Check both waterfall outflows for shallow travel, unbroken water and natural banks during idle and tap reactions.
8. **Mouse personality:** For each mouse try a long rest, a cold stop, an idle swim and all three greetings on land and in water. Check that each is readable from behind on a phone, and that waiting longer does not cause constant repetition. Start moving midway through each gesture. Tap her during a walk and beside an animal, then swipe from her body. Confirm the correct action happens without changing the route or firing a second target. Switch during travel, in Globe and while offline; confirm the route and view stay unchanged.
   **Digger:** Verify half-height, rolling wheels, an empty scoop between actions, float inflation and retraction, land and ocean speeds, steering, tap travel, greetings and encounter replies. Check paired tracks and the direction and daylight cutoff of the lamps. Switch explorers during travel, in Globe and offline. Check both languages. Reload after choosing either mouse and verify Digger, varied dry starts clear of obstacles, north-facing explorer and camera, and persistence of other settings.
9. **Homes and camera:** Inspect every home from multiple angles by day and night. Check foundation contact, collision and warm windows. Check travel, tap accuracy, marker placement, Globe returns and saved zoom at all four Explore levels.
10. **Quiet discoveries:** Check the mouse's responses against their actual triggers, second and third landmark taps, local day and night, the end of a shower, motion through deep water, interruption, long quiet intervals, reduced motion, and the return from Globe. Compare Close with Normal and Wide on a phone. Listen for environmental samples only in their habitats and verify muted and offline play.
11. **Learning view:** Cover all 56 encounters and all eight city homes in both languages. Check book appearance on approach and tap, tracking, availability after a long pause, dismissal on departure, reopening by tap and correct subject selection. Check the two-second threshold, short taps, cancellations, Globe exclusion, repeated rotations, limited tilt, bounded pinch and wheel zoom in both directions, release after opening, complete framing on each open, orientation changes, readable text on short and tall screens, offline use and return to an unchanged Explore view.
12. **Digging and pouring:** With Bow, Stripes and Digger, try all five materials, including both poles, bare rock, snowy peaks, beaches and both sides of a riverbank. At Normal phone zoom, compare the first, second, third and fourth holds for visible loads, depth, pile growth, the cap and eventual recovery. Check one action per 650 ms hold, short-tap travel, protected targets, interrupted approaches, steering during a lift, switching explorers, drags, pinches and loss of focus. Verify no stray travel, delayed effects, underwater pits or changed routes.
13. **Responsive scenery:** Walk and drive through all nine tree families and flowering cherries. Check directional bending, temporary toppling, recovery, repeated contact, family-specific taps and clear travel through a grove. With each explorer check grass recovery, leaf scatter, muddy tracks and washing, occasional birds, snow marks, shell listening or inspection, hermit crabs and leaf catches. Check interruptions, animal supports and no new book targets.
14. **Water:** Compare wading, straight travel, tight turns, stopping, floating, scooping and exiting with each explorer. Check wake origins, direction, settling, fish scattering and regrouping, shallow light, ocean swells and the night trail. Check that turning the camera and jumping in Globe leave no misplaced trails.
15. **Shared discoveries:** With each explorer independently, find Santa, the Gobi bone and the Bahrain oyster without markers or switching. Try tap, contact, digging beside the bone and holding directly on each clue. Check repeat reveals, clear sightlines, no double actions and no inventory or saved progress. Verify the new interactions offline, muted and with reduced motion on phone and desktop.
