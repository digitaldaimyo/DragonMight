// Terrain, sky, settlements. Everything is generated from the site list in data.js.
const T3 = THREE, V3 = T3.Vector3, C3 = T3.Color;
const HALF = 1400, CELLS = 184, CS = HALF * 2 / CELLS;
let scene, camera, renderer, sun, hemi, sky, sea, clouds;
const HG = new Float32Array((CELLS + 1) * (CELLS + 1));
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), u = x - xi, v = z - zi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(xi, zi) * (1 - a) + hash(xi + 1, zi) * a) * (1 - b) + (hash(xi, zi + 1) * (1 - a) + hash(xi + 1, zi + 1) * a) * b; }
const fbm = (x, z) => noise(x, z) * .55 + noise(x * 2.1 + 7, z * 2.1 + 3) * .28 + noise(x * 4.3 + 1, z * 4.3 + 9) * .17;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const bump = (x, z, cx, cz, r) => { const d = Math.hypot(x - cx, z - cz) / r; return d > 1 ? 0 : (1 - d * d) * (1 - d * d); };
const RIVER = [[-30, -700], [-70, -460], [-150, -250], [-120, -60], [-140, 160], [-70, 380], [70, 620], [90, 900], [60, 1420]];
function segDist(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); }
function riverDist(x, z) { let d = 1e9; x += Math.sin(z * .02) * 18; for (let i = 0; i < RIVER.length - 1; i++) d = Math.min(d, segDist(x, z, RIVER[i], RIVER[i + 1])); return d; }
// how strongly each country's landscape applies here
function biome(x, z) {
  const w = (fbm(x * .004, z * .004) - .5) * 260; x += w; z -= w;
  return { dwf: smooth(-330, -560, z) * smooth(480, 300, x), elf: smooth(-420, -600, x) * smooth(-520, -330, z), gob: smooth(470, 640, z) * smooth(-420, -230, x) * smooth(860, 720, x), kob: smooth(520, 680, x) * smooth(-330, -220, z), ash: smooth(420, 260, Math.hypot(x - LAIR.x - 50, z - LAIR.z + 60)) };
}
function rawH(x, z) {
  const b = biome(x, z); let h = 13 + fbm(x * .006, z * .006) * 26;
  const ridge = 1 - Math.abs(noise(x * .0085 + 5, z * .0085) * 2 - 1), r2 = 1 - Math.abs(noise(x * .021, z * .021 + 9) * 2 - 1);
  h += b.dwf * (ridge * ridge * 175 + r2 * 40 - 10); h += b.elf * (fbm(x * .009, z * .009) * 40 - 8);
  h = lerp(h, 1.5 + fbm(x * .018, z * .018) * 9 - 3.2, b.gob * .95);
  if (b.kob > 0) { const m = fbm(x * .008 + 20, z * .008) * 90, s = 15; const t = Math.floor(m / s) * s + smooth(.7, 1, (m % s) / s) * s; h = lerp(h, 6 + t * .9, b.kob); }
  const vd = Math.hypot(x - LAIR.x - 110, z - LAIR.z + 90); if (vd < 360) h = Math.max(h, 0) + Math.pow(1 - vd / 360, 1.7) * 300 - (vd < 46 ? (46 - vd) * 2.6 : 0) + r2 * 16 * b.ash;
  const edge = Math.max(Math.abs(x), Math.abs(z)) * .55 + Math.hypot(x, z) * .5 + (fbm(x * .005 + 40, z * .005) - .5) * 260; h = lerp(h, -26, smooth(1130, 1330, edge));
  const rd = riverDist(x, z); h = lerp(Math.min(h, -3.5), h, smooth(9, 62, rd));
  return h;
}
const flats = [];
function terrainH(x, z) { let h = rawH(x, z); for (const f of flats) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.r * 1.8) h = lerp(f.h, h, smooth(f.r, f.r * 1.8, d)); } return h; }
function groundAt(x, z) {
  const fx = (x + HALF) / CS, fz = (z + HALF) / CS, i = Math.floor(fx), j = Math.floor(fz); if (i < 0 || j < 0 || i >= CELLS || j >= CELLS) return -26;
  const u = fx - i, v = fz - j, W = CELLS + 1, a = HG[j * W + i], b = HG[j * W + i + 1], c = HG[(j + 1) * W + i], d = HG[(j + 1) * W + i + 1];
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
const floorAt = (x, z) => Math.max(groundAt(x, z), 0);

// ---- small model kit: merge coloured primitives into one geometry ----
const _c = new C3();
function kit(parts) {
  const P = [], N3 = [], C = [];
  for (const [g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1] of parts) {
    const q = g.index ? g.toNonIndexed() : g.clone(); if (Array.isArray(s)) q.scale(...s); else if (s !== 1) q.scale(s, s, s);
    q.applyMatrix4(new T3.Matrix4().makeRotationFromEuler(new T3.Euler(rx, ry, rz))); q.translate(x, y, z); q.computeVertexNormals();
    P.push(...q.attributes.position.array); N3.push(...q.attributes.normal.array); _c.set(col); for (let i = 0; i < q.attributes.position.count; i++) C.push(_c.r, _c.g, _c.b);
  }
  const G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T3.Float32BufferAttribute(N3, 3)); G.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); return G;
}
const box = (w, h, d) => new T3.BoxGeometry(w, h, d).translate(0, h / 2, 0), cyl = (a, b, h, n = 7) => new T3.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0), cone = (r, h, n = 7) => new T3.ConeGeometry(r, h, n).translate(0, h / 2, 0), ico = (r, d = 0) => new T3.IcosahedronGeometry(r, d);
function gable(w, h, d) { const s = new T3.Shape([new T3.Vector2(-w / 2, 0), new T3.Vector2(w / 2, 0), new T3.Vector2(0, h)]); return new T3.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); }
const MODELS = {
  hum: { house: () => kit([[box(7, 5, 9), '#efe2c8'], [box(7.3, .6, 9.3), '#7a5638', 0, 2.6], [gable(9, 5, 10.5), '#b5533c', 0, 5], [box(1.4, 4, 1.4), '#8f8a80', 2, 6, 2], [box(1.6, 2.6, .3), '#5a3c28', 0, 0, 4.5], [box(1.1, 1.2, .2), '#ffd98a', -2.2, 3.1, 4.5], [box(1.1, 1.2, .2), '#ffd98a', 2.2, 3.1, 4.5], [box(.2, 1.2, 1.2), '#ffd98a', 3.5, 1.2, 2], [box(.2, 1.2, 1.2), '#ffd98a', -3.5, 1.2, -2]]),
    tower: () => kit([[cyl(3.4, 4, 17, 8), '#b9b4a8'], [cyl(4.6, 3.6, 2.4, 8), '#a39d90', 0, 17], [cone(4.7, 8, 8), '#3f66a8', 0, 19.4], [box(.3, 5, .3), '#6b5138', 0, 27], [box(3, 1.8, .2), '#4a7fd0', 1.6, 29.6]]),
    hall: () => kit([[box(30, 16, 24), '#c4bdae'], [box(32, 2, 26), '#a8a193', 0, 16], [box(15, 14, 15), '#cfc8b8', 0, 16], [gable(18, 11, 17), '#3f66a8', 0, 30], ...[[-15, -12], [15, -12], [-15, 12], [15, 12]].flatMap(([x, z]) => [[cyl(4, 4.6, 26, 8), '#b9b4a8', x, 0, z], [cone(5.4, 11, 8), '#35569a', x, 26, z]]), [box(6, 9, 1), '#5a3c28', 0, 0, 12.2], [box(.4, 10, .4), '#6b5138', 0, 40], [box(6, 3.4, .3), '#e8c65a', 3, 46]]) },
  dwf: { house: () => kit([[cyl(5, 6.6, 6, 6), '#8e8a88'], [cyl(3.2, 6, 3.4, 6), '#a65e34', 0, 6], [box(2.6, 3.6, 1), '#ffb04a', 0, 0, 5.4], [box(1.6, 5, 1.6), '#6f6b6a', 2.4, 6, -2]]),
    tower: () => kit([[box(8, 18, 8), '#7f7b7a'], [box(10, 3, 10), '#96908c', 0, 18], [cyl(1.5, 5.6, 4, 4), '#c2683a', 0, 21, 0, 0, Math.PI / 4], [box(2, 3, .4), '#ffb04a', 0, 11, 4.1]]),
    hall: () => kit([[box(44, 12, 30), '#77736f'], [box(34, 12, 24), '#87827d', 0, 12, -2], [box(23, 12, 18), '#97918b', 0, 24, -4], [cyl(3, 13, 9, 4), '#c2683a', 0, 36, -4, 0, Math.PI / 4], [box(12, 17, 2), '#c2683a', 0, 0, 15], [box(8, 13, 1), '#ffb04a', 0, 0, 16], [box(5, 26, 5), '#8d8883', -16, 0, 16], [box(5, 26, 5), '#8d8883', 16, 0, 16], [ico(3.4), '#ffb04a', -16, 28, 16], [ico(3.4), '#ffb04a', 16, 28, 16]]) },
  elf: { house: () => kit([[cyl(1.3, 2, 9, 6), '#8a745a'], [cyl(4.6, 3, 4.4, 7), '#e7e0c4', 0, 7], [cone(6.8, 6.5, 7), '#3f8f72', 0, 11], [box(1.8, 2.6, .5), '#ffe9a0', 0, 7.6, 4]]),
    tower: () => kit([[cyl(1.5, 3.2, 22, 6), '#ded8c0'], [cyl(4.4, 1.6, 3, 6), '#cbc4a6', 0, 20], [cone(3.6, 13, 6), '#4aa386', 0, 23]]),
    hall: () => kit([[cyl(6, 11, 42, 8), '#86705a'], [cyl(2, 4, 24, 5), '#7a654f', 6, 22, 0, 0, 0, -.8], [cyl(2, 4, 24, 5), '#7a654f', -6, 24, 2, 0, 0, .8], [ico(20, 1), '#3f8f72', 0, 54], [ico(14, 1), '#58ab88', 20, 44, 4], [ico(14, 1), '#2f7a62', -20, 46, 2], [ico(12, 1), '#6cc09a', 2, 68, -4], [cyl(15, 13, 2, 9), '#e7e0c4', 0, 16], [cyl(12, 10, 2, 9), '#e7e0c4', 0, 28], [box(5, 8, 1), '#ffe9a0', 0, 0, 10]]) },
  gob: { house: () => kit([[box(.7, 6, .7), '#5a4632', -2.6, -2, -2.6], [box(.7, 6, .7), '#5a4632', 2.6, -2, 2.6], [box(.7, 6, .7), '#5a4632', -2.6, -2, 2.6], [box(.7, 6, .7), '#5a4632', 2.6, -2, -2.6], [box(7, 4.4, 7), '#8f7748', 0, 3.6, 0, .05, .1, .08], [cone(6.4, 5.4, 5), '#73803a', .3, 7.8, 0, .12, 0, -.1], [box(1.6, 2.4, .3), '#e8c04a', 0, 4, 3.6]]),
    tower: () => kit([[box(1, 17, 1), '#5a4632', -3, 0, -3, .05, 0, -.08], [box(1, 17, 1), '#5a4632', 3, 0, 3, -.05, 0, .08], [box(1, 17, 1), '#5a4632', 3, 0, -3], [box(1, 17, 1), '#5a4632', -3, 0, 3], [box(8.6, 1, 8.6), '#8f7748', 0, 16, 0, 0, .2], [cone(5.6, 6, 4), '#a3a03a', 0, 20, 0, .1], [box(3, 3, .3), '#c9402c', 3, 22]]),
    hall: () => kit([[cyl(13, 18, 10, 7), '#7d6a42'], [box(20, 9, 17), '#917a4b', 1, 9, 0, .03, .2, .06], [box(13, 9, 12), '#836d42', -2, 17, 0, -.05, -.2, -.07], [cone(9.5, 11, 5), '#73803a', -1, 25, 0, .08, 0, .1], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [cone(1.2, 13, 4), '#cfc7a8', Math.cos(i * .7) * 13, 9, Math.sin(i * .7) * 13, Math.sin(i * .7) * .4, 0, -Math.cos(i * .7) * .4]), [box(6, 7, 1), '#e8c04a', 0, 0, 17]]) },
  kob: { house: () => kit([[new T3.SphereGeometry(5.6, 7, 4, 0, 7, 0, 1.57), '#b86a4c'], [cyl(1.6, 2.2, 2.6, 6), '#8d4a3c', 0, 4.4], [box(2.6, 3, 1.4), '#3a1a22', 0, 0, 4.8]]),
    tower: () => kit([[cyl(1.8, 3.8, 18, 4), '#9a5248'], [ico(2.6), '#ff9a3c', 0, 20.4], [box(9, 2, 9), '#7f4340']]),
    hall: () => kit([[box(40, 8, 40), '#a65c48'], [box(30, 8, 30), '#b86a4c', 0, 8], [box(20, 8, 20), '#c97a54', 0, 16], [box(11, 8, 11), '#d98c5c', 0, 24], [cyl(2, 3.4, 12, 6), '#5a2347', 0, 32], [cone(9, 10, 3), '#5a2347', 6, 37, 0, 0, 0, 1.2, [1, 1, .2]], [cone(9, 10, 3), '#5a2347', -6, 37, 0, 0, 0, -1.2, [1, 1, .2]], [ico(3), '#ff9a3c', 0, 46, 1], [box(7, 26, 3), '#7f4340', 0, 0, 19, -.62]]) },
};
const buildings = [], bySite = {}, instanced = {};
const HP = { house: 26, tower: 50, hall: 330 };
let buildMat;
function plan() { // choose where every building stands
  for (const k in SITES) {
    const s = SITES[k], P = k => flats.push({ x: s.x, z: s.z, r: s.cap ? 118 : 84, h: Math.max(3.2, Math.min(s.n === 'dwf' ? 74 : 60, rawH(s.x, s.z))) }); P(); bySite[k] = [];
    const seed = hash(s.x, s.z) * 9, n = s.cap ? 26 : 12, tw = s.cap ? 6 : 3, L = [];
    if (s.cap) L.push(['hall', 0, 0, 0]);
    for (let i = 0; i < n; i++) { const a = i * 2.399 + seed, r = (s.cap ? 36 : 14) + Math.sqrt(i / n) * (s.cap ? 56 : 46); L.push(['house', Math.cos(a) * r, Math.sin(a) * r, a + hash(i, seed) * 2]); }
    for (let i = 0; i < tw; i++) { const a = i / tw * 6.283 + seed, r = s.cap ? 106 : 70; L.push(['tower', Math.cos(a) * r, Math.sin(a) * r, a]); }
    L.forEach(([kind, dx, dz, ry], i) => { if (kind === 'house' && dz > 0 && Math.abs(dx) < 15 && s.cap) dx += dx < 0 ? -15 : 15;
      bySite[k].push({ site: k, i, kind, n: s.n, x: s.x + dx, z: s.z + dz, ry, s: kind === 'hall' ? 1 : .9 + hash(i, seed) * .35, hp: HP[kind], max: HP[kind], dead: 0, burn: 0, h: kind === 'hall' ? 40 : kind === 'tower' ? 22 : 9, r: kind === 'hall' ? 19 : 5 }); });
    buildings.push(...bySite[k]);
  }
  for (const k in POI) if (k !== 'church') { const p = POI[k]; flats.push({ x: p.x, z: p.z, r: 32, h: Math.max(4, rawH(p.x, p.z)) }); }
  flats.push({ x: FIELD.x, z: FIELD.z, r: 95, h: Math.max(16, rawH(FIELD.x, FIELD.z)) }, { x: LAIR.x, z: LAIR.z, r: 40, h: Math.max(60, rawH(LAIR.x, LAIR.z)) }, { x: MOOT.x, z: MOOT.z, r: 45, h: Math.max(14, rawH(MOOT.x, MOOT.z)) });
  for (const k in SPECIAL) { const q = SPECIAL[k], s = SITES[q.site]; flats.push({ x: s.x + q.dx, z: s.z + q.dz, r: 14, h: flats[Object.keys(SITES).indexOf(q.site)].h }); }
}
const _m = new T3.Matrix4(), _q = new T3.Quaternion(), _p = new V3(), _s = new V3(), _e = new T3.Euler();
function setInst(b) { const d = b.dead; _e.set(d ? .06 : 0, b.ry, d ? .09 : 0); _s.set(b.s, b.s * (d ? .26 : 1), b.s); _m.compose(_p.set(b.x, b.y, b.z), _q.setFromEuler(_e), _s); b.im.setMatrixAt(b.idx, _m); b.im.instanceMatrix.needsUpdate = true; tint(b); }
function tint(b) { const c = b.dead ? .16 : .35 + .65 * Math.max(0, b.hp / b.max); b.im.setColorAt(b.idx, _c.setRGB(c, c * .96, c * .94)); b.im.instanceColor.needsUpdate = true; }

const COL = { grass: ['#8fae4a', '#a3b956', '#7d9f48'], elf: ['#4f8f5c', '#5f9d62', '#3f7f58'], gob: ['#7f8a45', '#6f7a3f', '#8d8a4c'], kob: ['#c0714a', '#cf8456', '#a95d45'], ash: ['#574a52', '#4a3e48', '#6a5558'], rock: ['#8b8590', '#9a939a', '#7a7482'], snow: ['#f3f1f4', '#e4e6ef', '#ffffff'], sand: ['#e2cd94', '#d8c088', '#ead7a4'], bed: ['#5f8a86', '#547c7c', '#6b9490'] };
for (const k in COL) COL[k] = COL[k].map(c => new C3(c));
function faceColor(x, y, z, ny, out) {
  const b = biome(x, z), j = Math.floor(hash(x * .37, z * .73) * 3), wheat = noise(x * .02, z * .02) > .66 && b.dwf + b.elf + b.gob + b.kob + b.ash < .2;
  out.copy(COL.grass[j]); if (wheat) out.set(j ? '#d9b64e' : '#cda944');
  out.lerp(COL.elf[j], b.elf).lerp(COL.gob[j], b.gob).lerp(COL.kob[j], b.kob).lerp(COL.rock[j], b.dwf * smooth(26, 60, y)).lerp(COL.ash[j], b.ash);
  if (ny < .78) out.lerp(b.kob > .5 ? COL.kob[2] : b.ash > .4 ? COL.ash[1] : COL.rock[j], smooth(.8, .6, ny) * .85);
  if (b.dwf > .3) out.lerp(COL.snow[j], smooth(92, 128, y + j * 6) * smooth(.45, .7, ny));
  if (y < 2.6) out.lerp(COL.sand[j], smooth(2.8, 1.2, y) * (1 - b.gob * .7)); if (y < -1) out.lerp(COL.bed[j], smooth(-1, -8, y));
  const l = .94 + hash(z, x) * .12; out.multiplyScalar(l);
}
const mapColors = new Uint8Array(CELLS * CELLS * 3);
function buildTerrain() {
  const W = CELLS + 1; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) HG[j * W + i] = terrainH(i * CS - HALF, j * CS - HALF);
  const mat = new T3.MeshLambertMaterial({ vertexColors: true }), ch = 8, n = CELLS / ch, a = new V3(), b = new V3(), c = new V3(), ab = new V3(), ac = new V3(), nn = new V3(), col = new C3();
  for (let cj = 0; cj < ch; cj++) for (let ci = 0; ci < ch; ci++) {
    const P = new Float32Array(n * n * 18), Nn = new Int8Array(n * n * 24), Co = new Uint8Array(n * n * 24); let o = 0, vi = 0;
    const tri = (A, B, C) => { ab.subVectors(B, A); ac.subVectors(C, A); nn.crossVectors(ab, ac).normalize(); const x = (A.x + B.x + C.x) / 3, y = (A.y + B.y + C.y) / 3, z = (A.z + B.z + C.z) / 3; faceColor(x, y, z, nn.y, col);
      for (const v of [A, B, C]) { P[o++] = v.x; P[o++] = v.y; P[o++] = v.z; Nn[vi * 4] = nn.x * 127; Nn[vi * 4 + 1] = nn.y * 127; Nn[vi * 4 + 2] = nn.z * 127; Co[vi * 4] = Math.min(255, col.r * 255); Co[vi * 4 + 1] = Math.min(255, col.g * 255); Co[vi * 4 + 2] = Math.min(255, col.b * 255); Co[vi * 4 + 3] = 255; vi++; } };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const gi = ci * n + i, gj = cj * n + j, x = gi * CS - HALF, z = gj * CS - HALF, h = (p, q) => HG[(gj + q) * W + gi + p];
      a.set(x, h(0, 0), z); b.set(x, h(0, 1), z + CS); c.set(x + CS, h(1, 0), z); tri(a, b, c); const k = (gj * CELLS + gi) * 3, m = h(0, 0) < 0 ? new C3('#4f93a8').lerp(new C3('#3c7a96'), smooth(-3, -20, h(0, 0))) : col; const g = m.clone().convertLinearToSRGB(); mapColors[k] = g.r * 255; mapColors[k + 1] = g.g * 255; mapColors[k + 2] = g.b * 255;
      a.set(x + CS, h(1, 1), z + CS); b.set(x + CS, h(1, 0), z); c.set(x, h(0, 1), z + CS); tri(a, b, c); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', new T3.BufferAttribute(Nn, 4, true)); g.setAttribute('color', new T3.BufferAttribute(Co, 4, true));
    const m = new T3.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
  }
}
const roadLines = []; // sampled centre lines, for couriers
function planRoads() { for (const [a, b] of ROADS) { const p = placeOf(a), q = placeOf(b), L = Math.hypot(q.x - p.x, q.z - p.z), n = Math.ceil(L / 7), nx = -(q.z - p.z) / L, nz = (q.x - p.x) / L, line = [];
    for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI) * (Math.sin(t * 9 + p.x) * 22 + Math.sin(t * 4 + q.z) * 26); line.push([lerp(p.x, q.x, t) + nx * w, lerp(p.z, q.z, t) + nz * w]); } roadLines.push({ a, b, line }); } }
function buildRoads() {
  const P = [], C = [], c1 = new C3('#d8bd8a'), c2 = new C3('#c9ab78');
  for (const { line } of roadLines) for (let i = 0; i < line.length - 1; i++) { const [x, z] = line[i], [u, v] = line[i + 1], l = Math.hypot(u - x, v - z), ox = -(v - z) / l * 3, oz = (u - x) / l * 3, y = (X, Z) => Math.max(groundAt(X, Z), 1.4) + .55, c = i % 3 ? c1 : c2;
      const A = [x + ox, y(x + ox, z + oz), z + oz], B = [x - ox, y(x - ox, z - oz), z - oz], D = [u + ox, y(u + ox, v + oz), v + oz], E = [u - ox, y(u - ox, v - oz), v - oz]; for (const k of [A, D, B, B, D, E]) { P.push(...k); C.push(c.r, c.g, c.b); } }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const m = new T3.Mesh(g, new T3.MeshLambertMaterial({ vertexColors: true, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; scene.add(m);
}
function pathPoints(sites) { const out = []; for (let i = 0; i < sites.length - 1; i++) { const r = roadLines.find(r => (r.a === sites[i] && r.b === sites[i + 1]) || (r.b === sites[i] && r.a === sites[i + 1])), l = r.a === sites[i] ? r.line : r.line.slice().reverse(); out.push(...(i ? l.slice(1) : l)); } return out; }
function buildSettlements() {
  const mat = buildMat = glowWindows(new T3.MeshLambertMaterial({ vertexColors: true })), group = {}; for (const b of buildings) (group[b.n + b.kind] ??= []).push(b);
  for (const k in group) { const L = group[k], im = new T3.InstancedMesh(MODELS[L[0].n][L[0].kind](), mat, L.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); L.forEach((b, i) => { b.im = im; b.idx = i; b.y = floorAt(b.x, b.z) - .3; setInst(b); }); }
}
function buildTrees() {
  const kinds = { pine: kit([[cyl(.6, .9, 3, 5), '#6e4a34'], [cone(4.4, 8, 6), '#3f6f4d', 0, 2.4], [cone(3.3, 7, 6), '#4c7f56', 0, 6.4], [cone(2, 5, 6), '#5b9163', 0, 10.6]]), oak: kit([[cyl(.8, 1.2, 5, 5), '#6e4a34'], [ico(4.6), '#7ba03f', 0, 8], [ico(3.2), '#93b34c', 2.6, 9.6, 1]]), elder: kit([[cyl(1.6, 3.2, 20, 6), '#7d6650'], [ico(10, 1), '#3f8f62', 0, 26], [ico(7, 1), '#55a673', 6, 22, 3], [ico(7, 1), '#2f7a56', -6, 21, -2]]), dead: kit([[cyl(.4, 1, 9, 5), '#5b5140'], [cyl(.2, .4, 5, 4), '#5b5140', 0, 5, 0, .2, 0, -.9], [cyl(.2, .4, 4, 4), '#5b5140', 0, 6.5, 0, -.3, 0, .9], [ico(2.2), '#8a9a48', 3.4, 8]]), rock: kit([[ico(3), '#9b7468', 0, 1, 0, .4, 0, .2, [1, 1.5, 1]], [ico(1.8), '#8b655c', 3, .5, 1]]) };
  const spots = { pine: [], oak: [], elder: [], dead: [], rock: [] }; let i = 0;
  const near = (x, z) => Object.values(POI).some(p => Math.hypot(p.x - x, p.z - z) < 50) || flats.some(f => Math.hypot(x - f.x, z - f.z) < f.r * 1.12) || roadLines.some(r => r.line.some((p, i) => i % 2 === 0 && Math.abs(p[0] - x) < 13 && Math.abs(p[1] - z) < 13));
  while (i++ < 15000) { const x = (hash(i, 1) - .5) * HALF * 1.9, z = (hash(i, 2) - .5) * HALF * 1.9, y = groundAt(x, z); if (y < 2 && !(y > -1.2)) continue; const b = biome(x, z), clump = noise(x * .012, z * .012), r = hash(i, 3); let k = null;
    if (b.ash > .3) k = r < .05 ? 'rock' : null; else if (b.kob > .5) k = r < .09 ? 'rock' : null; else if (b.gob > .5) k = r < .26 ? 'dead' : null; else if (b.elf > .4) k = r < .1 ? 'elder' : r < .42 ? 'oak' : r < .55 ? 'pine' : null; else if (b.dwf > .3) k = y < 88 && clump > .4 && r < .5 ? 'pine' : null; else k = clump > .6 && r < .5 ? 'oak' : r < .03 ? 'oak' : null;
    if (!k || (y < 2 && k !== 'dead') || near(x, z)) continue; if (k !== 'rock') treeDots.push([x, z, k]); spots[k].push([x, y, z, .7 + hash(i, 4) * .7, hash(i, 5) * 6]); }
  const mat = new T3.MeshLambertMaterial({ vertexColors: true });
  for (const k in kinds) { const L = spots[k], im = new T3.InstancedMesh(kinds[k], mat, L.length); L.forEach(([x, y, z, s, r], i) => { _m.compose(_p.set(x, y - .4, z), _q.setFromEuler(_e.set(0, r, 0)), _s.set(s, s, s)); im.setMatrixAt(i, _m); im.setColorAt(i, _c.setHSL(0, 0, .82 + hash(i, 6) * .18)); }); im.castShadow = k !== 'rock'; im.frustumCulled = false; scene.add(im); }
}
let lairGold, lairFire;
function buildLandmarks() {
  const mat = new T3.MeshLambertMaterial({ vertexColors: true }), add = (g, x, z, y = floorAt(x, z)) => { const m = new T3.Mesh(g, mat); m.position.set(x, y - .3, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const st = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; st.push([box(5, 15 + hash(i, 2) * 6, 3), '#a39d98', Math.cos(a) * 24, 0, Math.sin(a) * 24, hash(i, 1) * .14 - .07, -a + 1.57]); if (i % 3 === 0) st.push([box(14, 3, 3.6), '#b3ada6', Math.cos(a + .35) * 23, 15, Math.sin(a + .35) * 23, 0, -a - .35 + 1.57]); }
  IDS.forEach((n, i) => { const a = i / 5 * 6.283 + .3; st.push([cyl(.4, .4, 12, 5), '#6b5138', Math.cos(a) * 13, 0, Math.sin(a) * 13], [box(4, 5, .3), N[n].color, Math.cos(a) * 13 + 2, 6.6, Math.sin(a) * 13]); }); st.push([cyl(6, 7, 2.4, 9), '#8f8984']); add(kit(st), MOOT.x, MOOT.z);
  // lair: a broken ring of basalt with a mound of gold
  const L = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 5 + 3.4; L.push([cyl(1.5, 5, 20 + hash(i, 7) * 22, 5), i % 2 ? '#4a3e48' : '#5b4c55', Math.cos(a) * 42, -4, Math.sin(a) * 42, Math.sin(a) * -.25, 0, Math.cos(a) * .25]); } L.push([cone(7, 24, 5), '#e9dfcb', -30, 0, 22, .5, 0, .7], [cone(5, 17, 5), '#dfd3bc', 30, 0, 22, .5, 0, -.7]); add(kit(L), LAIR.x, LAIR.z);
  lairGold = add(kit([[ico(9, 1), '#f0bc3f', 0, 0, 0, 0, 0, 0, [1.6, .5, 1.2]], [ico(5, 1), '#ffd968', 8, 0, 5, 0, 0, 0, [1.4, .5, 1]], [ico(4, 1), '#e0a530', -9, 0, 4, 0, 0, 0, [1.4, .6, 1]], ...[0, 1, 2, 3, 4].map(i => [box(2.4, 1.8, 1.6), '#8a4a2a', Math.cos(i * 1.3) * 12, 0, Math.sin(i * 1.3) * 9, 0, i]), [cyl(.8, .4, 2, 6), '#ffe9a0', 3, 5, 2, .6]]), LAIR.x - 8, LAIR.z - 14);
  // landing circles at each settlement and the banners
  const ring = new T3.RingGeometry(8, 9.6, 20).rotateX(-Math.PI / 2); for (const k in SITES) { const p = landing(k), m = new T3.Mesh(ring, new T3.MeshBasicMaterial({ color: '#fff3cf', transparent: true, opacity: .75, depthWrite: false })); m.position.set(p.x, floorAt(p.x, p.z) + .7, p.z); m.renderOrder = 2; scene.add(m);
    const bn = new T3.Group(), pole = add(kit([[cyl(.35, .35, 15, 5), '#6b5138'], [box(5.4, 7.5, .35), N[SITES[k].n].color, 2.9, 7], [box(3.4, 1.4, .4), '#fff3cf', 2.9, 10]]), 0, 0, .3); bn.add(pole); const bp = bannerPos(k); bn.position.set(bp.x, floorAt(bp.x, bp.z), bp.z); scene.add(bn); banners[k] = bn; }
}
const banners = {};
const landing = k => k === 'field' ? FIELD : k === 'lair' ? LAIR : k === 'moot' ? MOOT : { x: SITES[k].x + (SITES[k].cap ? 0 : 6), z: SITES[k].z + (SITES[k].cap ? 62 : 2) };
const bannerPos = k => ({ x: SITES[k].x - (SITES[k].cap ? 60 : 38), z: SITES[k].z + (SITES[k].cap ? 98 : 62) });

// ---- sky, light, water -------------------------------------------------------
const SKY = [ // clock, zenith, horizon, sun colour, sun strength, ambient sky, ambient strength
  [0, '#141a3c', '#33406e', '#8fa6e0', 1.0, '#5a6aa8', 1.5], [.2, '#2a2f5e', '#c77a6a', '#ffb27a', 1.3, '#8a86b8', 1.6], [.28, '#5f8fc4', '#ffd3a1', '#ffc98a', 2.7, '#b8c4e0', 1.9], [.42, '#4b93d1', '#cfe6ee', '#fff0cf', 3.1, '#cfe0f4', 2.1],
  [.62, '#4b8fcb', '#e2e7dc', '#ffe9bd', 3.1, '#cfdcf0', 2.1], [.74, '#5c6fb0', '#ffb27c', '#ff9a56', 2.8, '#c0a8c8', 1.8], [.82, '#33356b', '#d9707a', '#f08a7a', 1.4, '#8a7ab0', 1.6], [.9, '#161b40', '#3a4274', '#8fa6e0', 1.0, '#5a6aa8', 1.5], [1, '#141a3c', '#33406e', '#8fa6e0', 1.0, '#5a6aa8', 1.5]].map(r => r.map((v, i) => typeof v === 'string' ? new C3(v) : v));
const _z = new C3(), _h = new C3(), _k = new C3(), sunDir = new V3();
function setSky(t, focus, look) {
  let i = 0; while (SKY[i + 1][0] < t) i++; const A = SKY[i], B = SKY[i + 1], f = (t - A[0]) / (B[0] - A[0]);
  _z.lerpColors(A[1], B[1], f); _h.lerpColors(A[2], B[2], f); sun.color.lerpColors(A[3], B[3], f); sun.intensity = lerp(A[4], B[4], f); hemi.color.lerpColors(A[5], B[5], f); hemi.intensity = lerp(A[6], B[6], f);
  const day = t > .2 && t < .84, a = day ? (t - .2) / .64 * Math.PI : ((t + (t < .5 ? 1 : 0) - .84) / .36) * Math.PI; sunDir.set(Math.cos(a) * .9, Math.sin(a) * .75 + .16, .42).normalize();
  const U = sky.material.uniforms; U.zen.value.copy(_z); U.hor.value.copy(_h); U.sunC.value.copy(sun.color); U.sunD.value.copy(sunDir); U.night.value = day ? 0 : 1;
  const toward = Math.max(0, look.x * sunDir.x + look.z * sunDir.z); _k.copy(_h).lerp(sun.color, toward * .32); scene.fog.color.copy(_k); U.fogC.value.copy(_k);
  sun.position.copy(focus).addScaledVector(sunDir, 260); sun.target.position.copy(focus); sun.target.updateMatrixWorld(); sea.material.uniforms.c1.value.copy(_h).multiplyScalar(.75); sea.material.uniforms.fogC.value.copy(_k); sea.material.uniforms.lum.value = lerp(.35, 1, smooth(1, 2.6, sun.intensity)); clouds.material.color.copy(_h).lerp(_c.set('#ffffff'), day ? .55 : .05);
}
const isNight = () => S && (S.clock > .84 || S.clock < .2);
function initWorld(canvas, low) {
  renderer = new T3.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap;
  scene = new T3.Scene(); scene.fog = new T3.Fog('#ffd3a1', 160, 1250); camera = new T3.PerspectiveCamera(62, 1, .8, 3200);
  hemi = new T3.HemisphereLight('#ffffff', '#8a7a5a', 2); scene.add(hemi); sun = new T3.DirectionalLight('#ffffff', 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = sc.bottom = -110; sc.right = sc.top = 110; sc.near = 20; sc.far = 560; sun.shadow.bias = -.0012; sun.shadow.normalBias = .6; scene.add(sun, sun.target);
  sky = new T3.Mesh(new T3.SphereGeometry(2600, 24, 14), new T3.ShaderMaterial({ side: 1, depthWrite: false, fog: false, uniforms: { zen: { value: new C3() }, hor: { value: new C3() }, fogC: { value: new C3() }, sunC: { value: new C3() }, sunD: { value: new V3() }, night: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: 'varying vec3 d;uniform vec3 zen,hor,sunC,sunD,fogC;uniform float night;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(0.,.62,y),.75));float s=max(dot(n,sunD),0.);c+=sunC*(pow(s,9.)*.2+pow(s,60.)*.3);c=mix(c,mix(sunC,vec3(1.),.6),smoothstep(.9982,.9988,s));if(night>.5){vec3 g=floor(n*130.);float k=h(g);c+=step(.9965,k)*smoothstep(.05,.4,n.y)*.7;}c=mix(fogC,c,smoothstep(-.01,.13,n.y));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
  sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
  sea = new T3.Mesh(new T3.PlaneGeometry(6400, 6400, 1, 1).rotateX(-Math.PI / 2), new T3.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, c1: { value: new C3() }, fogC: { value: new C3() }, lum: { value: 1 }, far: { value: 1250 } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'varying vec3 w;uniform float t,lum,far;uniform vec3 c1,fogC;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec3 v=normalize(cameraPosition-w);float fr=pow(1.-max(v.y,0.),3.);float a=n(w.xz*.045+t*.12)+n(w.xz*.11-t*.16)*.6;vec3 base=mix(vec3(.05,.24,.31),vec3(.1,.42,.46),smoothstep(.5,1.1,a))*lum;vec3 c=mix(base,c1,fr*.75);c+=smoothstep(1.24,1.3,a)*.16*lum;float d=length(cameraPosition-w);c=mix(c,fogC,smoothstep(160.,far,d));gl_FragColor=vec4(c,mix(.86,1.,smoothstep(100.,500.,d)));\n#include <colorspace_fragment>\n}' }));
  sea.position.y = 0; scene.add(sea);
  const cg = kit([[ico(20, 1), '#ffffff', 0, 0, 0, 0, 0, 0, [1.7, .45, 1]], [ico(14, 1), '#ffffff', 22, 3, 5, 0, 0, 0, [1.4, .5, 1]], [ico(13, 1), '#ffffff', -23, 1, -4, 0, 0, 0, [1.5, .45, 1]]]); clouds = new T3.InstancedMesh(cg, new T3.MeshLambertMaterial({ transparent: true, opacity: .88 }), 46);
  for (let i = 0; i < 46; i++) { const s = 1.2 + hash(i, 9) * 2.2; _m.compose(_p.set((hash(i, 11) - .5) * 3400, 250 + hash(i, 12) * 170, (hash(i, 13) - .5) * 3400), _q.setFromEuler(_e.set(0, hash(i, 14) * 6, 0)), _s.set(s, s, s)); clouds.setMatrixAt(i, _m); } clouds.frustumCulled = false; scene.add(clouds);
}
function buildWorld() { plan(); planRoads(); planFarms(); for (const a of IDS) for (const b of IDS) if (a < b) { const m = meeting(a, b); if (!flats.some(f => f.war && Math.hypot(f.x - m.x, f.z - m.z) < 70)) flats.push({ x: m.x, z: m.z, r: 88, h: Math.max(4.5, rawH(m.x, m.z)), war: 1 }); } return [['Raising the mountains', buildTerrain], ['Laying the roads', buildRoads], ['Building things to burn', buildSettlements], ['Sowing the fields', buildFarms], ['Planting the old forest', buildTrees], ['Counting your gold', buildLandmarks], ['Waking the neighbours', () => { initDragon(); buildLife(); }], ['Drawing the map', buildChart]]; }
