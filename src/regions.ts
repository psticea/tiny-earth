// Local weather follows the mouse, not the patch of globe under the camera.
export function regionAt(lat: number, lon: number, depth: number, elevation: number) {
  if (lat >= 66) return 'arctic'
  if (lat <= -64) return 'antarctica'
  if (lat <= -60 && depth >= .76) return 'southern'
  if (depth >= .46) return 'ocean'
  if (lat >= 50 && depth === 0 && elevation < .34 &&
    ((lon >= -141 && lon <= -56) || (lon >= 60 && lon <= 150))) return 'taiga'
  if (lat > -14 && lat < 5 && lon > -75 && lon < -48 && elevation < .34) return 'amazon'
  if (lat > 25 && lat < 35 && lon > 72 && lon < 100 && elevation > .19) return 'himalayas'
  if (lat > 30 && lat < 46 && lon > 129 && lon < 146 && lon > lat * .9 + 97) return 'japan'
  if (lat > 15 && lat < 32 && lon > -17 && lon < 34 && depth < .1) return 'sahara'
  if (lat > -23 && lat < 10 && lon > (lat < -10 ? 18 : 29) && lon < 42 && depth < .1) return 'savanna'
  if (lat > 41 && lat < 58 && lon > -10 && lon < 33 && depth < .1 && elevation < .27) return 'meadows'
  if (Math.abs(lat) < 26 && elevation < .07 &&
    (lon > 95 || lon < -95 || (lon > 42 && lon < 82) ||
      (lat > 9 && lon > -90 && lon < -58))) return 'islands'
  return 'other'
}

export type Region = ReturnType<typeof regionAt>
