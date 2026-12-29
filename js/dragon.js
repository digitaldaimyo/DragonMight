// The dragon: a body rebuilt every frame from a spine, two jointed wings, and how it flies.
const D = { pos: new V3(), vel: new V3(), yaw: 0, pitch: 0, roll: 0, ground: false, flap: 0, fold: 0, jaw: 0, heat: 100, boost: 0, heading: new V3(0, 0, 1), aim: new V3(0, 0, 1), mouth: new V3(), hurt: 0, turn: 0 };
let dragonGroup, bodyMesh, wingMesh, headMesh, jawMesh, legsF, legsB, fireLight;
const RINGS = 27, SIDES = 8, tail = []; let hueC;
const RAD = [.62, .66, .7, .78, .9, 1.1, 1.5, 1.95, 2.15, 2.1, 1.85, 1.5, 1.22, 1.02, .88, .76, .66, .57, .49, .42, .35, .29, .24, .19, .15, .1, .02];
function initDragon() {
  dragonGroup = new T3.Group(); scene.add(dragonGroup);
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(RINGS * SIDES * 3 + 90 * 9), 3).setUsage(35048)); g.setAttribute('color', new T3.BufferAttribute(new Float32Array(RINGS * SIDES * 3 + 90 * 9), 3));
  const I = []; for (let r = 0; r < RINGS - 1; r++) for (let s = 0; s < SIDES; s++) { const a = r * SIDES + s, b = r * SIDES + (s + 1) % SIDES, c = a + SIDES, d = b + SIDES; I.push(a, b, c, b, d, c); } for (let i = 0; i < 270; i++) I.push(RINGS * SIDES + i); g.setIndex(I);
  const mat = () => new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: 2 });
  bodyMesh = new T3.Mesh(g, mat()); bodyMesh.frustumCulled = false; bodyMesh.castShadow = true; scene.add(bodyMesh);
  const w = new T3.BufferGeometry(); w.setAttribute('position', new T3.BufferAttribute(new Float32Array(2400 * 3), 3).setUsage(35048)); w.setAttribute('color', new T3.BufferAttribute(new Float32Array(2400 * 3), 3)); wingMesh = new T3.Mesh(w, mat()); wingMesh.frustumCulled = false; wingMesh.castShadow = true; dragonGroup.add(wingMesh);
  headMesh = new T3.Mesh(new T3.BufferGeometry(), mat()); jawMesh = new T3.Mesh(new T3.BufferGeometry(), mat()); headMesh.castShadow = true; headMesh.add(jawMesh); scene.add(headMesh); legsF = new T3.Mesh(new T3.BufferGeometry(), mat()); legsB = new T3.Mesh(new T3.BufferGeometry(), mat()); legsF.castShadow = legsB.castShadow = true; dragonGroup.add(legsF, legsB);
  fireLight = new T3.PointLight('#ff8a3c', 0, 130, 1.4); scene.add(fireLight);
}
function setHue(i) {
  const h = HUES[i]; hueC = { top: new C3(h.top), side: new C3(h.side), belly: new C3(h.belly), wing: new C3(h.wing), horn: new C3(h.horn) };
  headMesh.geometry.dispose(); headMesh.geometry = kit([[box(1.9, 1.4, 2.5), h.side, 0, -.5, .3], [box(1.35, .95, 2.7), h.side, 0, -.35, 2.3], [box(.9, .5, 1), h.top, 0, .5, 3], [box(1.7, .5, 2.2), h.top, 0, .75, .4], [cone(.42, 4.2, 5), h.horn, .75, .8, -.5, -1.95, 0, -.25], [cone(.42, 4.2, 5), h.horn, -.75, .8, -.5, -1.95, 0, .25], [cone(.26, 2, 4), h.horn, 1, 0, -.6, -1.9, 0, -.8], [cone(.26, 2, 4), h.horn, -1, 0, -.6, -1.9, 0, .8], [cone(.2, .8, 4), h.horn, .4, .55, 3.2], [cone(.2, .8, 4), h.horn, -.4, .55, 3.2], [box(.2, .42, .7), '#ffe04a', .96, .25, .9], [box(.2, .42, .7), '#ffe04a', -.96, .25, .9]]);
  jawMesh.geometry = kit([[box(1.2, .45, 3.4), h.belly, 0, -.3, 1.6], [cone(.13, .5, 4), '#ffffff', .45, .1, 3], [cone(.13, .5, 4), '#ffffff', -.45, .1, 3]]); jawMesh.position.set(0, -.55, .1);
  const leg = (x, z, k) => [[cyl(.45, .8, 2.6, 5).translate(0, -2.6, 0), h.side, x, -.7, z, .5 * k, 0, x * .06], [cyl(.3, .42, 2.3, 5).translate(0, -2.3, 0), h.top, x * 1.05, -2.9, z - 1.1 * k, -.55 * k], [box(1.2, .5, 1.8), h.top, x * 1.05, -5.2, z + .3], ...[-.4, 0, .4].map(d => [cone(.17, .8, 4), h.horn, x * 1.05 + d, -5, z + 1.2, 1.7])];
  legsF.geometry = kit([...leg(1.7, 0, 1), ...leg(-1.7, 0, 1)]); legsB.geometry = kit([...leg(1.8, 0, 1), ...leg(-1.8, 0, 1)]); legsF.scale.setScalar(.8); legsB.scale.setScalar(.8); legsF.position.set(0, 0, 3.2); legsB.position.set(0, 0, -3.4); tail.length = 0;
}
const A = Array.from({ length: 30 }, () => new V3()), spine = Array.from({ length: RINGS }, () => new V3()), up = new V3(), rt = new V3(), tg = new V3(), t1 = new V3(), t2 = new V3(), t3 = new V3(), headQ = new T3.Quaternion(), Y = new V3(0, 1, 0);
const local = (x, y, z, o) => o.set(x, y, z).applyQuaternion(dragonGroup.quaternion).add(D.pos);
function poseDragon(dt, time) {
  dragonGroup.position.copy(D.pos); dragonGroup.quaternion.setFromEuler(_e.set(-D.pitch, D.yaw, D.roll, 'YXZ')); dragonGroup.updateMatrixWorld();
  const bob = D.ground ? Math.sin(time * 1.6) * .12 : Math.sin(D.flap + 1) * .35; up.set(0, 1, 0).applyQuaternion(dragonGroup.quaternion);
  // neck: from shoulders up and out to the head, which looks where you aim
  const s = local(0, .5 + bob * .3, 4.6, t1).clone(), hd = local(0, D.ground ? 6.2 : 3 + bob, D.ground ? 8.4 : 11.2, t2).clone(); hd.addScaledVector(D.aim, 1.4);
  const mid = local(0, D.ground ? 4.6 : 1.6, 8.6, t3).clone(); for (let i = 0; i < 7; i++) { const t = 1 - i / 6.5, u = 1 - t; spine[i].set(0, 0, 0).addScaledVector(s, u * u).addScaledVector(mid, 2 * u * t).addScaledVector(hd, t * t); }
  local(0, .35 + bob * .3, 4.2, spine[7]); local(0, .2 + bob * .3, 1.8, spine[8]); local(0, .1, -.8, spine[9]); local(0, .1, -3.2, spine[10]); local(0, .15, -5.2, spine[11]);
  const n = RINGS - 12, seg = 1.62; if (!tail.length) for (let i = 0; i < n; i++) tail.push(local(0, 0, -6.6 - i * seg, new V3()).clone());
  let prev = spine[11]; tg.subVectors(spine[11], spine[10]).normalize(); for (let i = 0; i < n; i++) { const p = tail[i]; t1.copy(prev).addScaledVector(tg, seg); p.lerp(t1, Math.min(1, dt * (9 - i * .42))); p.y += Math.sin(time * 2.2 - i * .5) * .02 * i; t2.subVectors(p, prev).normalize().multiplyScalar(seg); p.copy(prev).add(t2); if (D.ground) p.y = Math.max(p.y, floorAt(p.x, p.z) + .6); spine[12 + i].copy(p); tg.copy(t2).normalize(); prev = p; }
  const P = bodyMesh.geometry.attributes.position, C = bodyMesh.geometry.attributes.color, breathe = 1 + Math.sin(time * 1.7) * .02; let o = 0;
  for (let r = 0; r < RINGS; r++) { tg.subVectors(spine[Math.max(0, r - 1)], spine[Math.min(RINGS - 1, r + 1)]).normalize(); rt.crossVectors(up, tg).normalize(); t1.crossVectors(tg, rt); for (let k = 0; k < SIDES; k++) { const a = k / SIDES * 6.283 + .3927, c = Math.cos(a), y = Math.sin(a), R = RAD[r] * breathe; P.array[o] = spine[r].x + (rt.x * c + t1.x * y * 1.08) * R; P.array[o + 1] = spine[r].y + (rt.y * c + t1.y * y * 1.08) * R; P.array[o + 2] = spine[r].z + (rt.z * c + t1.z * y * 1.08) * R; const q = y > .5 ? hueC.top : y < -.5 ? hueC.belly : hueC.side; C.array[o] = q.r; C.array[o + 1] = q.g; C.array[o + 2] = q.b; o += 3; }
    if (r > 0 && r < RINGS - 1) A[r].copy(spine[r]).addScaledVector(t1, RAD[r]); }
  const spike = (r, h) => { const b = A[r], f = t2.subVectors(spine[r - 1], spine[r + 1]).normalize(), H = t3.copy(b).addScaledVector(up, h).addScaledVector(f, -h * .7); for (const v of [[b.x + f.x * .5, b.y + f.y * .5, b.z + f.z * .5], [H.x, H.y, H.z], [b.x - f.x * .6, b.y - f.y * .6, b.z - f.z * .6]]) { P.array.set(v, o); C.array[o] = hueC.horn.r; C.array[o + 1] = hueC.horn.g; C.array[o + 2] = hueC.horn.b; o += 3; } };
  for (let r = 1; r < RINGS - 2; r++) spike(r, r < 6 ? 1.1 : r < 13 ? 1.5 : 1.2 - (r - 13) * .06);
  { const e = spine[RINGS - 1], f = spine[RINGS - 3]; tg.subVectors(e, f).normalize(); rt.crossVectors(up, tg).normalize(); for (const sgn of [1, -1]) for (const v of [f, t1.copy(e).addScaledVector(rt, 1.7 * sgn).addScaledVector(tg, -.6), t2.copy(e).addScaledVector(tg, 2.6)]) { P.array[o] = v.x; P.array[o + 1] = v.y; P.array[o + 2] = v.z; C.array[o] = hueC.wing.r; C.array[o + 1] = hueC.wing.g; C.array[o + 2] = hueC.wing.b; o += 3; } }
  while (o < P.array.length) P.array[o++] = spine[9].getComponent(o % 3 === 1 ? 0 : o % 3 === 2 ? 1 : 2); P.needsUpdate = C.needsUpdate = true;
  headMesh.position.copy(spine[0]); t1.copy(spine[0]).add(D.aim); _m.lookAt(t1, spine[0], up.lerp(Y, .6).normalize()); headQ.setFromRotationMatrix(_m); headMesh.quaternion.slerp(headQ, Math.min(1, dt * 14)); jawMesh.rotation.x = D.jaw * .55; headMesh.updateMatrixWorld(); D.mouth.set(0, -.3, 4).applyMatrix4(headMesh.matrixWorld);
  legsF.rotation.x = lerp(1.15, 0, D.fold) + (D.ground ? Math.sin(D.flap * 1.2) * .3 * Math.min(1, D.vel.length() / 8) : 0); legsB.rotation.x = lerp(1.35, 0, D.fold) - (D.ground ? Math.sin(D.flap * 1.2) * .3 * Math.min(1, D.vel.length() / 8) : 0);
  poseWings(bob);
}
function poseWings(bob) {
  const P = wingMesh.geometry.attributes.position.array, C = wingMesh.geometry.attributes.color.array; let o = 0; const F = D.fold, dive = Math.min(1, D.boost * 1.1) * (1 - F);
  const put = (v, c, l = 1) => { P[o] = v.x; P[o + 1] = v.y; P[o + 2] = v.z; C[o] = c.r * l; C[o + 1] = c.g * l; C[o + 2] = c.b * l; o += 3; };
  const bone = (a, b, r) => { t1.subVectors(b, a).normalize(); t2.set(0, 1, 0).cross(t1).normalize(); if (t2.lengthSq() < .1) t2.set(0, 0, 1); t3.crossVectors(t1, t2); const c = [0, 1, 2].map(i => new V3().addScaledVector(t2, Math.cos(i * 2.094) * r).addScaledVector(t3, Math.sin(i * 2.094) * r)); for (let i = 0; i < 3; i++) { const u = c[i], v = c[(i + 1) % 3], p1 = a.clone().add(u), p2 = a.clone().add(v), q1 = b.clone().addScaledVector(u, .55), q2 = b.clone().addScaledVector(v, .55); put(p1, hueC.top); put(q1, hueC.top); put(p2, hueC.top); put(p2, hueC.top); put(q1, hueC.top); put(q2, hueC.top); } };
  const f1 = Math.sin(D.flap) * .62 * (1 - dive * .8) + .16, f2 = Math.sin(D.flap - .9) * .62 * (1 - dive * .8) - .05;
  for (const s of [1, -1]) {
    const Sh = new V3(1.5 * s, 1.2 + bob * .3, 3.4), at = (l, ang, z, from) => new V3(from.x + Math.cos(ang) * l * s, from.y + Math.sin(ang) * l, from.z + z);
    const El = at(5.6, f1 + .2, -1 - dive * 1.5, Sh), Wr = at(6.6 - dive * 1.6, f2 + .1, 2.4 - dive * 4, El), foldEl = new V3(3.4 * s, 3.6, .2), foldWr = new V3(2.5 * s, 3.9, 5.2); El.lerp(foldEl, F); Wr.lerp(foldWr, F);
    const tips = [[12.5, 1.6], [12, -4.4], [9.8, -9], [6.2, -11.4]].map(([l, z], i) => { const a = f2 * 1.15 - .06 * i, v = at(l * (1 - dive * .45), a, z - dive * 6, Wr); return v.lerp(new V3((2.4 + i * .35) * s, 2.8 - i * .5, -7.5 - i * .9), F); });
    const body = [new V3(1.4 * s, .7, -.6), new V3(1.1 * s, .5, -4.6)], W = hueC.wing; bone(Sh, El, .55); bone(El, Wr, .42); tips.forEach((t, i) => bone(Wr, t, .24 - i * .02)); bone(Wr, new V3(Wr.x, Wr.y + .4, Wr.z + 1.8), .2);
    const sc = (a, b, k = .8) => new V3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2).lerp(Wr, 1 - k); const tri = (a, b, c, l) => { put(a, W, l); put(b, W, l); put(c, W, l); };
    for (let i = 0; i < 3; i++) { const m = sc(tips[i], tips[i + 1]); tri(Wr, tips[i], m, 1 - i * .1); tri(Wr, m, tips[i + 1], .93 - i * .1); }
    const m = sc(tips[3], body[1], .72); tri(Wr, tips[3], m, .74); tri(Wr, m, El, .7); tri(El, m, body[1], .66); tri(El, body[1], body[0], .62); tri(El, body[0], Sh, .66);
  }
  wingMesh.geometry.setDrawRange(0, o / 3); wingMesh.geometry.attributes.position.needsUpdate = wingMesh.geometry.attributes.color.needsUpdate = true;
}
// move: {x,y} left stick; look: unit camera direction; returns nothing, updates D
const want = new V3(), side = new V3();
function flyDragon(dt, mv, look, boostHeld) {
  const mag = Math.min(1, Math.hypot(mv.x, mv.y)), fast = has('wings') ? 1.22 : 1; const g = floorAt(D.pos.x, D.pos.z); side.crossVectors(look, Y).normalize();
  if (D.ground) { want.set(look.x, 0, look.z).normalize().multiplyScalar(mv.y * 13).addScaledVector(side, mv.x * 13); D.vel.lerp(want, Math.min(1, dt * 6)); D.vel.y = 0; D.pos.addScaledVector(D.vel, dt); D.pos.y = floorAt(D.pos.x, D.pos.z) + 4.3; D.flap += dt * (2 + D.vel.length() * .6); D.fold = Math.min(1, D.fold + dt * 2.2); D.boost = 0; D.pitch = lerp(D.pitch, 0, Math.min(1, dt * 5)); }
  else {
    D.boost = lerp(D.boost, boostHeld ? 1 : 0, Math.min(1, dt * 3)); const sp = (42 + D.boost * 52) * fast; const ly = look.y; want.copy(look).multiplyScalar(mv.y).addScaledVector(side, mv.x * .8); if (boostHeld && mag < .3) want.copy(look); if (want.lengthSq() > 1) want.normalize(); want.multiplyScalar(sp);
    D.vel.lerp(want, Math.min(1, dt * (boostHeld ? 2.4 : 1.7))); if (boostHeld && look.y < -.15 && D.vel.y < 0) D.vel.addScaledVector(t1.set(0, -1, 0), dt * 10); D.pos.addScaledVector(D.vel, dt); const lift = 6.5; if (D.pos.y < g + lift) { D.pos.y = lerp(D.pos.y, g + lift, Math.min(1, dt * 9)); if (D.pos.y < g + 4) D.pos.y = g + 4; D.vel.y = Math.max(D.vel.y, 0); } D.pos.y = Math.min(D.pos.y, 330);
    const v = D.vel.length(); D.flap += dt * (D.vel.y < -12 ? 2 : 4.6 + Math.max(0, D.vel.y) * .09 + (v < 10 ? 2 : 0)); D.fold = Math.max(0, D.fold - dt * 3); D.pitch = lerp(D.pitch, Math.max(-.9, Math.min(.8, Math.atan2(D.vel.y, Math.hypot(D.vel.x, D.vel.z) + 8))), Math.min(1, dt * 4));
  }
  const R = 1290, d = Math.hypot(D.pos.x, D.pos.z); if (d > R) { D.pos.x *= R / d; D.pos.z *= R / d; }
  const hs = Math.hypot(D.vel.x, D.vel.z), ty = hs > 3 ? Math.atan2(D.vel.x, D.vel.z) : (D.firing ? Math.atan2(look.x, look.z) : D.yaw); let dy = ((ty - D.yaw + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; const st = dy * Math.min(1, dt * (D.ground ? 6 : 3.4)); D.yaw += st; D.turn = lerp(D.turn, st / Math.max(dt, .001), Math.min(1, dt * 5)); D.roll = lerp(D.roll, D.ground ? 0 : Math.max(-.85, Math.min(.85, -D.turn * .5)), Math.min(1, dt * 5));
}
