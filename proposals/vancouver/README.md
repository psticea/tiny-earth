# Vancouver from the water

Two small material studies for **Tiny Earth**, using the actual Gastown Steam Clock, terrain and explorer from `5d8affc`. The clock is the city cue. This is the game's compressed atlas, not a street-level reconstruction of Vancouver.

![Three identical phone crops: the original, A with distant ridge air, and B with a softer inlet edge](comparison.png)

Full phone frames: [Original](images/original.png) · [A: Ridge air](images/a.png) · [B: Inlet wash](images/b.png). The [unmodified land approach](images/approach.png) is context only, **not** the control for either treatment.

**Try A first.** At phone size the pines now lead the eye back through the hills instead of all standing out equally. The clock still looks like a little brass toy, and the player gets exactly the same shoreline to steer toward. B quiets the glaring rim more noticeably, but a wider green shelf can suggest a longer wade than the game actually allows. Judge these separately rather than stacking them.

## What the phone shows

The world feels like a painted relief globe with little toys stood on it. Rounded snowy humps catch cream light on the left and turn lavender in the shade. The scattered trees have distinct tiers, yellow tips and short contact shadows. Broad strokes follow the water; smaller marks pick out grass and stones. The richest warm colours belong to Digger's wood, red roof and the clock's brass. Even without a label, the dial and pipes give the eye somewhere to go.

The [vision](../../requirements/vision.md) asks children to choose their own route. Here the decision is simply what to steer toward next. The land approach puts the clock against quiet blue, but crops a second bright landmark into the left edge. From the water, the whole route fits without moving any object. Two details become easier to judge:

- **Behind the dial:** near and far conifers have almost the same dark edges. The tree high on the right draws attention through the pale sky, and the white cap meets the clock's brass pipes. It takes a second look to sort the near trees from the far slope.
- **Below the base:** the curved coast makes a good guide, but in places a narrow cream line goes almost straight into dark blue. The tiny patch of turquoise just below the clock has a similarly bright rim. At phone size those two edges compete.

The palette and lighting come from [the brief](../../requirements/tiny-earth.md#art-direction-and-character), [sun and sky](../../src/main.ts), [terrain and shading](../../src/surface.ts) and [painted materials](../../src/materials.ts). The existing [tree placements](../../src/groves.ts) and [landmark model placement](../../src/world.ts) carry the geography. Neither proposal is a new composition.

## Two independent treatments

**A · [Ridge air](a.js), by `ridge-air`.** Cool the lavender shoulders of the snowy hills, then gradually soften the farther green slopes and conifers with distance from the camera. Compare the fir at the top right with the one beside the clock. Their silhouettes stay sharp, but the rear one is lighter and bluer. The warm near trees, white caps and water survive. The distant birches now look a little more yellow by comparison. The colour treatment fades with distance from Gastown and switches off for the day/night cycle; it is not a night study. One shared strength uniform and extra shader arithmetic, no new texture reads.

**B · [Inlet wash](b.js), by `inlet-wash`.** A coarser sample of the existing atlas spreads jade into the first strip of blue. The original brush strokes break up the white rim and the little pool loses its bright edge. Follow the curve on the right and the islet on the left. The richer colour makes the inlet easier to follow, but some of the crisp foam is lost. The coarse sample estimates how enclosed water is, **not** its real depth. This costs an extra atlas read in the local shore and water region; no shoreline, collision or swimming threshold moved.

Both agents used GPT-6.3 Astra, high effort. These are edits to the live 3D materials, not image filters. Neither adds geometry, assets to load, lights or render passes.

**Cost and limits.** In a fixed-time Chromium WebGL capture, all three rendered 80 draw calls at 390 × 844 and 176 at 1280 × 800. Matching call counts do not measure shader time. The standalone treatment sources gzip to about 1.2 KB (A) and 0.8 KB (B); this folder is outside the shipping bundle. The game targets under 8 MB initially, at most 17 MB packaged, and 30/60 fps on midrange/capable phones. Those hardware rates are unverified: software WebGL can trigger the game's low-power fallback in real time. Before adoption, check moving approaches, other zooms, dusk and sustained travel on actual phones.

## Research behind the choices

- [Destination Vancouver: Gastown](https://www.destinationvancouver.com/neighbourhoods/gastown) identifies the Steam Clock as a neighbourhood landmark. Its silhouette already does more for this view than a generic row of houses would.
- [Destination Vancouver: Stanley Park](https://www.destinationvancouver.com/things-to-do/stanley-park) describes rainforest, beaches and views of Burrard Inlet and the snow-dusted North Shore Mountains. [Michael Aliprandini: Vancouver, Landscape](https://www.ebsco.com/research-starters/geography-and-cartography/vancouver/) explains the peninsula, protected harbour and mountains rising beyond the Fraser lowlands. That juxtaposition, not a literal mapping of each hill or pool, is the reference for both studies.
- **A:** The [National Gallery on aerial perspective](https://www.nationalgallery.org.uk/paintings/glossary/aerial-perspective) describes how gradual tonal shifts imply space. [Three.js fog](https://threejs.org/docs/pages/Fog.html) illustrates the value of a clear near zone. Keep the brass, snow and explorer legible; let the background lose some contrast rather than turning the whole day grey.
- **B:** Jasper Flick's [Hex Map 8: Water, Shore Water](https://catlikecoding.com/unity/tutorials/hex-map/part-8/) separates shoreline influence from open-water waves, varying foam along the edge. Use the atlas already present on the sphere to soften that transition, not a second coastline or a new simulation.

## Run locally

Keep this folder at `proposals\vancouver` in the Tiny Earth checkout. From the repository root, install the locked dependencies with `npm.cmd ci` if missing. Run any one of these commands and open the printed URL. They also work in separate terminals for side-by-side inspection. Stop each with Ctrl+C.

```powershell
node .\proposals\vancouver\study.mjs original
node .\proposals\vancouver\study.mjs a
node .\proposals\vancouver\study.mjs b
```

Use a fresh browser profile at 390 × 844 CSS pixels for the reference view. Live play uses the game's normal input, settings and animation. For exact stills, install the Playwright Chromium browser if absent (`npx.cmd playwright install chromium`), then run:

```powershell
node .\proposals\vancouver\study.mjs original --capture
node .\proposals\vancouver\study.mjs a --capture
node .\proposals\vancouver\study.mjs b --capture
node .\proposals\vancouver\compare.mjs
```

The original starts stock Vite without a treatment. For A or B only, [the study server](study.mjs) adds one import in memory before the game's first draw. It never writes the game sources. These experiments depend on the shader and startup code of this revision; they are not installed by the normal game or build.

**Shot contract:** `/?check=gastown&bearing=60`, Normal Explore lens, floating Digger, daylight, default shadows, no map layers. Chromium emulates a touch phone at DPR 2 with reduced motion; capture holds the animation timestamp constant. The same in-game clock anchor projects to (195, 331.4) CSS pixels. The plate takes the full width and rows 90–619 CSS pixels of each 390 × 844 frame, without rescaling or retouching. `/?check=gastown` without a bearing gives the separate dry-land approach.
