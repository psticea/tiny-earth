# Tiny Earth

[Play Tiny Earth](https://psticea.github.io/tiny-earth/)

**Install on a phone:** In Safari on iPhone, choose Share → Add to Home Screen
and enable Open as Web App if shown. In Chrome on Android, open the menu and
choose Install app or Add to Home screen. Launch from the icon for fullscreen
where supported. Allow the first online visit to finish loading and caching
the world before playing offline. Browser tabs may retain their address bar.

A full-screen mobile toy. Steer with either translucent corner joystick or the
**arrow keys** on PC. Tap the ground or water to walk or swim there.
The coral dot marks your destination until you arrive or take over. The
view stays steady until you stop and swipe to turn. Tap the Eiffel
Tower to light it. Use the globe
button to zoom out. Drag with a finger or mouse, or hold the arrow keys,
to rotate Earth without moving the mouse character. Pinch or scroll to zoom.
Tap or click a destination
to jump there, or use the button again to return without moving. The mouse wades through
lakes and the continental shelf, and swims 30% faster in the deep ocean.
The shallow Amazon and Nile run through the terrain. Watch for little
wildflower patches on the grass and wind ripples in the sand.
At Niagara and Victoria Falls the river runs over the lip, through spray
and into a shallow channel. Walk through the outflow to see the ripples.

The world has **138 trees, 15 landmarks and 16 animals**. Walk or swim
around animals and landmarks; tapping either triggers a local reaction. Find the
pyramids in Egypt, the Great Wall in China, Niagara Falls in North America,
Machu Picchu in Peru or the Opera House on Sydney Harbour. Look for elephants
in Kenya and Botswana, pandas in Sichuan and the Qinling Mountains, kangaroos
in eastern and western Australia, penguins on two Antarctic coasts and
bottlenose dolphins in the Atlantic and Pacific.

Explore Rome, Petra, the Taj Mahal, Mount Fuji, Uluru, Victoria Falls,
Sugarloaf Mountain, New York Harbor and the Golden Gate. Look for a sloth
in the Amazon canopy, a llama in the Andes, a bison on the Great Plains,
a reindeer in Scandinavia, a fennec in the Sahara and a Hawaiian sea turtle.
Tap animals again for a different response.

The Arctic lights, Antarctic snow, Sahara sand, Amazon showers, savanna dust,
Himalayan clouds, island waves, open ocean, meadow butterflies and Japanese
blossoms follow your location. The sky stays light. Sound starts on interaction;
the upper-left button remembers your mute preference.

## Art guide: B, soft sculpted storybook

Keep the mouse's linen weave, stitched smile, coral scarf, dusty rose pack
and blue denim in focus against quieter, rounded shapes. Warm light from
the upper left, sea-glass shallows, pear meadows, pine shadows, lavender
rock and ivory snow. No outlines, map labels, borders or angular facets.
Frame the mouse from behind at about 15% of portrait height. Keep the bronze
tower clear of her ears and leave the lower third free for the player's thumb.
One standing mouse is one unit; Earth is 20 across. Landmarks are balanced
by visual mass: the Eiffel Tower is one unit high and the broad Colosseum
is half a unit. The tallest Himalayan peak rises one unit. Tree crowns top out at
0.5 units and animals range from 0.25 to 0.45 units.

## Development

Use Node 24+ and `npm ci`, then `npm run dev`. Open the printed URL in a
portrait viewport. `npm test` exercises travel; `npm run build` type-checks
and bundles the site. `npx playwright install chromium --only-shell` and
`npm run test:mobile` run touch and keyboard checks in Chromium, not on real phones.

The **Publish Small Earth** workflow tests and builds pushes to `main`,
then publishes only the contents of `dist/` to GitHub Pages.
The production bundle uses relative URLs so it can live under `/tiny-earth/`
or at the root of a custom domain. No application server is needed.

`npm run materials` rebuilds the seamless painted terrain detail map.
`npm run models` rebuilds the packaged GLBs. In development use `?viewer=mouse`
to inspect a model and `?check=dolphin` to start beside an encounter. Replace
the name with another model or encounter ID from `src/world.ts`.
`npm run atlas` downloads and caches the following [public-domain Natural
Earth data](https://www.naturalearthdata.com/about/terms-of-use/) in `.cache`:

- [1:50m land polygons](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_land.geojson) and [lakes](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_lakes.geojson) for the shoreline.
- [River centerlines](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_rivers_lake_centerlines.geojson) for the shallow Nile and Amazon. The alpha channel stores their widened courses without flattening the surrounding relief.
- [200 m](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_10m_bathymetry_K_200.geojson) and [1,000 m](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_10m_bathymetry_J_1000.geojson) bathymetry contours. The red channel stores depth below the shoreline and the beach ramp above it. Only water connected to the deep Pacific through the 1,000 m mask can become swimming water.
- [1:10m hypsometric tints](https://naturalearth.s3.amazonaws.com/10m_raster/HYP_LR.zip) for relative elevation bands, exaggerated along the six mountain ranges (green). These are stylized heights, not measured metres.
- [Natural Earth II with land cover](https://naturalearth.s3.amazonaws.com/10m_raster/NE2_LR_LC.zip) for a simplified woodland, grassland, dry land and ice palette (blue).

The game reads the packed equirectangular PNG locally, with no live map requests.
The Arctic ice cap and regional biome shading are illustrative, not seasonal data.
The Paris start loads first; extra foliage, wildlife, then the remaining landmarks
load progressively. The overview draws a coarser terrain mesh.