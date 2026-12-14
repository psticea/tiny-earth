export const landmarks = [
  { name: 'tower', lat: 48.8584, lon: 2.2945, rotation: 45, clearance: .48 },
  { name: 'giza', lat: 29.98, lon: 30.6, rotation: 15, clearance: 1.08 },
  { name: 'wall', lat: 41.2, lon: 117.2, rotation: -12, clearance: 1.08 },
  { name: 'niagara', lat: 43.08, lon: -79.07, rotation: 22, clearance: 1.04 },
  { name: 'machu', lat: -13, lon: -71.9, rotation: -50, clearance: .84, width: .71, depth: .59 },
  { name: 'sydney', lat: -33.86, lon: 151.2, rotation: 23, clearance: 1.1 },
] as const

// Half-width and rear/front reach in model heights. Include the trunk,
// flukes and the penguin's forward slide without blocking a large circle.
export const footprints = {
  elephant: { halfWidth: .64, rear: .93, front: 1.18 },
  panda: { halfWidth: .62, rear: .62, front: .62 },
  kangaroo: { halfWidth: .33, rear: 1.07, front: .58 },
  penguin: { halfWidth: .39, rear: .39, front: 2 },
  dolphin: { halfWidth: .65, rear: 1.97, front: 1.97 },
}

export const animals = [
  { id:'elephant', name:'elephant', lat:-3.9, lon:38.15, rotation:85, height:.45 },
  { id:'elephant-chobe', name:'elephant', lat:-18.1, lon:24.5, rotation:-38, height:.38 },
  { id:'panda', name:'panda', lat:28.55, lon:102.1, rotation:-18, height:.36 },
  { id:'panda-qinling', name:'panda', lat:33.7, lon:106.55, rotation:-28, height:.29 },
  { id:'kangaroo', name:'kangaroo', lat:-21, lon:143.6, rotation:-52, height:.45 },
  { id:'kangaroo-west', name:'kangaroo', lat:-31.5, lon:119.2, rotation:54, height:.39 },
  { id:'penguin', name:'penguin', lat:-70.3, lon:-65, rotation:6, height:.37 },
  { id:'penguin-adelie', name:'penguin', lat:-67.7, lon:142.4, rotation:-20, height:.33 },
  { id:'dolphin', name:'dolphin', lat:27, lon:-35, rotation:68, height:.31 },
  { id:'dolphin-pacific', name:'dolphin', lat:24, lon:-155, rotation:-72, height:.28 },
] as const

export type Encounter = typeof landmarks[number] | typeof animals[number]
export const encounters = [...landmarks,...animals]
export const encounterId = (site: Encounter) => 'id' in site ? site.id : site.name
export type Tree = 'oak' | 'conifer' | 'canopy' | 'palm'
export type ModelName = Tree | Encounter['name'] | 'mouse' | 'flowers'

function grove(family: Tree, locations: [number,number,number][]) {
  return locations.map(([lat,lon,height]) => ({ family,lat,lon,height }))
}

export const earth = {
  radius: 7.5,
  summit: 1,
  speed: 0.84,
  start: { lat: 51.7, lon: 8, heading: 178 },
  assets: {
    surface: 'earth.png',
    mouse: 'mouse.glb',
    tower: 'tower.glb',
    oak: 'oak.glb',
    conifer: 'conifer.glb',
    canopy: 'canopy.glb',
    palm: 'palm.glb',
    giza: 'giza.glb',
    wall: 'wall.glb',
    niagara: 'niagara.glb',
    machu: 'machu.glb',
    sydney: 'sydney.glb',
    elephant: 'elephant.glb',
    panda: 'panda.glb',
    kangaroo: 'kangaroo.glb',
    penguin: 'penguin.glb',
    dolphin: 'dolphin.glb',
    flowers: 'flowers.glb',
  },
  tower: landmarks[0],
  woods: [
    ...grove('oak', [
      [49.8,13,.45], [51,11.5,.33], [48.2,15.3,.38], [47.6,-1.8,.35],
      [45.1,.7,.43], [47.8,6,.27], [52.5,14,.32], [35,-85,.44], [37.7,-88,.32],
      [-36,141,.45], [-34,138.9,.31], [31,110,.39],
      [-37,-72.5,.38], [40,141,.42],
    ]),
    ...grove('conifer', [
      [55,-123,.47], [53,-119,.35], [57,-106,.41], [54,-96,.5], [52,-70,.42],
      [61,15,.41], [58,66,.46], [60.6,74,.34], [60,99,.49], [58,106,.38], [61,127,.44],
      [63,-144,.43], [61,46,.39], [47,138,.45],
    ]),
    ...grove('canopy', [
      [-2,-65,.45], [-5,-61,.37], [-9,-56,.49], [1,-59,.32], [-6,-50,.4],
      [1,18,.45], [-3,22,.49], [.5,25,.36], [16,101,.47], [.3,114,.39],
      [7,-69,.4], [-7,143,.42],
    ]),
    ...grove('palm', [
      [17,-90,.45], [-12,-42,.39], [7,7,.43], [-17,47,.46],
      [10,77,.44], [4,102,.47], [-16,144,.39],
      [4,12,.42],
    ]),
  ],
  meadows: [
    [52.8,10.6,.10], [51.1,14,.086], [49.5,9.4,.093], [50.1,5.8,.08],
    [47.4,2,.11], [48.9,16,.09], [53.2,23,.12], [45,22,.085],
    [38,-91,.1], [35,-82,.095], [48,-112,.11], [51,-100,.08],
    [-25,-52,.09], [-29,-54,.115], [-3,34,.11], [7,38,.085],
    [29,107,.12], [33,113,.09], [42.8,129.9,.11], [-35,143,.095], [-28,149,.105],
    [39,-121,.10], [8,-66,.09], [-30,27,.11], [56,51,.085], [20,76,.095], [-33,116.8,.09],
  ] as const,
}
