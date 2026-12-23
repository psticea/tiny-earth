# Kefalonia & Ithaca · Four art directions

**Start with [Voyage Atlas](index.html).** Follow the pale coast into the narrow bay, find the red roofs of Argostoli, then look for pointed firs along Mount Aenos. Light and color describe the slopes without contour lines or hatching. The sea is quiet so the little boat stands out. This is a design recommendation, not a preference measured with children.

Open `index.html` directly in a WebGL 2 browser. It contains all four scenes and Three.js; no server, build or network is needed. Drag to orbit, pinch or scroll to zoom, and use two fingers or right-drag to pan. Switch materials without moving the camera. The compass restores north; **Reset** restores framing too. Keyboard: **1–4**, arrows, **+/−**, **Home**. [Matched comparison](renders/comparison.png) · [Brief](PRODUCT.md)

| Material | What to look for | Tradeoff |
| --- | --- | --- |
| [01 Voyage Atlas](renders/voyage-atlas.png) | Warm limestone, green valleys and cool shadows separate the main landforms. Pointed firs contrast with round olive crowns. | The shape of the terrain is more prominent than exact elevation. Some shading is painted into the land rather than relit. |
| [02 Paper Tide](renders/paper-tide.png) | A stack of cut card turns height into steps. Folded trees stand out against the apricot ridge. | The change in height is obvious, but continuous slopes look terraced. |
| [03 Sunlit Clay](renders/sunlit-clay.png) | Rounded olives and tapered conifers make the woodland easy to spot, with warm limestone above turquoise shallows. | Smoothing softens the shape of smaller mountain spurs. |
| [04 Carved Isles](renders/carved-isles.png) | A thick honey-colored rim, visible grain and chiseled planes make the islands feel like pieces a child can pick up. | The cut faces simplify gullies, and the rim can suggest cliffs along low shores. |

## Research translated into the scenes

- [The Mizielińskis’ *Maps*, publisher overview](https://www.penguinrandomhouse.com/books/228532/maps-by-aleksandra-mizielinska-and-daniel-mizielinski/): pair geography with small, recognizable pictures of local life. Here, the boat and woods are the cues; leave room to see the coast. This is an illustration precedent, not evidence of usability for all ages.
- [ETH Zürich, *Cartographic Design of Shaded Relief*](https://ikgrelief.ethz.ch/design/): make major forms readable at first sight. Smooth the elevation grid, derive shadows from slope direction, and avoid strong glare.
- [Rik De Keersmaeker, painterly materials interview](https://80.lv/articles/creating-painterly-style-tiles-material-with-substance-3d-designer): surface character depends on how a material reacts to light. Compare painted shade, real cut edges, smooth matte normals and faceted grain under different lighting rather than just swapping colors.
- [Aenos National Park, terrestrial ecosystems](https://aenosnationalpark.gr/en/fysiko-perivallon/chersaia-oikosystimata/): the upland woods include characteristic Kefalonian fir, not just pine. Use pointed silhouettes in the mountains and rounded crowns in the lowlands.

All artwork is original. The travel-board reference informed the idea of one coherent illustrated world, not any particular graphics or layout.

## What is measured, and what is invented

North is up at reset. The smaller northeastern island is Ithaca. Mount Aenos is the high ridge in southern Kefalonia. All versions use the same orthographic view at 45°, a local grid centered at 38.28° N, 20.585° E and the same 176 tree positions. Horizontal scale is about 4 km per scene unit. Real elevations are smoothed and raised roughly fivefold relative to horizontal distances, with small differences for each medium.

`sample.mjs` samples elevation, water and tree cover at 200 m spacing. It omits outlying islands and small islets. Narrow inlets are generalized. Canopy guides the symbolic groves, not the exact species or footprints of individual trees. Fertility, exposed stone, surface colors and the oversized boat are illustrative. The sea colors reflect proximity to shore, **not water depth**. Only Voyage Atlas adds a town symbol at [Argostoli](https://en.wikipedia.org/wiki/Argostoli) (about 38.17° N, 20.49° E); the four houses are not individual building records.

- [Mapzen Skadi N38E020](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N38/N38E020.hgt.gz) · [data sources](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md) · [credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers; SRTM and GMTED2010 courtesy of the U.S. Geological Survey; global ETOPO1 terrain data, NOAA.
- [Zanaga et al., ESA WorldCover 10 m 2021 v200](https://doi.org/10.5281/zenodo.7254221) · [access](https://esa-worldcover.org/en/data-access) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. Adapted to a coarser shoreline and canopy grid.

## Source

Four GPT-6.3 Astra high agents built `src/atlas.js`, `src/paper.js`, `src/clay.js` and `src/wood.js` respectively. The shared grid, meshes, viewer, integration refinements and captures are separate from Tiny Earth. To rebuild from this folder with current Node.js, run `npm install` then `npm run build`. Only `npm run terrain` needs the source rasters; the sampled `src/islands.bin` is included. The bundled Three.js MIT notice is in `index.html`.
