import * as THREE from 'three';

// [contour, top of card, ink]. Offshore contours measure distance, not depth.
const sheets = [
  [ -.91, -.139, 0x198ed4],
  [ -.62, -.102, 0x20acdf],
  [ -.34, -.065, 0x39c8e0],
  [ -.16, -.029, 0x70e0df],
  [ -.06,     0, 0xb3f2e3],
  [    0,  .045, 0xffe6aa],
  [ .045,  .105, 0x82d76f],
  [  .17,  .245, 0x65c675],
  [  .32,  .400, 0x8bca58],
  [  .49,  .570, 0xb6ce55],
  [  .67,  .750, 0xe0cc54],
  [  .85,  .935, 0xf4bd57],
  [ 1.03, 1.115, 0xefa05a],
  [ 1.21, 1.295, 0xe58661],
  [ 1.39, 1.475, 0xd9705f],
  [ 1.57, 1.655, 0xe79679],
  [ 1.75, 1.835, 0xf4b891],
  [ 1.93, 2.005, 0xffd6a9],
  [ 2.01, 2.105, 0xffedcc],
];
const seaFloor = -.18;
const deepBlue = 0x1571be;

function surface(point) {
  let y = seaFloor;
  for (const [level, top] of sheets) {
    if ((level <= 0 ? point.d : point.y) < level) break;
    y = top;
  }
  return y;
}

function grain(random) {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) {
    const value = 228 + 27 * random();
    data[i] = data[i + 1] = data[i + 2] = value;
    data[i + 3] = 255;
  }
  const map = new THREE.DataTexture(data, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function relief(scene, g) {
  const map = grain(g.random(237));
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshLambertMaterial({ color: deepBlue, map }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = seaFloor;
  const uv = sea.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 98, uv.getY(i) * 98);
  sea.receiveShadow = true;
  scene.add(sea);

  const material = new THREE.MeshLambertMaterial({ vertexColors: true, map });
  let base = seaFloor;
  for (const [level, top, ink] of sheets) {
    // Tuck each underside into the preceding sheet rather than coplanar with it.
    const geometry = g.layer(base - .003, top, level);
    const { position } = geometry.attributes;
    const colors = new Float32Array(position.count * 3);
    const coords = new Float32Array(position.count * 2);
    const face = new THREE.Color(ink);
    const rim = face.clone().lerp(new THREE.Color(level < 0 ? 0xcbffff : 0xffefcc), .45);
    const seam = face.clone().multiplyScalar(.47);
    const wallStart = geometry.groups[1].start;
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      const tint = i < wallStart ? face : y > base ? rim : seam;
      tint.toArray(colors, i * 3);
      coords[i * 2] = position.getX(i) * .7;
      coords[i * 2 + 1] = (position.getZ(i) + y) * .7;
    }
    geometry.clearGroups();
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(coords, 2));
    const card = new THREE.Mesh(geometry, material);
    card.castShadow = card.receiveShadow = true;
    scene.add(card);
    base = top;
  }
}

const fir = [[0, 1], [.21, .55], [.12, .60], [.32, .17], [0, .25]];
const olive = [[0, 1], [.27, .93], [.46, .71], [.42, .44], [.23, .28], [0, .27]];

function folds(scene, g) {
  const vertices = [];
  const colors = [];
  const random = g.random(511);
  const ink = new THREE.Color();
  function triangle(color, a, b, c) {
    vertices.push(...a, ...b, ...c);
    ink.set(color);
    for (let i = 0; i < 3; i++) colors.push(ink.r, ink.g, ink.b);
  }

  for (const tree of g.trees) {
    const { x, z, size } = tree;
    const y = surface(tree) - .016;
    const pine = tree.kind === 'fir';
    const outline = pine ? fir : olive;
    const leaf = pine ? [0x18785e, 0x49ad70] : [0x479853, 0x99c961];
    const spin = random() * Math.PI;
    // Four wings share a spine. Alternating valley and mountain folds keep
    // a readable silhouette as the islands turn.
    for (let i = 0; i < 4; i++) {
      const angle = spin + i * Math.PI / 2 + (i % 2 ? .20 : -.20);
      const dx = size * Math.cos(angle);
      const dz = size * Math.sin(angle);
      const point = (r, h) => [x + dx * r, y + size * h, z + dz * r];
      triangle(0x975a36, point(0, 0), point(.082, 0), point(...outline[outline.length - 1]));
      const spine = point(0, .70);
      for (let j = 1; j < outline.length; j++) {
        triangle(leaf[i % 2], spine, point(...outline[j - 1]), point(...outline[j]));
      }
    }
  }

  const { x, z } = g.boat;
  const y = surface(g.at(x, z));
  const boat = (u, h, v) => [x + u * 1.1 + v * .36, y + h * 1.22, z - u * .36 + v * 1.1];
  const stern = boat(-.19, .086, 0);
  const bow = boat(.19, .105, 0);
  const keel = boat(0, -.012, 0);
  for (const side of [-1, 1]) {
    const lip = boat(0, .055, side * .076);
    triangle(0xe43426, stern, keel, lip);
    triangle(0xff5b32, lip, keel, bow);
    triangle(0xac2c29, stern, lip, bow);
  }
  const peak = boat(.016, .329, -.036);
  const foot = boat(.016, .074, 0);
  const crease = boat(-.055, .098, .042);
  triangle(0xffffef, peak, boat(-.156, .112, 0), crease);
  triangle(0xffe3ac, peak, crease, foot);
  triangle(0xfff8e5, boat(.035, .26, -.02), boat(.035, .093, 0), boat(.157, .116, 0));

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const props = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({
    vertexColors: true, side: THREE.DoubleSide,
  }));
  props.castShadow = props.receiveShadow = true;
  scene.add(props);
}

export default function build(scene, g) {
  scene.background = new THREE.Color(deepBlue);
  const sky = new THREE.HemisphereLight(0xf3faff, 0xffdfbc, 1.85);
  const sun = new THREE.DirectionalLight(0xfff6e7, 2.05);
  sun.position.set(-7, 10, -4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, bottom: -9, top: 9, near: 1, far: 26 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -.00015;
  sun.shadow.normalBias = .008;
  scene.add(sky, sun);
  relief(scene, g);
  folds(scene, g);
}
