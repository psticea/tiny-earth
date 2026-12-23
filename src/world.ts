import { newTrees } from './groves.ts'

export const landmarks = [
  // GLBs are normalized to unit height. Broad, dense silhouettes sit lower.
  { name:'tower', lat:48.8584, lon:2.2945, rotation:45, clearance:.48, width:1, rise:1, depth:1 },
  { name:'giza', lat:29.5, lon:29, rotation:15, clearance:.65, width:.56, rise:.55, depth:.56 },
  { name:'wall', lat:41.2, lon:117.2, rotation:-12, clearance:.73, width:.68, rise:.51, depth:.58 },
  { name:'niagara', lat:44.5, lon:-81.5, rotation:22, clearance:.67, width:.55, rise:.52, depth:.55 },
  { name:'machu', lat:-13, lon:-71.9, rotation:-50, clearance:.66, width:.60, rise:.56, depth:.52 },
  { name:'sydney', lat:-33.86, lon:151.2, rotation:23, approach:105, sideView:.69, distance:1.14, clearance:.73, width:.61, rise:.54, depth:.54 },
  { name:'taj', lat:27.17, lon:78.04, rotation:-12, clearance:.68, width:.63, rise:.61, depth:.57 },
  { name:'liberty', lat:40.55, lon:-73.8, rotation:24, approach:-10, sideView:.69, distance:1.14, clearance:.49, width:.66, rise:.82, depth:.66 },
  { name:'fuji', lat:35.36, lon:138.73, rotation:8, approach:40, sideView:.69, distance:1.29, clearance:.67, width:.61, rise:.55, depth:.57 },
  { name:'colosseum', lat:41.89, lon:12.49, rotation:-38, approach:94, sideView:1.06, distance:.76, clearance:.56, width:.59, rise:.395, depth:.50 },
  { name:'bridge', lat:37.82, lon:-122.48, rotation:18, clearance:.8, width:.76, rise:.55, depth:.62 },
  { name:'sugarloaf', lat:-22.95, lon:-43.16, rotation:-12, clearance:.67, width:.63, rise:.59, depth:.61 },
  { name:'victoria', lat:-16.65, lon:28.25, rotation:12, approach:-60, sideView:.69, distance:1, clearance:.59, width:.61, rise:.49, depth:.61 },
  { name:'petra', lat:30.6, lon:37.4, rotation:15, clearance:.55, width:.63, rise:.57, depth:.63 },
  { name:'uluru', lat:-25.34, lon:131.03, rotation:-23, clearance:.70, width:.61, rise:.43, depth:.57 },
  { name:'castillo', lat:19.36, lon:-89.22, rotation:-20, approach:30, sideView:.69, distance:1.29, clearance:.47, width:.226, rise:.27, depth:.226 },
  { name:'registan', lat:39.65, lon:66.97, rotation:0, clearance:.81, width:.39, rise:.46, depth:.38 },
  { name:'borobudur', lat:-7.46, lon:110.9, rotation:-5, approach:55, sideView:.94, distance:.91, clearance:.425, width:.208, rise:.245, depth:.114 },
  { name:'torres', lat:-50.82, lon:-72.74, rotation:110, approach:-165, clearance:.61, width:.55, rise:.65, depth:.46 },
  { name:'gastown', lat:49.82, lon:-122.35, rotation:108, approach:235, sideView:.68, distance:.92, clearance:.35, width:.69, rise:.73, depth:.69 },
  { name:'peles', lat:45.36, lon:25.54, rotation:-19, approach:45, sideView:1.65, distance:.61, clearance:.56, width:.48, rise:.65, depth:.44 },
  { name:'santa', lat:86, lon:-105, rotation:-19, sideView:.62, distance:1.24, clearance:.59, width:.77, rise:.88, depth:.75 },
  { name:'djenne', lat:13.91, lon:-4.55, rotation:142, approach:195, sideView:.68, distance:1.1, clearance:.65, width:.45, rise:.48, depth:.42 },
  { name:'monument', lat:36.98, lon:-110.1, rotation:65, approach:285, sideView:.58, distance:1.13, clearance:.70, width:.43, rise:.45, depth:.39 },
  { name:'angkor', lat:13.72, lon:103.88, rotation:114, approach:235, sideView:1.6, distance:.66, clearance:.58, width:.35, rise:.39, depth:.33 },
] as const

// Half-width and rear/front reach in model heights. Include the trunk,
// flukes and the penguin's forward slide without blocking a large circle.
export const footprints = {
  elephant: { halfWidth: .65, rear: .97, front: 1.2 },
  panda: { halfWidth: .62, rear: .76, front: .77 },
  kangaroo: { halfWidth: .33, rear: 1.07, front: .58 },
  penguin: { halfWidth: .67, rear: .67, front: 2 },
  dolphin: { halfWidth: .65, rear: 1.97, front: 1.97 },
  llama: {halfWidth:.28,rear:.47,front:.78},
  bison: {halfWidth:.47,rear:.94,front:1.05},
  sloth: {halfWidth:.87,rear:.87,front:1.07},
  reindeer: {halfWidth:.41,rear:.51,front:.97},
  fennec: {halfWidth:.62,rear:1.02,front:.68},
  turtle: {halfWidth:1.57,rear:1.72,front:1.94},
  bear: {halfWidth:.42,rear:.98,front:1.07},
  lemur: {halfWidth:.65,rear:.92,front:.70},
  manta: {halfWidth:1.59,rear:1.59,front:1.59},
  whale: {halfWidth:1.37,rear:2.34,front:1.90},
  kiwi: {halfWidth:.48,rear:.65,front:1.14},
  beaver: {halfWidth:.53,rear:1.17,front:.98},
  muskox: {halfWidth:.52,rear:.86,front:1.09},
  camel: {halfWidth:.30,rear:.79,front:.77},
  giraffe: {halfWidth:.20,rear:.37,front:.62},
  otter: {halfWidth:.86,rear:1.34,front:1.81},
  puffin: {halfWidth:.68,rear:.68,front:.68},
  orangutan: {halfWidth:.57,rear:.57,front:.57},
  capybara: {halfWidth:.55,rear:.76,front:1.14},
}

export const animals = [
  { id:'elephant', name:'elephant', lat:-3.97, lon:38.03, rotation:-66, approach:12, sideView:.61, distance:1.22, height:.61 },
  { id:'elephant-chobe', name:'elephant', lat:-19.45, lon:21.1, rotation:-12, approach:-30, sideView:.65, distance:1.35, height:.51 },
  { id:'panda', name:'panda', lat:27.55, lon:102.7, rotation:-18, height:.40 },
  { id:'panda-qinling', name:'panda', lat:33.7, lon:106.55, rotation:-28, height:.32 },
  { id:'kangaroo', name:'kangaroo', lat:-21, lon:142.8, rotation:-32, height:.53 },
  { id:'kangaroo-west', name:'kangaroo', lat:-31.5, lon:119.2, rotation:54, height:.42 },
  { id:'penguin', name:'penguin', lat:-70.3, lon:-65, rotation:6, sideView:.56, height:.45 },
  { id:'penguin-adelie', name:'penguin', lat:-68.7, lon:142, rotation:-20, approach:30, sideView:.56, height:.40 },
  { id:'dolphin', name:'dolphin', lat:27, lon:-35, rotation:68, height:.31, immersion:.35 },
  { id:'dolphin-pacific', name:'dolphin', lat:24, lon:-155, rotation:-72, height:.28, immersion:.35 },
  { id:'llama', name:'llama', lat:-19.9, lon:-64.8, rotation:-22, height:.54 },
  { id:'bison', name:'bison', lat:43, lon:-102, rotation:34, height:.52 },
  { id:'sloth', name:'sloth', lat:-4.5, lon:-60, rotation:0, height:.34 },
  { id:'reindeer', name:'reindeer', lat:67, lon:22, rotation:-36, height:.65 },
  { id:'fennec', name:'fennec', lat:25, lon:3, rotation:25, height:.40 },
  { id:'turtle', name:'turtle', lat:18, lon:-161.9, rotation:-42, height:.22, immersion:.35 },
  { id:'bear', name:'bear', lat:64.6, lon:-150, rotation:38, height:.49 },
  { id:'lemur', name:'lemur', lat:-22.5, lon:45.68, rotation:-124, approach:155, height:.45 },
  { id:'manta', name:'manta', lat:-8, lon:72, rotation:-23, height:.29, immersion:.398 },
  { id:'whale', name:'whale', lat:-18, lon:-150, rotation:34, height:.34, immersion:.504 },
  { id:'kiwi', name:'kiwi', lat:-38.46, lon:175.7, rotation:-49, approach:100, sideView:1.45, distance:.56, height:.29 },
  { id:'beaver', name:'beaver', lat:52.7, lon:-75, rotation:150, approach:150, sideView:.7, distance:.99, height:.39 },
  { id:'muskox', name:'muskox', lat:72.7, lon:101, rotation:-48, sideView:.75, distance:1.2, height:.48 },
  { id:'camel', name:'camel', lat:44, lon:101, rotation:-144, approach:75, sideView:.62, distance:1.22, height:.65 },
  { id:'giraffe', name:'giraffe', lat:-26.1, lon:25, rotation:-57, sideView:.56, distance:1.3, height:.86 },
  { id:'otter', name:'otter', lat:51, lon:-169, rotation:-51, sideView:.62, distance:1.18, height:.32, immersion:.34 },
  { id:'puffin', name:'puffin', lat:64.76, lon:-21.1, rotation:135, approach:190, sideView:2.6, distance:.51, height:.36 },
  { id:'orangutan', name:'orangutan', lat:-2.95, lon:114.45, rotation:-71, approach:50, sideView:1.05, distance:.765, height:.52 },
  { id:'capybara', name:'capybara', lat:-16.7, lon:-56.63, rotation:135, approach:285, sideView:.65, distance:1.14, height:.44 },
] as const

export const hiddenDiscoveries = [
  { name:'fossil', lat:46.1, lon:109.4, rotation:165, approach:195, sideView:.78, distance:.96,
    clearance:.55, width:.32, rise:.32, depth:.32 },
  { name:'oyster', lat:26.95, lon:51.05, rotation:-40, approach:34, sideView:.64, distance:1.08,
    clearance:.51, width:.244, rise:.244, depth:.244 },
] as const

export type HiddenDiscovery = typeof hiddenDiscoveries[number]
export type Encounter = typeof landmarks[number] | typeof animals[number] | HiddenDiscovery
export const encounters = [...landmarks,...animals,...hiddenDiscoveries]
export const encounterId = (site: Encounter) => 'id' in site ? site.id : site.name
export type Tree = typeof newTrees[number]['family']
export type Mouse = 'mouse' | 'stripes'
export type Explorer = Mouse | 'digger'
export type ModelName = Tree | Encounter['name'] | Home['name'] | Explorer | 'flowers' | 'understory'

// Keep urban miniatures clear of landmarks and on the dry side of the toy coastline.
export const homes = [
  {name:'mexico',city:'Mexico City',lat:19.44,lon:-99.13,rotation:-16,scale:.28,clearance:.44},
  {name:'buenosaires',city:'Buenos Aires',lat:-34.21,lon:-59.03,rotation:23,scale:.29,clearance:.46},
  {name:'moscow',city:'Moscow',lat:55.75,lon:37.61,rotation:18,scale:.34,clearance:.46},
  {name:'tehran',city:'Tehran',lat:35.07,lon:51.62,rotation:-20,scale:.27,clearance:.49},
  {name:'lagos',city:'Lagos',lat:7.45,lon:3.39,rotation:8,scale:.31,clearance:.45},
  {name:'kinshasa',city:'Kinshasa',lat:-4.33,lon:15.51,rotation:-23,scale:.27,clearance:.47},
  {name:'dhaka',city:'Dhaka',lat:23.73,lon:90.41,rotation:11,scale:.34,clearance:.48},
  {name:'shanghai',city:'Shanghai',lat:31.12,lon:120.43,rotation:-10,scale:.28,clearance:.46},
] as const
export type Home = typeof homes[number]
export type StudySubject = Encounter | Home

function grove(family: Tree, locations: [number,number,number][]) {
  return locations.map(([lat,lon,height]) => ({ family,lat,lon,height }))
}

export const earth = {
  radius: 10,
  summit: 1,
  speed: 0.84,
  diggerHeight: .5,
  diggerMultiplier: 1.15,
  swimMultiplier: 1.3,
  // Latitude/longitude pairs spaced by surface distance, not by map projection.
  starts: [
    [66,-137], [33.24,-115.06], [64,-114.5], [54.6,-110.9], [21,-103.5],
    [31,-102.5], [47.5,-94], [35,-91.5], [65.5,-91.5], [31.5,-83],
    [-2.5,-75.5], [44.9,-72.9], [58.1,-72.3], [-42,-67], [-10.5,-66.5],
    [7.4,-65.6], [-30.1,-64.7], [51.6,-61.8], [-21.55,-59.6], [.5,-55.5],
    [-32,-54.5], [-9,-51.5], [-19,-47], [65.1,-43.6], [-10.5,-39],
    [75,-29], [16,-14.5], [9,-7], [22.5,-5.5], [-74.3,-3.1],
    [31.9,-.6], [14.5,2.5], [21.5,8.5], [.6,11.1], [30,11],
    [-18,14], [-26,17], [10.5,17], [22,18], [-11.5,19],
    [44.3,19.1], [.5,21.5], [29.5,22], [52.9,23.6], [15.5,25],
    [-31.6,26.5], [6.5,28.5], [24,29], [-1.4,29.9], [38.1,30.8],
    [-10.2,34.9], [15.9,36.1], [7.5,38.5], [46.1,40.1], [-72.6,42.6],
    [24,42.5], [16,45], [33.5,46.5], [8,47.5], [64,49],
    [20.5,53.5], [51.5,54], [29,55.5], [41,57.9], [29.5,65.5],
    [49.5,68.5], [24,73], [15.6,75.6], [65.5,77.9], [43.2,79.3],
    [33,79.5], [55,82], [-71.1,83.1], [24,83.5], [32.1,92.9],
    [61.5,93], [45.5,93.5], [20.5,95.5], [55,103.5], [27.6,107.7],
    [20.99,103.7], [67.5,109], [38.5,110.5], [25,116], [58.5,117],
    [-23.5,118], [48.5,118], [-70.5,119.5], [-30,127.5], [-19.1,127.9],
    [54,129.5], [46.4,132.9], [62.5,135], [-24.5,137.5], [-5.5,140],
    [69.5,144.5], [-29,147.5], [63.1,155.9], [-76.5,156.7], [66.4,176.5],
  ] as const,
  assets: {
    surface: 'earth.png',
    mexico:'mexico.glb', buenosaires:'buenosaires.glb', moscow:'moscow.glb', tehran:'tehran.glb',
    lagos:'lagos.glb', kinshasa:'kinshasa.glb', dhaka:'dhaka.glb', shanghai:'shanghai.glb',
    mouse: 'mouse.glb',
    stripes: 'stripes.glb',
    digger: 'digger.glb',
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
    taj:'taj.glb', liberty:'liberty.glb', fuji:'fuji.glb', colosseum:'colosseum.glb',
    bridge:'bridge.glb', sugarloaf:'sugarloaf.glb', victoria:'victoria.glb', petra:'petra.glb', uluru:'uluru.glb',
    llama:'llama.glb', bison:'bison.glb', sloth:'sloth.glb', reindeer:'reindeer.glb',
    fennec:'fennec.glb', turtle:'turtle.glb',
    bear:'bear.glb', lemur:'lemur.glb', manta:'manta.glb', whale:'whale.glb',
    fern:'fern.glb', kiwi:'kiwi.glb',
    castillo:'castillo.glb', registan:'registan.glb', borobudur:'borobudur.glb', torres:'torres.glb',
    gastown:'gastown.glb', peles:'peles.glb', santa:'santa.glb', beaver:'beaver.glb',
    fossil:'fossil.glb', oyster:'oyster.glb',
    muskox:'muskox.glb', camel:'camel.glb', giraffe:'giraffe.glb', otter:'otter.glb',
    puffin:'puffin.glb', orangutan:'orangutan.glb', capybara:'capybara.glb',
    djenne:'djenne.glb', monument:'monument.glb', angkor:'angkor.glb',
    birch:'birch.glb', acacia:'acacia.glb', baobab:'baobab.glb', eucalyptus:'eucalyptus.glb',
    cherry:'cherry.glb', understory:'understory.glb',
  },
  tower: landmarks[0],
  woods: [
    ...grove('oak', [
      [49.8,13,.45], [51,11.5,.33], [48.2,15.3,.38], [47.6,-1.8,.35],
      [45.1,.7,.43], [47.8,6.6,.27], [52.5,14,.32], [35,-85,.44], [37.7,-88,.32],
      [-36,141,.45], [-34,138.9,.31], [31,110,.39],
      [-37,-72.5,.38], [40,141,.42],
    ]),
    ...grove('conifer', [
      [55,-123,.47], [53,-119,.35], [57,-106,.41], [54,-96,.5], [52,-70,.42],
      [61,15,.41], [58,66,.46], [60.6,74,.34], [60,99,.49], [58,106,.38], [61,127,.44],
      [63,-144,.43], [61,46,.39], [47,138,.45],
    ]),
    ...grove('canopy', [
      [-2,-65,.45], [-4.5,-61.65,.50], [-9,-56,.49], [1,-59,.32], [-6,-50,.4],
      [1,18,.45], [-3,22,.49], [.5,25,.36], [16,101,.47], [.3,114,.39],
      [7,-69,.4], [-7,143,.42],
    ]),
    ...grove('palm', [
      [16,-92,.45], [-12,-42,.39], [7,7,.43], [-17,47,.46],
      [10,77,.44], [4,102,.47], [-16,144,.39],
      [4,12,.42],
    ]),
    ...newTrees,
  ],
  meadows: [
    [52.8,10.6,.10], [51.1,14,.086], [49.5,9.4,.093], [50.1,5.8,.08],
    [47.4,2,.11], [48.9,16,.09], [53.2,23,.12], [45,22,.085],
    [38,-91,.1], [35,-82,.095], [48,-112,.11], [51,-100,.08],
    [-25,-52,.09], [-29,-54,.115], [-3,34,.11], [7,38,.085],
    [29,107,.12], [33,113,.09], [42.8,129.9,.11], [-35,143,.095], [-28,149,.105],
    [39,-116.8,.10], [8,-66,.09], [-30,27,.11], [56,51,.085], [20,76,.095], [-33,116.8,.09],
  ] as const,
}
