// Everything alive or on fire: soldiers, villagers, riders, projectiles, particles, fields of battle.
const U = [], shots = [], active = {}; let figs = {}, balMesh, shotMesh, parts, riderPool = [], carryMesh = null, spMeshes = {}, battleFlags = [];
const WEAP = { hum: { r: 95, d: 6, cd: 2.2, v: 78 }, dwf: { r: 85, d: 7.5, cd: 2.6, v: 84 }, elf: { r: 125, d: 6, cd: 1.9, v: 92, home: 1 }, gob: { r: 78, d: 9, cd: 3, v: 58, bomb: 1 }, kob: { r: 70, d: 3, cd: 3, v: 60 }, bal: { r: 195, d: 46, cd: 4.2, v: 125 } };
const NP = 1100, pt = { p: new Float32Array(NP * 3), v: new Float32Array(NP * 3), a: new Float32Array(NP * 4), life: new Float32Array(NP), max: new Float32Array(NP), g: new Float32Array(NP), i: 0 };
function initCombat() {
  const mat = new T3.MeshLambertMaterial({ vertexColors: true });
  const skin = { hum: '#e2b08c', dwf: '#d3936c', elf: '#dcc79f', gob: '#8fae3e', kob: '#c4567c' };
  for (const n of IDS) { const k = N[n].color, sq = n === 'dwf' ? .8 : n === 'gob' || n === 'kob' ? .75 : 1.05; const g = kit([[cyl(.55, .85, 1.7 * sq, 6), k, 0, .7], [box(.4, .8, .4), '#4a3a30', -.32], [box(.4, .8, .4), '#4a3a30', .32], [ico(.52), skin[n], 0, 2.8 * sq + .2], [cone(.6, n === 'elf' ? .9 : .55, 5), n === 'elf' ? '#c98a2e' : '#8d8f96', 0, 3.05 * sq + .2], [box(.14, 4, .14), '#6b5138', .95, .3, .2], [cone(.24, .8, 4), '#d8dade', .95, 4.3, .2], [box(.2, 1.3, 1), n === 'dwf' ? '#c2683a' : '#c9b48a', -.95, 1, .2]]);
    const m = new T3.InstancedMesh(g, mat, 260); m.count = 0; m.castShadow = true; m.frustumCulled = false; m.setColorAt(0, _c.set('#fff')); scene.add(m); figs[n] = m; }
  balMesh = new T3.InstancedMesh(kit([[box(3.4, 1, 4.6), '#6b5138', 0, .8], [cyl(1.2, 1.2, .4, 8), '#4a3a30', -1.9, 1, 1.2, 0, 0, 1.57], [cyl(1.2, 1.2, .4, 8), '#4a3a30', 2, 1, 1.2, 0, 0, 1.57], [box(.6, .6, 6), '#3a3038', 0, 2.4, 0, -.45], [box(7, .4, .5), '#8d7a5a', 0, 3.2, 1.7]]), mat, 24); balMesh.count = 0; balMesh.castShadow = true; balMesh.frustumCulled = false; scene.add(balMesh);
  shotMesh = new T3.InstancedMesh(new T3.BoxGeometry(.24, .24, 3.4), new T3.MeshBasicMaterial({ color: '#fff' }), 300); shotMesh.count = 0; shotMesh.frustumCulled = false; shotMesh.setColorAt(0, _c.set('#fff')); scene.add(shotMesh);
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(pt.p, 3)); g.setAttribute('a', new T3.BufferAttribute(pt.a, 4)); parts = new T3.Points(g, new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, uniforms: { k: { value: 600 } },
    vertexShader: 'attribute vec4 a;varying vec4 v;uniform float k;void main(){v=a;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(a.x*k/max(1.,-m.z),260.);if(a.x<=0.)gl_PointSize=0.;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float t=v.y,s=1.-smoothstep(.45,1.,d);vec3 c;float a;if(v.z<.5){c=mix(vec3(1.,.78,.3),mix(vec3(1.,.3,.04),vec3(.38,.04,.05),smoothstep(.4,1.,t)),smoothstep(0.,.42,t+d*.35));a=s*(1.-t*t)*.8;gl_FragColor=vec4(c*a,a*(.62+.3*t));}else if(v.z<1.5){c=mix(vec3(.035,.024,.03),vec3(.16,.13,.15),t);a=s*(1.-t)*.55;gl_FragColor=vec4(c*a,a);}else if(v.z<2.5){c=vec3(1.,.8,.35);a=s*(1.-t);gl_FragColor=vec4(c*a,a*.2);}else{c=vec3(.75,.65,.5);a=s*(1.-t)*.5;gl_FragColor=vec4(c*a,a);}\n#include <colorspace_fragment>\n}' })); parts.frustumCulled = false; parts.renderOrder = 5; scene.add(parts);
  const rg = n => kit([[box(1.3, 1.5, 3.8), '#7a5236', 0, 1.7], [box(.7, 1.9, .9), '#7a5236', 0, 2.8, 1.9, .5], [box(.7, .8, 1.6), '#6a4630', 0, 4, 2.8], ...[[-.45, 1.4], [.45, 1.4], [-.45, -1.4], [.45, -1.4]].map(([x, z]) => [box(.32, 1.9, .32), '#5a3c28', x, 0, z]), [cyl(.4, .75, 1.9, 6), n, 0, 3, -.2], [ico(.5), '#e2b08c', 0, 5.3, -.2], [cone(1, 2.6, 5), n, 0, 2.9, -1.1, .5], [box(.9, .9, .5), '#fff3cf', .8, 2.6, -.9]]);
  initFallen(); initRaids();
  for (let i = 0; i < 6; i++) { const m = new T3.Mesh(rg('#ffffff'), mat); m.castShadow = true; m.visible = false; m.scale.setScalar(1.15); scene.add(m); riderPool.push(m); }
}
function puff(x, y, z, vx, vy, vz, size, life, kind, grow = 1) { const i = pt.i = (pt.i + 1) % NP, j = i * 3; pt.p[j] = x; pt.p[j + 1] = y; pt.p[j + 2] = z; pt.v[j] = vx; pt.v[j + 1] = vy; pt.v[j + 2] = vz; pt.life[i] = 0; pt.max[i] = life; pt.g[i] = grow; pt.a[i * 4] = size; pt.a[i * 4 + 1] = 0; pt.a[i * 4 + 2] = kind; pt.a[i * 4 + 3] = size; }
function stepParts(dt) { for (let i = 0; i < NP; i++) { if (pt.life[i] >= pt.max[i]) { pt.a[i * 4] = 0; continue; } pt.life[i] += dt; const j = i * 3, t = Math.min(1, pt.life[i] / pt.max[i]), k = pt.a[i * 4 + 2]; const dr = k < .5 ? 1 - dt * 1.8 : 1 - dt * .6; pt.v[j] *= dr; pt.v[j + 1] = pt.v[j + 1] * dr + dt * (k < .5 ? 9 : k < 1.5 ? 5 : k < 2.5 ? -14 : 0); pt.v[j + 2] *= dr; pt.p[j] += pt.v[j] * dt; pt.p[j + 1] += pt.v[j + 1] * dt; pt.p[j + 2] += pt.v[j + 2] * dt; pt.a[i * 4 + 1] = t; pt.a[i * 4] = t >= 1 ? 0 : pt.a[i * 4 + 3] * (1 + t * pt.g[i]); } const g = parts.geometry; g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true; }

// ---- who is here -------------------------------------------------------------
function addUnit(n, x, z, ctx, o = {}) { const u = { n, x, z, y: floorAt(x, z), hx: x, hz: z, ctx, hp: 1, cd: rnd(3), yaw: rnd(6.28), t: rnd(9), flee: 0, ...o }; U.push(u); return u; }
function balCount(n) { return ({ dwf: 3, hum: 2 }[n] || 1) + Math.floor(nat(n).belief / 25); }
function wakeSite(k) {
  const s = SITES[k], a = active[k] = { hot: 0, esc: 0, last: -99, fresh: bySite[k].filter(b => b.dead).length, bled: 0, lost: 0 }, m = nat(s.n).might * (nat(s.n).broken ? .3 : 1), sol = Math.round(s.cap ? 12 + m * .22 : 6 + m * .07), vil = s.cap ? 12 : 7, L = landing(k);
  for (let i = 0; i < sol; i++) { const q = i / sol * 6.283, r = s.cap ? rnd(60, 98) : rnd(28, 62); addUnit(s.n, s.x + Math.cos(q) * r, s.z + Math.sin(q) * r, k, { hp: 1.7 }); }
  for (let i = 0; i < vil; i++) { const q = rnd(6.283), r = rnd(14, s.cap ? 80 : 50); addUnit(s.n, s.x + Math.cos(q) * r + (s.cap ? 26 : 0) * Math.sign(Math.cos(q)), s.z + Math.sin(q) * r, k, { vil: 1 }); }
  for (const f of farms) if (f.site === k && !f.burnt) for (let j = 0; j < 3; j++) { const p = farmLocal(f, -17 + rnd(-9, 9), rnd(-15, 15)); addUnit(s.n, p.x, p.z, k, { vil: 1, farm: f }); }
  bySite[k].filter(b => b.kind === 'tower').forEach((b, i) => { b.bal = i < balCount(s.n); b.cd = rnd(1, 4); });
}
const living = k => { let c = 0; for (const u of U) if (u.ctx === k && u.runner) c++; return c; };
function sleepSite(k) { const a = active[k]; if (a.hot) settleSite(k); for (let i = U.length; i--;) if (U[i].ctx === k) U.splice(i, 1); delete active[k]; }
function settleSite(k) { // the fight is over: who saw, and what do they say?
  const a = active[k], tot = bySite[k].length, dead = bySite[k].filter(b => b.dead).length, burned = dead - a.fresh, frac = dead / tot; if (!a.hot) return; a.hot = 0;
  let w = a.esc + living(k); for (const u of U) if (u.ctx === k) u.flee = 0;
  if (burned >= 2) { leaveBurned(k, frac, w); a.fresh = dead; S.track = S.track; } else if (a.lost > 0) { shift(SITES[k].n, { hate: 3, dread: 2, trust: -4 }); } a.lost = 0; a.esc = 0; a.run = 0; for (const u of U) if (u.ctx === k) u.runner = 0; save();
}
function provoke(k) { const a = active[k]; if (!a) return; if (!a.hot) { a.hot = 1; a.bled = 0; sfx('alarm'); } a.last = now; }
let now = 0;
function hurtBuilding(b, d) {
  if (b.dead) return; b.hp -= d; b.burn = Math.max(b.burn, 6); provoke(b.site); if (b.hp <= 0) killBuilding(b); else if (Math.random() < .25) tint(b);
}
function killBuilding(b) { b.dead = 1; b.burn = 26; setInst(b); S.sites[b.site].dead.push(b.i); burnedBuilding(b.site); for (let i = 0; i < 14; i++) puff(b.x + rnd(-4, 4), b.y + rnd(b.h), b.z + rnd(-4, 4), rnd(-9, 9), rnd(3, 16), rnd(-9, 9), rnd(3, 7), rnd(.7, 1.6), i % 2, 1.5); sfx('crash'); shake = Math.max(shake, .5); if (b.kind === 'hall') { gold(60 + nat(b.n).wealth); say(`The hall at ${SITES[b.site].name} is down, and its strongroom with it.`, 'nib', 'gold'); } }
function syncBuildings() { for (const b of buildings) { const d = S.sites[b.site].dead.includes(b.i) ? 1 : 0; b.burn = 0; b.hp = d ? 0 : b.max; if (b.dead !== d || 1) { b.dead = d; setInst(b); } } }
function killUnit(i, byDragon) {
  const u = U[i]; U.splice(i, 1); u.gone = 1; if (u.ctx === 'battle' || u.ctx === 'col' || u.ctx === 'march' || u.ctx === 'pro') { fallen_(u); if (byDragon) panic(u.x, u.z); } if (u.ctx === 'march' && !byDragon) return; for (let k = 0; k < 4; k++) puff(u.x, u.y + 1.5, u.z, rnd(-4, 4), rnd(2, 7), rnd(-4, 4), 2, .6, byDragon ? 0 : 3); if (!byDragon) return; S.kills++;
  if (u.ctx === 'raid') { raidHit(u); if (u.hood) { flag('wrenGone'); say('That was her, boss. That was the hood. It’s very quiet now.', 'nib'); } } else if (u.ctx === 'col') hitColumn(u, true); else if (u.ctx === 'battle' && S.battle) { if (u.n === S.battle.a) S.battle.ka++; else S.battle.kb++; } else if (active[u.ctx]) { active[u.ctx].lost++; provoke(u.ctx); if (!u.vil) shift(u.n, { might: -.25 }); }
}
// ---- your fire ----------------------------------------------------------------
const aimP = new V3(), ray = new V3(), hitP = new V3();
function findAim(look) { // where the middle of the screen points, nudged toward something worth burning
  let far = 170; for (let t = 24; t < 170; t += 4) { ray.copy(camera.position).addScaledVector(look, t); if (ray.y < floorAt(ray.x, ray.z)) { far = t; break; } } aimP.copy(camera.position).addScaledVector(look, far);
  let best = .13, tgt = null; const test = (x, y, z) => { if (Math.hypot(x - D.mouth.x, y - D.mouth.y, z - D.mouth.z) > 140) return; ray.set(x, y, z).sub(camera.position); const l = ray.length(); if (l > 172 || l < 14) return; const c = ray.dot(look) / l, a = Math.acos(Math.min(1, c)); if (a < best) { best = a; tgt = [x, y, z]; } };
  for (const u of U) test(u.x, u.y + 1.4, u.z); if (!tgt) { best = .1; for (const k in active) for (const b of bySite[k]) if (!b.dead) test(b.x, b.y + b.h * .4, b.z); } for (const id in S.obj) { const q = OBJ[id].sp && SPECIAL[OBJ[id].sp]; if (q && OBJ[id].type === 'burn' && spMeshes[id]) test(spMeshes[id].position.x, spMeshes[id].position.y + 4, spMeshes[id].position.z); }
  if (tgt) { t1.set(...tgt); const l = t1.distanceTo(camera.position); aimP.copy(camera.position).addScaledVector(look, l).lerp(t1, best < .07 ? 1 : .88); } return tgt;
}
function breathe(dt) {
  const dir = ray.subVectors(aimP, D.mouth).normalize(), p = has('breath') ? 1.5 : 1, reach = 146; D.aim.copy(dir);
  for (let i = 0; i < 5; i++) { const s = 150 + rnd(30), sp = 7, skip = aimK > .5 ? 7 : 0; puff(D.mouth.x + dir.x * (skip + i * 1.3), D.mouth.y + dir.y * (skip + i * 1.3) - (skip ? 1.6 : 0), D.mouth.z + dir.z * (skip + i * 1.3), dir.x * s * 1.6 + D.vel.x * .7 + rnd(-sp, sp), dir.y * s * 1.6 + D.vel.y * .7 + rnd(-sp, sp), dir.z * s * 1.6 + D.vel.z * .7 + rnd(-sp, sp), 2, rnd(.55, .95), Math.random() < .06 ? 1 : 0, 4.5); }
  let end_ = reach; for (let t = 6; t < reach; t += 3) { hitP.copy(D.mouth).addScaledVector(dir, t); if (hitP.y < floorAt(hitP.x, hitP.z)) { end_ = t; break; } } hitP.copy(D.mouth).addScaledVector(dir, end_);
  if (end_ < reach) for (let i = 0; i < 2; i++) puff(hitP.x + rnd(-5, 5), hitP.y + .5, hitP.z + rnd(-5, 5), rnd(-14, 14), rnd(2, 8), rnd(-14, 14), 4, .8, i ? 1 : 0, 1.6);
  const inCone = (x, y, z, r) => { t1.set(x, y, z).sub(D.mouth); const a = t1.dot(dir); if (a > 0 && a < end_ + r) { const q = t1.addScaledVector(dir, -a).length(); if (q < 3.2 + a * .06 + r) return true; } return end_ < reach && Math.hypot(x - hitP.x, z - hitP.z) < 8 + r && Math.abs(y - hitP.y) < 14 + r; };
  for (let i = U.length; i--;) { const u = U[i]; if (inCone(u.x, u.y + 1.4, u.z, .8)) { u.hp -= dt * (u.ctx === 'battle' && !u.bal ? 17 : 4) * p / (u.bal ? 4 : 1); if (u.hp <= 0) killUnit(i, true); } }
  for (const k in active) for (const b of bySite[k]) if (!b.dead && inCone(b.x, b.y + b.h * .4, b.z, b.r)) hurtBuilding(b, dt * 46 * p);
  if (end_ < reach) burnFarms(dt, p);
  for (const id in S.obj) { const o = OBJ[id], m = spMeshes[id]; if (o.type === 'burn' && m && inCone(m.position.x, m.position.y + 4, m.position.z, 6)) { m.userData.hp = (m.userData.hp ?? 60) - dt * 46 * p; if (o.sp !== 'altar') provoke(SPECIAL[o.sp].site); if (m.userData.hp <= 0) { for (let i = 0; i < 26; i++) puff(m.position.x + rnd(-6, 6), m.position.y + rnd(10), m.position.z + rnd(-6, 6), rnd(-8, 8), rnd(4, 18), rnd(-8, 8), 6, 1.6, i % 3 ? 0 : 1, 1.5); sfx('crash'); objDone(id); save(); } } }
}
// ---- being shot at --------------------------------------------------------------
function shoot(x, y, z, w, n, mult = 1) {
  if (shots.length > 280) return; const lead = w === WEAP.bal ? .75 : .45, d = Math.hypot(D.pos.x - x, D.pos.y - y, D.pos.z - z), t = d / w.v, sp = d * (w === WEAP.bal ? .05 : .085); t1.set(D.pos.x + D.vel.x * t * lead + rnd(-sp, sp) - x, D.pos.y + D.vel.y * t * lead + rnd(-sp, sp) * .6 - y, D.pos.z + D.vel.z * t * lead + rnd(-sp, sp) - z).normalize();
  let dm = w.d * mult; if (w === WEAP.bal) { if (n === 'dwf') dm *= 1.35; if (S.flags.scale) dm *= 1.2; if (S.flags.forge) dm *= .65; } shots.push({ x, y, z, vx: t1.x * w.v, vy: t1.y * w.v, vz: t1.z * w.v, d: dm, life: w.r / w.v * 1.5, n, home: w.home, bal: w === WEAP.bal, bomb: w.bomb });
}
function stepShots(dt) {
  let k = 0; for (let i = shots.length; i--;) { const s = shots[i]; s.life -= dt; if (s.vol) { s.vy -= 22 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.life <= 0) { landVolley(s); shots.splice(i, 1); } continue; } if (s.home) { t1.subVectors(D.pos, s).normalize(); const f = dt * 26; s.vx += t1.x * f; s.vy += t1.y * f; s.vz += t1.z * f; }
    const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt, nz = s.z + s.vz * dt; const dx = nx - s.x, dy = ny - s.y, dz = nz - s.z, L = dx * dx + dy * dy + dz * dz, t = Math.max(0, Math.min(1, ((D.pos.x - s.x) * dx + (D.pos.y - s.y) * dy + (D.pos.z - s.z) * dz) / L)), q = Math.hypot(s.x + dx * t - D.pos.x, s.y + dy * t - D.pos.y, s.z + dz * t - D.pos.z);
    s.x = nx; s.y = ny; s.z = nz; if (q < 3.9) { shots.splice(i, 1); hitDragon(s); if (!shots.length || mode !== 'play') break; continue; } if (s.life <= 0 || ny < floorAt(nx, nz) - 1) { shots.splice(i, 1); continue; } if (s.bomb && Math.random() < .3) puff(nx, ny, nz, 0, 1, 0, 1.6, .5, 1); if (s.bal && Math.random() < .5) puff(nx, ny, nz, 0, 0, 0, 1.2, .5, 1); }
  for (const s of shots) { t1.set(s.vx, s.vy, s.vz).normalize(); _q.setFromUnitVectors(t2.set(0, 0, 1), t1); const z = s.bal ? 2.4 : 1; _m.compose(_p.set(s.x, s.y, s.z), _q, _s.set(z, z, z * (s.bal ? .9 : 1))); shotMesh.setMatrixAt(k, _m); shotMesh.setColorAt(k++, _c.set(s.bal ? '#2a2030' : s.home ? '#b8ffe0' : s.bomb ? '#ffcf5a' : '#fff1d0')); } shotMesh.count = k; shotMesh.instanceMatrix.needsUpdate = true; if (shotMesh.instanceColor) shotMesh.instanceColor.needsUpdate = true;
}
let combatT = -99, bledAt = 1;
function hitDragon(s) {
  if (mode !== 'play') return; const dm = s.d * (sw.on ? .35 : 1) * (has('scales') ? .67 : 1); S.hp -= dm; if (S.intro && S.hp < 380) S.hp = 380; combatT = now; D.hurt = Math.min(1, D.hurt + dm / 45); if (s.bal) { shake = 1; D.vel.addScaledVector(t1.set(s.vx, s.vy, s.vz).normalize(), 9); sfx('hit'); for (let i = 0; i < 9; i++) puff(D.pos.x, D.pos.y, D.pos.z, rnd(-12, 12), rnd(-4, 10), rnd(-12, 12), 1.2, 1.1, 2, 0); }
  const f = S.hp / maxHp(); for (const th of [.55, .25]) if (f < th && bledAt > th) { bledAt = th; if (!S.intro && !(S.march && S.march.on)) bled(s.n, f); }
  if (S.hp <= 0) { S.hp = 0; if (S.march && S.march.on) endMarch(false); else { const n = s.n; clearField(); D.pos.set(LAIR.x, groundAt(LAIR.x, LAIR.z) + 4.3, LAIR.z); D.vel.set(0, 0, 0); D.ground = true; D.fold = 1; tail.length = 0; fallen(n); syncBuildings(); bledAt = 1; fade(); save(); } }
}
function clearField() { RAID.live = 0; S.armies ||= []; S.armies.forEach(a => { if (a.st === 'fight') a.st = 'field'; }); for (const k in armyMem) delete armyMem[k]; fallN = 0; if (fallIM) fallIM.count = 0; for (const k of Object.keys(active)) { active[k].hot = 0; delete active[k]; } U.length = 0; shots.length = 0; if (S.battle) { S.battle.live = 0; S.battle.left = Math.max(S.battle.left, 60); } if (S.march) S.march.live = 0; }
// ---- thinking -------------------------------------------------------------------
function stepUnits(dt) {
  const dn = {}; for (const n of IDS) dn[n] = 0; let bc = 0;
  for (const k in SITES) { const s = SITES[k], d = Math.hypot(D.pos.x - s.x, D.pos.z - s.z); if (d < 310 && !active[k]) wakeSite(k); else if (active[k]) { const a = active[k]; if (d > (a.hot && living(k) ? 640 : 390)) { sleepSite(k); continue; } if (a.hot) { const c = living(k); if (!a.run && bySite[k].filter(b => b.dead).length - a.fresh >= 2) startRunners(k); else if (c ? now - a.last > 80 : now - a.last > 7) settleSite(k); } } }
  const mult = S.march && S.march.on ? [0, .4, .6, 1, 2.5, 4.6][S.march.who.length] : 1;
  for (let i = U.length; i--;) {
    const u = U[i]; if (!u) continue; if (u.slain) { killUnit(i, false); continue; } const dx = D.pos.x - u.x, dz = D.pos.z - u.z, dy = D.pos.y - u.y, dd = Math.hypot(dx, dy, dz); u.t += dt; u.cd -= dt; if (u.army && mem(u.army).hot === 0 && u.hp < 1.35 && !u.wag && !u.extra) hitColumn(u, false); let mx = 0, mz = 0, sp = 0;
    if (dd < 5.6 && !u.hood && (D.boost > .5 || D.ground && D.vel.length() > 9)) { killUnit(i, true); shake = Math.max(shake, .3); continue; }
    const site = active[u.ctx], hot = site && site.hot;
    if (u.runner) { const v = runnerAI(u, dt); if (!v) { site && site.esc++; U.splice(i, 1); say(`One got through. ${SITES[u.to] ? SITES[u.to].name : 'Somebody'} is hearing all about you.`, 'nib', 'omen'); continue; } [mx, mz, sp] = v; }
    else if (u.ctx === 'raid') { const v = raidAI(u, dx, dz, dd, dt); if (!v) { U.splice(i, 1); continue; } [mx, mz, sp] = v; }
    else if (u.flee > 0) { u.flee -= dt; mx = -dx; mz = -dz; sp = 9; if (site && !u.farm && Math.hypot(u.x - SITES[u.ctx].x, u.z - SITES[u.ctx].z) > 185) { U.splice(i, 1); continue; } }
    else if (site) {
      if (u.farm) { if (hot || Math.hypot(dx, dz) < 34 && !D.ground) { mx = -dx; mz = -dz; sp = Math.hypot(u.x - u.farm.x, u.z - u.farm.z) < 46 ? 7 : 0; } else { const a = u.t * .2 + u.hx, X = u.hx + Math.cos(a) * 8 - u.x, Z = u.hz + Math.sin(a) * 8 - u.z; mx = X; mz = Z; sp = Math.sin(u.t * .7) > 0 ? 1.5 : .01; } }
      else if (u.vil) { if (hot) { const s = SITES[u.ctx]; mx = u.x - s.x + Math.sin(u.hx) * 20; mz = u.z - s.z + Math.cos(u.hz) * 20; sp = 7.2; if (Math.hypot(u.x - s.x, u.z - s.z) > 185) { U.splice(i, 1); continue; } } else { const a = u.t * .25 + u.hx; mx = Math.cos(a); mz = Math.sin(a); sp = 1.6; if (D.ground && dd < 120 && mood(u.n) !== 'afraid') { const r = 21 + (u.hx * 7 % 5 + 5) % 5, q = D.yaw + ((u.hz * 13 % 5) - 0) * .32, X = D.pos.x + Math.sin(q) * r - u.x, Z = D.pos.z + Math.cos(q) * r - u.z; if (X * X + Z * Z > 9) { mx = X; mz = Z; sp = 6; } else { mx = dx; mz = dz; sp = .01; } } } }
      else if (hot) { const w = WEAP[u.n]; if (dd < w.r) { if (u.cd <= 0) { u.cd = w.cd * rnd(.8, 1.3); shoot(u.x, u.y + 2.4, u.z, w, u.n); } mx = dx; mz = dz; sp = .01; } else { mx = dx; mz = dz; sp = Math.hypot(u.x - u.hx, u.z - u.hz) < 50 ? 6 : 0; } }
      else if (dd < 120) { mx = dx; mz = dz; sp = .001; } if (!hot && u.vil && dd < 75 && !D.ground && mood(u.n) === 'afraid') { mx = -dx; mz = -dz; sp = 6; }
    } else if (u.ctx === 'battle') { [mx, mz, sp] = battleAI(u, i, dx, dz, dd, dt);
    } else if (u.ctx === 'col') { [mx, mz, sp] = colAI(u, dx, dz, dd); if (mem(u.army).hot && dd > 260 && !u.bal && !u.wag && u.army.men < u.army.max * .3) { u.army.men--; u.army.esc++; U.splice(i, 1); continue; }
    } else if (u.ctx === 'pro') { [mx, mz, sp] = proAI(u, i, dx, dz, dd); if ((S.intro === 'captive' || S.intro === 'trek' || S.intro === 'fight') && Math.hypot(u.x - FIELD.x, u.z - FIELD.z) > 170) { U.splice(i, 1); continue; }
    } else if (u.ctx === 'march') {
      const w = u.bal ? WEAP.bal : WEAP[u.n], gx = LAIR.x - u.x, gz = LAIR.z - u.z, gd = Math.hypot(gx, gz); if (dd < w.r && u.cd <= 0 && (u.bal || u.arch)) { u.cd = w.cd * rnd(.8, 1.3); shoot(u.x, u.y + 2.6, u.z, w, u.n, mult); } mx = gd > 26 ? gx : dx; mz = gd > 26 ? gz : dz; sp = gd > 26 && !(dd < w.r * .7) ? (u.bal ? 3 : 6) : .01;
    }
    const l = Math.hypot(mx, mz); if (l > .001 && sp) { if (sp > .1) { u.x += mx / l * sp * dt; u.z += mz / l * sp * dt; u.y = floorAt(u.x, u.z); } u.yaw = Math.atan2(mx, mz); }
    u.lunge = Math.max(0, (u.lunge || 0) - dt); const hop = sp > 1 ? Math.abs(Math.sin(u.t * 9)) * .5 : 0, z = u.vil ? .92 : 1.25; _m.compose(_p.set(u.x, u.y + hop, u.z), _q.setFromEuler(_e.set(u.lunge * 2 + (site && !hot && dd < 95 && (u.n === 'kob' || nat(u.n).puppet) ? 1.1 + Math.sin(u.t * 3) * .2 : 0), u.yaw, sp > 1 ? Math.sin(u.t * 9) * .1 : 0)), _s.set(z, z, z));
    if (u.hood) hoodAt(_m); else if (u.wag) wagAt(u, _m); else if (u.bal) { if (bc < 24) balMesh.setMatrixAt(bc++, _m); } else { const f = figs[u.n]; if (dn[u.n] < 260) { f.setMatrixAt(dn[u.n], _m); f.setColorAt(dn[u.n]++, _c.setScalar(u.vil ? .78 : 1)); } }
  }
  for (const n of IDS) { const f = figs[n]; f.count = dn[n]; f.instanceMatrix.needsUpdate = true; f.instanceColor.needsUpdate = true; } balMesh.count = bc; balMesh.instanceMatrix.needsUpdate = true;
  for (const k in active) { if (active[k].hot) for (const b of bySite[k]) if (b.bal && !b.dead) { b.cd -= dt; if (b.cd <= 0 && Math.hypot(D.pos.x - b.x, D.pos.y - b.y, D.pos.z - b.z) < WEAP.bal.r) { b.cd = WEAP.bal.cd * rnd(.8, 1.3); shoot(b.x, b.y + 25, b.z, WEAP.bal, b.n); } } }
  for (const k in active) for (const b of bySite[k]) if (b.burn > 0) { b.burn -= dt; if (!b.dead) { b.hp -= dt * 3; if (b.hp <= 0) killBuilding(b); } if (Math.random() < dt * 5) puff(b.x + rnd(-b.r, b.r) * .7, b.y + (b.dead ? 1 : b.h * .6), b.z + rnd(-b.r, b.r) * .7, rnd(-1, 1), rnd(5, 10), rnd(-1, 1), rnd(3, 6), rnd(1.4, 2.8), Math.random() < .5 ? 0 : 1, 2.2); }
}
// ---- armies ----------------------------------------------------------------------
function stepArmies(dt) {
  if (mode !== 'play') return;
  stepColumns(dt); stepBattle(dt);
  stepRaids(dt);
  const M = S.march; if (M && M.on) { const d = Math.hypot(D.pos.x - LAIR.x, D.pos.z - LAIR.z); if (!M.live) { M.live = 1; M.snap ||= JSON.stringify({ ...S, march: { day: S.day + 2, who: M.who } }); M.n0 = 0; const k = S.flags.falseMap ? .7 : 1; M.who.forEach((n, j) => { const ar = armyFor(n, 1), c = Math.round((ar ? ar.men * .36 : 16 + nat(n).might * .34) * k); if (ar) dropArmy(ar); const seen_ = 0, a0 = j / M.who.length * 6.283 + .4; for (let i = 0; i < c + 2; i++) { const a = a0 + rnd(-.55, .55), r = rnd(85, 175); addUnit(n, LAIR.x + Math.cos(a) * r, LAIR.z + Math.sin(a) * r, 'march', i >= c ? { bal: 1 } : { hp: 2, arch: i % 5 < 2 }); M.n0++; } }); sfx('horn'); }
    M.left = U.reduce((c, u) => c + (u.ctx === 'march' ? 1 : 0), 0); if (d > 330) { M.loot = (M.loot || 0) + dt; if (M.loot > 6) { M.loot = 0; gold(-S.gold * .06 - 5); } } if (M.left < M.n0 * .2) endMarch(true); }
}
function hostLeft() { for (let i = U.length; i--;) if (U[i].ctx === 'march') U.splice(i, 1); }
function endMarch(won) { for (let i = U.length; i--;) if (U[i].ctx === 'march') U.splice(i, 1); shots.length = 0; if (won) { marchWon(); save(); } else finish('death'); }
// ---- riders, banners, errands -----------------------------------------------------
const paths = {}; const pathFor = c => { const k = c.path.join(); if (!paths[k]) { const p = pathPoints(c.path); let L = 0; const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); paths[k] = { p, cum, L }; } return paths[k]; };
function courierPos(c, o = {}) { const { p, cum, L } = pathFor(c), d = c.t * L; let lo = 0, hi = cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m; else hi = m; } const f = (d - cum[lo]) / Math.max(.01, cum[hi] - cum[lo]); o.x = lerp(p[lo][0], p[hi][0], f); o.z = lerp(p[lo][1], p[hi][1], f); o.yaw = Math.atan2(p[hi][0] - p[lo][0], p[hi][1] - p[lo][1]); o.y = Math.max(floorAt(o.x, o.z), 1.4) + .4; return o; }
function stepRiders(dt, time) {
  for (let i = S.couriers.length; i--;) { const c = S.couriers[i]; if (!c.held) c.t += 17 * dt / pathFor(c).L; if (c.t >= 1) { S.couriers.splice(i, 1); deliver(c); } }
  riderPool.forEach((m, i) => { const c = S.couriers[i]; m.visible = !!c && !c.held; if (!m.visible) return; courierPos(c, c.pos ||= {}); m.position.set(c.pos.x, c.pos.y + Math.abs(Math.sin(time * 9 + i)) * .5, c.pos.z); m.rotation.set(Math.sin(time * 9 + i) * .07, c.pos.yaw, 0); const near = Math.hypot(D.pos.x - c.pos.x, D.pos.z - c.pos.z); if (near < 40 && !D.ground && Math.random() < .1) puff(c.pos.x, c.pos.y + .5, c.pos.z, 0, 2, 0, 2, .7, 3); });
  for (const k in banners) banners[k].visible = !!S.sites[k].banner;
  for (const id in S.obj) { const o = OBJ[id]; if (o.sp && !spMeshes[id]) spawnSpecial(id); } for (const id in spMeshes) if (!S.obj[id] || (S.carry && S.carry.id === id)) { scene.remove(spMeshes[id]); delete spMeshes[id]; }
  if (S.carry && !carryMesh) { carryMesh = S.carry.k === 'man' ? new T3.Mesh(figs[S.carry.n].geometry, new T3.MeshLambertMaterial({ vertexColors: true })) : S.carry.k === 'beast' ? new T3.Mesh(beastIM[geoOf(S.carry.beast)].geometry, new T3.MeshLambertMaterial({ vertexColors: true, color: BEAST[S.carry.beast].c })) : S.carry.k === 'banner' ? banners[Object.keys(SITES).find(k => SITES[k].n === S.carry.n)].children[0].clone() : new T3.Mesh(specialGeo(OBJ[S.carry.id].sp), new T3.MeshLambertMaterial({ vertexColors: true })); scene.add(carryMesh); } if (!S.carry && carryMesh) { scene.remove(carryMesh); carryMesh = null; }
  if (carryMesh) { local(0, -6.4, 2, carryMesh.position); if (S.carry.k === 'banner') { carryMesh.rotation.set(1.3, D.yaw, .2, 'YXZ'); local(0, -5, -5, carryMesh.position); } else carryMesh.rotation.y = D.yaw + Math.sin(time * 3) * .2; }
}
function specialGeo(sp) { const q = SPECIAL[sp]; return q.kind === 'barn' ? kit([[box(13, 7, 18), '#a3402f'], [gable(16, 7, 20), '#6b4a34', 0, 7], [box(5, 5.6, .5), '#f0dcb0', 0, 0, 9]]) : q.kind === 'tree' ? kit([[cyl(3, 6, 22, 7), '#cfc6ae'], [ico(13, 1), '#ffd6e4', 0, 28], [ico(8, 1), '#ffb8d0', 10, 24, 2], [ico(8, 1), '#ffe8ee', -9, 23, -3]]) : q.kind === 'altar' ? kit([[cyl(8, 10, 3, 6), '#7f4340'], [cyl(5, 6.5, 4, 6), '#5a2347', 0, 3], [cyl(4.4, 3, 1.5, 6), '#2a1a22', 0, 7]]) : q.kind === 'chest' ? kit([[box(4.4, 2.6, 3), '#7a4a2c'], [box(4.6, .5, 3.2), '#e0a530', 0, 1.6], [cyl(1.6, 1.6, 4.4, 8).translate(0, -2.2, 0), '#8a5634', 0, 2.6, 0, 0, 0, 1.57]]) : kit([[cyl(.6, 1.2, 2.6, 6), q.c], [ico(.75), '#e2b08c', 0, 3.4], [cone(.8, .6, 6), '#f0c24a', 0, 3.9], [box(3, .5, .5), q.c, 0, 2.2]]); }
function spawnSpecial(id) { if (S.carry && S.carry.id === id) return; const q = SPECIAL[OBJ[id].sp], s = SITES[q.site], m = new T3.Mesh(specialGeo(OBJ[id].sp), new T3.MeshLambertMaterial({ vertexColors: true })); m.position.set(s.x + q.dx, floorAt(s.x + q.dx, s.z + q.dz) - .2, s.z + q.dz); if (q.kind === 'person' || q.kind === 'chest') m.scale.setScalar(1.6); m.castShadow = true; scene.add(m); spMeshes[id] = m; }
function grabbable() {
  let best = 24, out = null; const t = (x, y, z, o, b = 0) => { const d = Math.hypot(D.pos.x - x, (D.pos.y - 5 - y) * .8, D.pos.z - z) - b; if (d < best) { best = d; out = o; } };
  for (const c of S.couriers) if (c.pos) t(c.pos.x, c.pos.y, c.pos.z, { c, label: 'Snatch the rider' }, 10); for (const id in spMeshes) if (OBJ[id].type === 'carry') t(spMeshes[id].position.x, spMeshes[id].position.y, spMeshes[id].position.z, { id, label: `Take ${SPECIAL[OBJ[id].sp].name.replace(/^The /, 'the ')}` }, 8);
  for (const k in banners) if (S.sites[k].banner) t(banners[k].position.x, banners[k].position.y, banners[k].position.z, { k, label: 'Steal the banner' }); return out;
}
function dropSpot() { // what would happen if you let go here
  if (!S.carry) return null; const near = r => Object.keys(SITES).find(k => Math.hypot(D.pos.x - SITES[k].x, D.pos.z - SITES[k].z) < r), k = near(125);
  if (S.carry.k === 'beast') return k ? { k, give: 1, label: `Give to ${SITES[k].name}` } : { label: `Eat the ${BEAST[S.carry.beast].name}` };
  if (S.carry.k === 'banner') return k && S.sites[k].blame === 'none' && SITES[k].n !== S.carry.n ? { k, label: `Blame ${N[S.carry.n].name}` } : { label: 'Drop the banner' };
  const home = Math.hypot(D.pos.x - LAIR.x, D.pos.z - LAIR.z) < 95; if (S.carry.k === 'man') return manSpot(k, home); const to = OBJ[S.carry.id].to; if (to === 'foreign') return k && SITES[k].n !== 'kob' ? { k, label: `Set down in ${SITES[k].name}` } : { label: 'Let go' }; if (home && to.lair) return { k: 'lair', label: 'Leave in the hoard' }; return k && to[k] ? { k, label: `Hand over in ${SITES[k].name}` } : { label: 'Let go' };
}
function claw() {
  if (S.carry) { const d = dropSpot(), c = S.carry; S.carry = null; sfx('thud'); if (c.k === 'beast') { if (d.give) { S.carry = c; giveBeast(d.k); S.carry = null; } else { feed(BEAST[c.beast].food); for (let i = 0; i < 8; i++) puff(D.mouth.x, D.mouth.y, D.mouth.z, rnd(-5, 5), rnd(1, 6), rnd(-5, 5), 1.2, .6, 3); } } else if (c.k === 'man') dropMan(d, c); else if (c.k === 'banner') { if (d.k) plantBanner(d.k, c.n); else say('You let the banner fall. A cow is now flying the colours of a foreign power.', 'nib'); } else if (d.k) objDone(c.id, d.k); else say(`You let go, gently. ${SPECIAL[OBJ[c.id].sp].name} will turn up back where you found it.`, 'nib'); save(); return; }
  if (sw.on) return swoopPress('claw'); const g = grabbable(); if (!g && lock) return startSwoop(); if (!g) { say(pick(['Nothing to swoop on. Look at something worth eating.', 'Your claws close on air. Point yourself at a beast, a wagon or a rider.']), 'nib', 'hint'); return; } sfx('thud');
  if (g.f) { g.f(); return; } if (g.c) { g.c.held = 1; talk(courierNode(g.c)); } else if (g.k) takeBanner(g.k); else takeSpecial(g.id);
}
function takeBanner(k) { const g = { k }; { S.sites[g.k].banner = 0; S.carry = { k: 'banner', n: SITES[g.k].n }; say(`${N[SITES[g.k].n].name}’s banner. Drop it in ashes that aren’t theirs, where nobody lived to argue.`, 'nib', 'lie'); }
}
function takeSpecial(id) { if (id === 'n_cage') return rescueNib(); const g = { id }; { S.carry = { k: 'sp', id: g.id }; const q = SPECIAL[OBJ[g.id].sp]; if (q.kind !== 'person' || SITES[q.site].n !== 'kob') provoke(q.site); }
}
let roarAt = -99;
function roar() { if (now - roarAt < 7) return false; roarAt = now; D.jaw = 1.4; shake = .8; sfx('roar'); const R = has('voice') ? 165 : 95; for (const u of U) if (Math.hypot(u.x - D.pos.x, u.z - D.pos.z) < R && !u.bal) u.flee = rnd(4, has('voice') ? 11 : 7); raidRoar(R); for (const k in active) if (Math.hypot(SITES[k].x - D.pos.x, SITES[k].z - D.pos.z) < R + 50 && S.sites[k].roar !== S.day) { S.sites[k].roar = S.day; shift(SITES[k].n, { dread: has('voice') ? 5 : 2.5, hate: 1 }); S.idle = 0; } for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; puff(D.mouth.x, D.mouth.y, D.mouth.z, Math.cos(a) * 40, rnd(-3, 3), Math.sin(a) * 40, 1.1, .6, 3, 1); } return true; }
