import * as THREE from 'three';

const { sin, cos, hypot, PI } = Math;
const ramp = (a, b, v) => THREE.MathUtils.smoothstep(v, a, b);
const color = hex => new THREE.Color(hex);

function water(scene, g) {
  const deep = color(0x114f76), blue = color(0x137b9d), shoal = color(0x32b7b6);
  const foam = color(0xd7fff0), shade = color(0x0d4765);
  const geo = g.sea(({ x, z, d }) => {
    const bay = .65 + .15 * sin(x * 1.7 + z) + .12 * cos(z * 2.4 - x);
    const shadow = hypot(x - g.boat.x - .03, (z - g.boat.z - .045) * 2.05);
    return deep.clone().lerp(blue, .1 + .81 * ramp(-4.7, -.23, d))
      .lerp(shoal, .9 * ramp(-bay, 0, d))
      .lerp(foam, ramp(-.075, .005, d))
      .lerp(shade, .85 * (1 - ramp(.1, .31, shadow)));
  });
  scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true })));
}

function reliefColor(g) {
  const sun = color(0xffce65), ochre = color(0xe38a43), meadow = color(0xa9cf59);
  const moss = color(0x46a365), stone = color(0xffedc0), sand = color(0xffe8a4);
  const mauve = color(0x986b6a), indigo = color(0x485786), pine = color(0x27756b);
  return ({ x, z, h, d, green, forest }) => {
    if (d <= 0) return sand;
    // Paint broad light and shadow shapes from the terrain, not elevation bands.
    const dx = g.at(x + .095, z).h - g.at(x - .095, z).h;
    const dz = g.at(x, z + .095).h - g.at(x, z - .095).h;
    const slope = hypot(dx, dz);
    const light = (.89 * dx + .46 * dz) / (slope + 48);
    const variation = .07 * sin(5 * x + 3 * z + sin(9 * z)) + .04 * sin(11 * z - 7 * x);
    const foliage = Math.max(ramp(.1, .78, green), forest * (1 - ramp(550, 1280, h)));
    const rock = ramp(670, 1460, h + .42 * slope + 500 * variation);
    const paint = sun.clone().lerp(ochre, .12 + .77 * ramp(170, 830, h + slope))
      .lerp(meadow, ramp(.02, .83, foliage + variation))
      .lerp(moss, .82 * ramp(.16, .92, forest + variation) * (1 - rock))
      .lerp(stone, .9 * rock);
    const shade = mauve.clone().lerp(indigo, ramp(100, 750, h + slope)).lerp(pine, foliage);
    return paint.lerp(stone, .45 * ramp(.22, .82, light))
      .lerp(shade, .87 * ramp(.045, .47, -light + variation) * ramp(12, 90, slope))
      .lerp(sand, 1 - ramp(.022, .125, d));
  };
}

function paper(g) {
  const canvas = document.createElement('canvas');
  const size = 1536;
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  const grain = c.createImageData(size, size);
  const rng = g.random(47);
  for (let i = 0; i < grain.data.length; i += 4) {
    const value = 239 + 16 * rng();
    grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = value;
    grain.data[i + 3] = 255;
  }
  c.putImageData(grain, 0, 0);
  c.translate(size / 2, size / 2);
  c.scale(size / 14, size / 14);
  // Darken only the very edge of the sand, leaving the open water unmarked.
  c.lineJoin = 'round';
  c.lineWidth = .055;
  c.strokeStyle = '#345a68';
  for (const loop of g.contours(0)) {
    c.beginPath();
    for (const point of loop) c.lineTo(point.x, point.z);
    c.closePath();
    c.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// Batch the hand-coloured facets into a single print pass for all small objects.
function illustrations(scene, g) {
  const points = [], colors = [];
  const random = g.random(41);
  const ink = color(0x122f3d), bark = color(0x714124);
  function triangle(a, b, c, fill) {
    points.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(fill.r, fill.g, fill.b);
  }
  function band(lower, upper, fill) {
    for (let i = 0; i < lower.length; i++) {
      const j = (i + 1) % lower.length;
      triangle(lower[i], upper[i], lower[j], fill);
      triangle(lower[j], upper[i], upper[j], fill);
    }
  }

  const pine = [0x0e4143, 0x145c50, 0x298850, 0x77b945].map(color);
  const olive = [0x275945, 0x448546, 0x85b941, 0xcfda64].map(color);
  for (const { x, z, y, size, kind } of g.trees) {
    const fir = kind === 'fir';
    const s = size * (fir ? 1.16 : 1.32);
    const angle = random() * PI;
    const point = (u, h, v) => [x + s * u, y + s * h, z + s * v];
    const trunk = h => [point(-.046, h, -.03), point(.046, h, -.03), point(0, h, .054)];
    band(trunk(-.16), trunk(.49), bark);
    const paints = fir ? pine : olive;
    function crown(u, v, bottom, top, radius) {
      const peak = point(u - .035, top, v);
      const edge = [], shoulder = [], tones = [];
      for (let i = 0; i < 8; i++) {
        const a = i * PI / 4 + angle;
        const r = radius * (i % 2 ? .88 : 1);
        const h = bottom + (i % 2 ? .055 : 0);
        edge.push(point(u + cos(a) * r, h, v + sin(a) * r));
        const k = fir ? .67 : .94;
        shoulder.push(point(u + cos(a) * r * k, h + (top - h) * (fir ? .26 : .61), v + sin(a) * r * k));
        tones.push(Math.floor(1.93 - 1.55 * cos(a + PI / 8 - .4) + random() * .32));
      }
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8, tone = tones[i];
        const lower = paints[Math.max(0, tone - 1)];
        triangle(edge[i], shoulder[i], edge[j], lower);
        triangle(shoulder[i], shoulder[j], edge[j], lower);
        triangle(shoulder[i], peak, shoulder[j], paints[tone]);
        triangle(edge[i], edge[j], point(u, bottom + .08, v), paints[0]);
      }
    }
    if (fir) {
      crown(0, 0, .13, .84, .34);
      crown(-.015, 0, .42, 1.085, .245);
    } else {
      crown(-.12, 0, .24, 1.02, .44);
      crown(.21, .09, .26, .89, .35);
    }
  }

  // A single pictorial town symbol on the Argostoli side of the inlet.
  const plaster = color(0xfff9de), shade = color(0xe7b780), shutters = color(0x215575);
  const tile = color(0xf45831), eaves = color(0xac3627);
  function house(x, z, width, height, angle) {
    const y = g.at(x, z).y;
    const p = (u, h, v) => [x + width * (u * cos(angle) - v * sin(angle)),
      y + height * h, z + width * (u * sin(angle) + v * cos(angle))];
    function rect(a, b, c, d, paint) {
      triangle(a, b, c, paint);
      triangle(c, d, a, paint);
    }
    for (const side of [-1, 1]) {
      const u = side * .5, v = side * .4;
      rect(p(u, -.65, -.4), p(u, 1, -.4), p(u, 1, .4), p(u, -.65, .4), side > 0 ? shade : plaster);
      rect(p(-.5, -.65, v), p(-.5, 1, v), p(.5, 1, v), p(.5, -.65, v), plaster);
      rect(p(-.57, 1, v * 1.2), p(-.23, 1.48, 0), p(.23, 1.48, 0), p(.57, 1, v * 1.2), tile);
      triangle(p(u * 1.14, 1, -.48), p(u * .46, 1.48, 0), p(u * 1.14, 1, .48), side > 0 ? eaves : tile);
      rect(p(-.1, -.05, v * 1.01), p(-.1, .57, v * 1.01), p(.1, .57, v * 1.01), p(.1, -.05, v * 1.01), shutters);
      rect(p(u * 1.01, .42, -.1), p(u * 1.01, .78, -.1), p(u * 1.01, .78, .1), p(u * 1.01, .42, .1), shutters);
    }
  }
  house(-2.255, 2.69, .135, .128, -.26);
  house(-2.18, 2.856, .156, .187, -.25);
  house(-2.14, 3.095, .157, .119, .1);
  house(-2.01, 3.226, .135, .112, -.3);

  const red = color(0xf53b1c), cream = color(0xfff6cc), white = color(0xfffdf1);
  const boat = (u, h, v = 0) => [g.boat.x + u, h, g.boat.z + v];
  const hull = (h, scale) => [[-.202,-.061], [.048,-.092], [.229,0], [.048,.092], [-.202,.061]]
    .map(([u, v]) => boat(u * scale, h, v * scale));
  band(hull(.003, .78), hull(.028, .88), ink);
  band(hull(.028, .88), hull(.115, 1), red);
  const rail = hull(.115, 1);
  for (let i = 0; i < rail.length; i++) triangle(rail[i], rail[(i + 1) % rail.length], boat(0, .115), red);
  const pole = h => [boat(-.028, h, -.011), boat(-.006, h, -.011), boat(-.017, h, .011)];
  band(pole(.112), pole(.552), ink);
  for (const side of [-1, 1]) {
    const head = boat(-.017 + side * .017, side < 0 ? .509 : .427);
    const tack = boat(-.017 + side * .017, .166);
    const clew = boat(side * .213, .155);
    const belly = boat(side * .095, .24, .06);
    triangle(head, tack, belly, white);
    triangle(head, belly, clew, cream);
    triangle(tack, clew, belly, color(0xe1dcc2));
  }
  triangle(boat(-.018, .558), boat(-.018, .492), boat(-.151, .545), red);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const objects = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide, vertexColors: true
  }));
  objects.castShadow = true;
  scene.add(objects);
}

export default function build(scene, g) {
  scene.background = color(0x114f76);
  const light = new THREE.DirectionalLight(0xfff3dd, 1.55);
  light.position.set(-7, 8, -3);
  light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: .5, far: 24 });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.bias = -.0005;
  light.shadow.radius = 2;
  scene.add(light, new THREE.HemisphereLight(0xf4fbff, 0xffe0b8, 2.17));
  water(scene, g);
  const land = new THREE.Mesh(g.land({ color: reliefColor(g) }), new THREE.MeshLambertMaterial({
    vertexColors: true, map: paper(g)
  }));
  land.receiveShadow = true;
  scene.add(land);
  illustrations(scene, g);
}
