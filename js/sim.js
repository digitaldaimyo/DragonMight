// The politics. Pure state and rules, no graphics, so it can be tested on its own.
let S = null;
let onSay = () => {}, onEnd = () => {};
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const others = n => IDS.filter(i => i !== n);

function newState(name, hue) {
  const s = { v: 1, name: name || 'Vermathrax', hue: hue || 0, day: 1, clock: 0.3, gold: 0, hoardPeak: 0, hp: 1000, perks: [], na: {}, rel: { ...BASE_REL },
    wars: [], couriers: [], cid: 1, log: [], flags: {}, done: {}, obj: {}, letters: [], armies: [], raids: [], captives: [], carry: null, sites: {}, lies: 0,
    battle: null, moot: null, march: null, stage: 0, temples: [], ended: [], kills: 0, omens: {}, idle: 0, spied: {}, track: null, seenHelp: {}, food: 70, stock: {}, ashes: {} };
  for (const i of IDS) { const n = N[i]; s.na[i] = { dread: n.dread, hate: 5, trust: n.trust, belief: n.belief, might: n.might, wealth: n.wealth, tribute: 0, pact: 0, pledge: 0, puppet: 0, broken: 0, last: 0, larder: 70, eaten: 0, feed: 0 }; }
  for (const k in SITES) s.sites[k] = { dead: [], burned: 0, seen: 0, blame: null, banner: 1 };
  return s;
}
const nat = i => S.na[i];
const has = p => S.perks.includes(p) && !(S.dim && S.dim.p === p);
const rel = (a, b) => S.rel[relKey(a, b)];
function shift(n, o) { const a = nat(n); for (const k in o) a[k] = clamp(a[k] + o[k]); }
function shiftAll(o, except = []) { for (const i of IDS) if (!except.includes(i)) shift(i, o); }
function changeRel(a, b, d) { const k = relKey(a, b); S.rel[k] = clamp(S.rel[k] + d, -100, 100); }
const the = t => t.replace(/(^|[^.!?”“:\s] ?|, |[a-z’] )The (Gutterfen|Underscale)/g, (m, p, n, i) => i === 0 && p === '' ? m : p + 'the ' + n);
function say(text, who = 'nib', kind = '') { text = the(text); S.log.unshift({ d: S.day, t: text, who, kind }); if (S.log.length > 90) S.log.length = 90; onSay(text, who, kind); }
function gold(g) { S.gold = Math.max(0, Math.round(S.gold + g)); S.hoardPeak = Math.max(S.hoardPeak, S.gold); if (S.dim && S.gold >= S.dim.need) { S.dim = null; say('There! The hoard’s back where it was, and so are you.', 'nib', 'gold'); } }

const atWar = (a, b) => S.wars.find(w => (w.a === a && (!b || w.b === b)) || (w.b === a && (!b || w.a === b)));
const avgBelief = () => IDS.reduce((s, i) => s + nat(i).belief, 0) / 5;
const alive = i => !nat(i).broken;
function mood(i) {
  const a = nat(i);
  if (a.puppet) return 'puppet';
  if (a.belief > 55) return 'bold';
  if (a.hate > 50 && a.hate > a.dread - 10) return 'hate';
  if (a.dread > 55 && i !== 'kob') return 'afraid';
  if (a.trust > 45) return 'warm';
  return a.dread > 62 ? 'afraid' : 'plain';
}
const MOODWORD = { puppet: 'Yours', bold: 'Unafraid', hate: 'Hates you', afraid: 'Terrified', warm: 'Friendly', plain: 'Neutral' };
const relWord = r => r < -70 ? 'at each other’s throats' : r < -40 ? 'bitter rivals' : r < -12 ? 'cold' : r < 15 ? 'indifferent' : r < 45 ? 'cordial' : 'close friends';

// ---- demands and lies -------------------------------------------------------
function tributeScore(i) { const a = nat(i); return a.dread + (100 - a.might) * .3 + a.puppet * 60 - a.hate * .22 - a.belief * .6; }
function demandTribute(i) {
  const a = nat(i);
  if (tributeScore(i) > 40) { a.tribute = 1; a.hate = clamp(a.hate + 6); a.dread = clamp(a.dread + 3); others(i).forEach(o => shift(o, { dread: 3 })); S.flags.firstTribute = 1; return true; }
  a.belief = clamp(a.belief + 3); a.dread = clamp(a.dread - 2); return false;
}
const tributeOf = i => Math.round((12 + nat(i).wealth * .62) * (nat(i).broken ? .3 : 1) * (nat(i).puppet ? 1.4 : 1));
// Tell nation i a lie about nation x. proof 0..1
function lieChance(i, x, proof = 0) { const a = nat(i); return clamp(38 + a.trust * .4 - rel(i, x) * .35 - S.lies * 4 + proof * 55 + (has('tongue') ? 22 : 0) + (S.flags.spymaster ? 8 : 0), 5, 96); }
function tellLie(i, x, proof = 0) {
  const ok = rnd(100) < lieChance(i, x, proof);
  if (ok) { changeRel(i, x, -(proof ? 38 : 22)); shift(i, { trust: 3, belief: -8 }); shift(x, { belief: -4 }); }
  else { S.lies++; shift(i, { trust: -12, belief: 5 }); if (rel(i, x) > -30) { changeRel(i, x, 8); shift(x, { trust: -8, belief: 4 }); } }
  return ok;
}
function incite(i, x) {
  const c = 20 + nat(i).trust * .35 + nat(i).dread * .25 - rel(i, x) * .5 + (nat(i).puppet ? 60 : 0) + (nat(i).might - nat(x).might) * .4;
  if (rnd(100) < c) { startWar(i, x); shift(i, { trust: 2 }); return true; }
  shift(i, { trust: -4 }); return false;
}

// ---- war --------------------------------------------------------------------
function startWar(a, b) {
  if (atWar(a) || atWar(b) || !alive(a) || !alive(b)) return false;
  S.wars.push({ a, b, next: S.day + 2, fought: 0, score: 0 });
  changeRel(a, b, -25); shift(a, { belief: -8 }); shift(b, { belief: -8 });
  say(`War. ${N[a].name} marches on ${N[b].name}. Their armies will be on the road by tomorrow.`, 'nib', 'war'); return true;
}
function endWar(w, why) {
  S.wars = S.wars.filter(x => x !== w); if (S.battle && S.battle.a === w.a && S.battle.b === w.b) S.battle = null;
  nat(w.a).pledge = nat(w.b).pledge = 0; if (why) say(why, 'nib', 'war');
}
function fieldOf(a, b) { if (typeof meeting === 'function' && typeof roadLines !== 'undefined' && roadLines.length) return meeting(a, b); const p = SITES[N[a].cap], q = SITES[N[b].cap]; return { x: p.x * .5 + q.x * .5 + 40, z: p.z * .5 + q.z * .5 + 60 }; }
const burnt = w => { const k = (n, f) => { const a = (S.armies || []).find(a => a.n === n && a.foe === f && a.st !== 'home'); return a ? a.burn : 0; }; return { ka: k(w.a, w.b), kb: k(w.b, w.a) }; };
function openBattle(w) { const f = fieldOf(w.a, w.b); S.battle = { a: w.a, b: w.b, x: f.x, z: f.z, left: 170, ...burnt(w), seen: 0, live: 0 };
  say(`${cap(N[w.a].folk)} and ${N[w.b].folk} have taken the field. It will take them a good while to finish, with you or without you.`, 'nib', 'war'); }
const cap = s => s[0].toUpperCase() + s.slice(1);
// ka, kb: how many of a's and b's soldiers the dragon burned. share: live result -1..1 (b wins..a wins) or undefined
function resolveBattle(share) {
  const B = S.battle; if (!B) return; S.battle = null;
  const w = atWar(B.a, B.b); if (!w) return;
  const A = nat(B.a), D = nat(B.b);
  if (share === undefined) share = (A.might - D.might) / 60 + rnd(-.5, .5);
  const win = share >= 0 ? B.a : B.b, lose = win === B.a ? B.b : B.a, W = nat(win), L = nat(lose);
  const kWin = win === B.a ? B.ka : B.kb, kLose = win === B.a ? B.kb : B.ka, you = B.ka + B.kb;
  L.might = clamp(L.might - 24); W.might = clamp(W.might - 9); L.wealth = clamp(L.wealth - 10); W.wealth = clamp(W.wealth + 6);
  w.fought++; w.score += win === w.a ? 1 : -1; w.next = S.day + 3;
  let t = `${N[win].name} won the field against ${N[lose].name}.`;
  if (you >= 4) {
    if (kLose > kWin * 2) { shift(win, { trust: 12, dread: 6 }); shift(lose, { hate: 16, dread: 10 }); t += ' Everyone knows whose fire decided it.';
      const friend = others(lose).filter(o => o !== win && alive(o)).sort((p, q) => rel(lose, q) - rel(lose, p))[0];
      if (friend) { shift(friend, { belief: 7 }); changeRel(lose, friend, 14); t += ` The survivors fled to ${N[friend].name}, and they talk about how you fight.`; } }
    else if (kWin > kLose * 2) { shift(win, { hate: 14, belief: 9 }); shift(lose, { trust: 6 }); t += ' They beat an army and a dragon that day. They will not stop saying so.'; }
    else { shift(win, { hate: 12, dread: 9 }); shift(lose, { hate: 12, dread: 9 }); changeRel(win, lose, 16); t += ' You burned both sides alike, and for one night the two camps shared their water.'; }
    for (const [i, k] of [[B.a, B.ka], [B.b, B.kb]]) if (nat(i).pledge && k > 5) { shift(i, { trust: -40, hate: 22, belief: 6 }); others(i).forEach(o => shift(o, { trust: -5 })); t += ` You had promised ${N[i].name} your help.`; nat(i).pledge = 0; }
  } else for (const i of [B.a, B.b]) if (nat(i).pledge) { shift(i, { trust: -18, belief: 6 }); nat(i).pledge = 0; t += ` ${N[i].name} looked for you in the sky. You had promised.`; }
  if (L.might < 22) { shift(win, { belief: 8 }); t += ` With ${N[lose].name} on its knees, ${N[win].name} has nobody left to fear but you.`; }
  say(t, 'nib', 'war');
  if (w.fought >= 3 || L.might < 18) { changeRel(w.a, w.b, 22); endWar(w, `${N[lose].name} sued for peace. The war is done.`); }
}

// ---- burning ----------------------------------------------------------------
function burnedBuilding(site) {
  const i = SITES[site].n, st = S.sites[site]; st.burned++; st.last = S.day;
  shift(i, { might: -.5, wealth: -.9 }); S.idle = 0;
}
// Called when the dragon leaves a place it burned. frac: share destroyed, escaped: survivors who saw.
function leaveBurned(site, frac, escaped) {
  const i = SITES[site].n, st = S.sites[site], P = SITES[site]; if (typeof raidActed === 'function') raidActed(i);
  if (nat(i).pact) { nat(i).pact = 0; shift(i, { trust: -35, hate: 15 }); }
  if (escaped > 0) {
    st.seen = 1; st.blame = null;
    shift(i, { dread: 6 + frac * 22, hate: 5 + frac * 20, trust: -14, belief: -5 });
    others(i).forEach(o => shift(o, { dread: 2 + frac * 6, hate: rel(i, o) > 10 ? 6 : 1 }));
    say(frac > .85 ? `${P.name} is gone. The survivors are telling everyone who did it.` : `${P.name} burned, and they saw your wings against the smoke.`, 'nib', 'fire');
  } else {
    st.seen = 0; st.blame = 'none'; st.blameDay = S.day; shift(i, { dread: 3 });
    say(`Not one runner got away from ${P.name}. Those ashes will tell any story you give them. A stolen banner, say.`, 'nib', 'fire');
  }
  if (P.cap && frac > .8 && !nat(i).broken) { const a = nat(i); a.broken = 1; a.might = Math.min(a.might, 12); a.dread = 95; a.puppet = 0; a.tribute = 1;
    const w = atWar(i); if (w) endWar(w); S.battle = null;
    others(i).forEach(o => { shift(o, { belief: 8, dread: 12, hate: 10 }); others(o).forEach(p => p !== i && changeRel(o, p, 3)); });
    say(`${P.name} has fallen. ${N[i].name} is broken and will pay you whatever is left. Four other rulers have just stopped sleeping.`, 'nib', 'fire'); }
}
function plantBanner(site, who) {
  const i = SITES[site].n, st = S.sites[site];
  if (who === i) return 'own';
  const c = 70 + (has('tongue') ? 18 : 0) + (S.flags.spymaster ? 8 : 0) - S.lies * 5 - rel(i, who) * .25;
  st.blame = who;
  if (rnd(100) < c) { changeRel(i, who, -46); shift(i, { belief: -10, trust: 4 }); shift(who, { belief: -5 });
    say(`They found the banner at ${SITES[site].name}. ${N[i].name} is cursing ${N[who].name} by name.`, 'nib', 'lie');
    if (rel(i, who) < -60) startWar(i, who); return 'ok'; }
  S.lies++; changeRel(i, who, 14); shift(i, { hate: 18, belief: 8, trust: -20 }); shift(who, { hate: 12, belief: 8, trust: -20 });
  say(`Someone at ${SITES[site].name} noticed the banner wasn’t burned, though the pole’s ground was. ${N[i].name} and ${N[who].name} are comparing notes about you.`, 'nib', 'omen'); return 'caught';
}
function bled(by, frac) { // seen wounded
  const i = by || 'hum'; shift(i, { belief: 7, dread: -5 }); if (i === 'kob') shift('kob', { trust: -8 }); else shift('kob', { belief: 2 });
  say(frac < .3 ? 'They saw your blood fall. It sets fire to the grass, and they have started collecting it.' : `You’re bleeding, and ${N[i].folk} are pointing at it.`, 'nib', 'omen');
}
function fallen(by) { // beaten outside the last battle
  shiftAll({ belief: 14, dread: -16 }); if (by) shift(by, { belief: 10 });
  const lost = Math.round(S.gold * .25); gold(-lost); S.hp = 450; for (let k = 0; k < 3; k++) nextDay(true);
  S.carry = null; say(`I dragged you home by the tail. It took three days, and ${lost} gold walked off while we were busy. Everyone heard you fall.`, 'nib', 'omen');
}

// ---- letters ----------------------------------------------------------------
const LETTER = {
  trade: { name: 'a trade letter', f: (a, b) => `“${N[a].name} proposes salt for iron at last year’s price, and hopes the old unpleasantness may be forgotten.”` },
  ally: { name: 'an offer of alliance', f: (a, b) => `“Our enemies are your enemies. Let us stop pretending otherwise. ${N[a].name} will stand with you.”` },
  insult: { name: 'an insult, formally sealed', f: (a, b) => `“${N[a].name} acknowledges your complaint and has used it to light the kitchen fire.”` },
  plot: { name: 'a war plan', f: (a, b, x) => `“When the harvest is in, we take ${N[x].name}. Stay out of it and the border villages are yours.”` },
  plea: { name: 'a letter about you', f: (a, b) => `“It bleeds. My people have seen it. One nation cannot do this, nor two. Ask yourself what five could do. Burn this letter.”` },
};
function sendCourier() {
  const live = IDS.filter(alive); if (live.length < 2 || S.couriers.length > 4) return;
  let a = pick(live), b = pick(live.filter(x => x !== a)); const r = rel(a, b); let type;
  const believer = live.filter(i => nat(i).belief > 40 && !nat(i).puppet).sort((x, y) => nat(y).belief - nat(x).belief)[0];
  if (believer && rnd() < .35) { a = believer; b = live.filter(x => x !== a && !atWar(a, x)).sort((x, y) => nat(x).belief - nat(y).belief)[0]; if (!b) return; type = 'plea'; }
  else if (atWar(a, b)) return; else if (r > 22 && rnd() < .5) type = 'ally'; else if (r < -25 && rnd() < .5) type = 'insult';
  else if (rnd() < .3) type = 'plot'; else type = 'trade';
  let x = null; if (type === 'plot') { const c = live.filter(q => q !== a && q !== b); if (!c.length) return; x = c.sort((p, q) => rel(a, p) - rel(a, q))[0]; }
  S.couriers.push({ id: S.cid++, a, b, x, type, t: 0, path: route(N[a].cap, N[b].cap) });
}
function deliver(c) {
  const { a, b, type } = c;
  if (c.forged) { const ch = 78 + (has('tongue') ? 18 : 0) - S.lies * 5;
    if (rnd(100) < ch) { changeRel(a, b, -30); shift(b, { belief: -3 }); say(`Your letter reached ${N[b].name}. The reply was one word, and it wasn’t polite.`, 'nib', 'lie'); if (rel(a, b) < -75) startWar(b, a); }
    else { S.lies++; changeRel(a, b, 6); shift(a, { belief: 6, trust: -8 }); shift(b, { belief: 6, trust: -8 }); say(`${N[b].name} says no scribe in ${N[a].name} would spell it that way. They’re asking who would.`, 'nib', 'omen'); }
    return; }
  if (type === 'trade') { changeRel(a, b, 7); shift(a, { wealth: 3 }); shift(b, { wealth: 3 }); }
  if (type === 'ally') changeRel(a, b, 18);
  if (type === 'insult') changeRel(a, b, -12);
  if (type === 'plot') changeRel(a, b, 6);
  if (type === 'plea') { shift(b, { belief: 6 }); changeRel(a, b, 7); }
}

// ---- time -------------------------------------------------------------------
function nextDay(quiet) {
  S.day++; S.idle++; if (S.day % 6 === 0 && S.lies > 0) S.lies--;
  for (const c of S.couriers.slice()) if (quiet) { deliver(c); S.couriers = S.couriers.filter(k => k !== c); }
  const grief = IDS.filter(i => nat(i).hate > 52 && alive(i)), peace = !S.wars.length;
  for (const i of IDS) {
    const a = nat(i);
    a.wealth = clamp(a.wealth + (a.broken ? .3 : .9)); a.might = clamp(a.might + (a.broken ? .25 : atWar(i) ? .4 : 1), 0, 92);
    a.dread = clamp(a.dread - (a.tribute ? .45 : .8) * (i === 'kob' ? .4 : 1)); a.hate = clamp(a.hate - .35 + (a.tribute ? .22 : 0));
    if (a.pact) { a.trust = clamp(a.trust + .35); a.hate = clamp(a.hate - .3); }
    let b = (i === 'elf' ? .1 : 0) + (peace ? .22 : -.1) + (S.idle > 4 ? .3 : 0) + (grief.length >= 3 && grief.includes(i) ? .8 : 0);
    if (a.dread > 65) b -= .4; if (a.trust > 60) b -= .45; if (a.puppet) b -= .8; if (atWar(i)) b -= .7; if (S.temples.includes(i)) b -= .35;
    for (const o of others(i)) if (rel(i, o) > 12 && nat(o).belief > a.belief) b += (nat(o).belief - a.belief) * .03;
    a.belief = clamp(a.belief + b);
    if (a.tribute && a.belief > 62 && !a.puppet && !a.broken) { a.tribute = 0; say(`${N[i].name} has stopped paying. They sent an empty chest, very politely wrapped.`, 'nib', 'omen'); }
  }
  if (typeof larders === 'function') larders();
  if (grief.length >= 3) for (const a of grief) for (const b of grief) if (a < b) changeRel(a, b, 1.3);
  for (const k in S.rel) S.rel[k] += Math.sign(BASE_REL[k] - S.rel[k]) * .35;
  for (const k in S.rel) { const [a, b] = k.split('-'); if (S.rel[k] < -72 && !atWar(a) && !atWar(b) && rnd() < .2 && S.day > 4) startWar(a, b); }
  if (typeof raidDay === 'function') raidDay(); if (S.day % 5 === 0 && S.flags.wren) { const i = pick(IDS.filter(alive)), g = Math.round(20 + nat(i).wealth * .5); gold(g); shift(i, { wealth: -3 }); say(`${g} gold on the doorstep, in a boot. The note says “From a friend of a friend of ${N[i].name}.”`, 'nib', 'gold'); }
  if (S.day % 5 === 0) { let g = 0, who = []; for (const i of IDS) if (nat(i).tribute) { g += tributeOf(i); who.push(N[i].name); }
    if (g) { gold(g); say(`Tribute day. ${g} gold from ${list(who)}. I counted it twice, with my feet in it.`, 'nib', 'gold'); } }
  for (const k in S.sites) { const s = S.sites[k]; s.banner = 1; if (s.blame === 'none' && S.day - (s.blameDay || 0) > 2) { s.blame = null; const i = SITES[k].n; shift(i, { belief: 3, hate: 6 }); }
    if (s.dead.length && S.day - (s.last || 0) > 2 && !(SITES[k].cap && nat(SITES[k].n).broken)) s.dead.splice(0, 2); s.burned = s.dead.length; }
  const real = typeof muster === 'function' && !quiet; if (typeof muster === 'function' && quiet) S.armies = [];
  for (const w of S.wars.slice()) if (real) { if (w.next - 1 <= S.day) muster(w); } else if (!S.battle && w.next <= S.day) { openBattle(w); if (quiet) resolveBattle(); }
  if (real && S.march && !S.march.on && S.march.day - S.day <= 2) musterHost();
  if (!quiet) { sendCourier(); if (rnd() < .6) sendCourier(); } else sendCourier();
  S.hp = Math.min(maxHp(), S.hp + 90);
  coalition(quiet); omens();
}
const maxHp = () => 1000 + Math.floor(S.hoardPeak / 600) * 60;
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five'];
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

const members = () => IDS.filter(i => alive(i) && !nat(i).puppet && nat(i).belief > 48 && nat(i).trust < 80);
function coalition(quiet) {
  if (S.march) { if (S.march.day <= S.day && !S.march.on) { const slow = (S.armies || []).some(a => a.host && a.st === 'march' && S.march.who.includes(a.n)); if (slow && !quiet && S.day < S.march.day + 2) return; S.march.who = S.march.who.filter(i => alive(i) && !nat(i).puppet && !(atWar(i) && S.march.who.includes(otherOf(atWar(i), i))));
      if (S.march.who.length < 3) { say(`The host that was coming for you has fallen apart on the road. Only ${S.march.who.length ? list(S.march.who.map(i => N[i].name)) : 'nobody'} turned up.`, 'nib', 'war'); shiftAll({ belief: -22 }); S.march = null; }
      else { S.march.on = 1; say('They’re HERE. They’re on the mountain. Come home. Come home NOW.', 'nib', 'omen'); } }
    else if (S.march.on && S.day > S.march.day + 1) { const g = S.gold; gold(-g); S.march = null; S.flags.nextMoot = S.day + 9; shiftAll({ dread: -26, belief: 6 }); say(`You never came. They camped in our mountain for two nights, took ${g} gold, and went home singing. They’ll be back, and now they know the way.`, 'nib', 'omen'); if (typeof hostLeft === 'function') hostLeft(); } return; }
  if (S.moot) { if (S.day > S.moot.day + 2) { const who = members(); S.moot = null; if (who.length >= 3) { S.march = { day: S.day + 5, who }; say(`The meeting at the Old Stones is over, and they have shaken hands on it. ${list(who.map(i => N[i].name))} will march on this mountain in five days.`, 'nib', 'omen'); } else say('The meeting at the Old Stones broke up in shouting. I’ve never heard anything so lovely.', 'nib', ''); }
    return; }
  if (members().length >= 3 && avgBelief() > 44 && S.day > (S.flags.nextMoot || 14)) { S.moot = { day: S.day + 2 }; S.flags.nextMoot = S.day + 22; S.flags.mootSeen = 1;
    say(`White riders on every road. ${list(members().map(i => N[i].name))} will meet at the Old Stones in two days. I think it’s about you. Be there, or make sure they aren’t.`, 'nib', 'omen'); }
}
const otherOf = (w, i) => w.a === i ? w.b : w.a;
function omens() {
  const once = (k, t, on) => { if (on && !S.omens[k]) { S.omens[k] = S.day; say(t, 'nib', 'omen'); } if (!on && S.omens[k] && S.day - S.omens[k] > 12) delete S.omens[k]; };
  const b = i => nat(i).belief;
  once('song', 'They’ve changed the song at the Highcourt inns. It used to end when the dragon came. Now there’s another verse.', b('hum') > 34);
  once('forge', 'Karn Dol’s forges ran all night. I asked a dwarf what they were making. He said “doors.” Nobody needs that many doors.', b('dwf') > 34);
  once('trees', 'The elves have cleared a hill of trees. Elves. They want to see the sky from it.', b('elf') > 40);
  once('odds', 'The goblins are taking bets on you. The odds got worse this week.', b('gob') > 34);
  once('quiet', 'Some of the warren didn’t sing this morning. They said their throats hurt. All of them at once.', b('kob') > 28);
  for (const [a, c, p] of [['dwf', 'elf', 'I saw a dwarf and an elf share a bench today. They hated it. They stayed.'], ['hum', 'gob', 'A goblin walked into Highcourt by the front gate, and somebody held it open.']]) once('p' + a + c, p, rel(a, c) > 5 && b(a) > 30);
}
function marchWon() {
  const who = S.march.who; S.march = null; shiftAll({ belief: -45, dread: 30 }); who.forEach(i => shift(i, { might: -45, hate: 20 })); S.flags.marchWon = 1;
  for (const a of who) for (const b of who) if (a < b) changeRel(a, b, -25);
  say(`They came with ${WORDS[who.length]} banners and left with none. Each of them is blaming the others, and I’ve never been so proud.`, 'nib', 'war');
}
// ---- endings ----------------------------------------------------------------
const puppets = () => IDS.filter(i => nat(i).puppet);
const ENDINGS = {
  hoard: { name: 'The Golden Sleep', hint: 'Gather a hoard of 5,000 gold.', ok: () => S.gold >= 5000, prog: () => `${Math.min(S.gold, 5000)} of 5,000 gold`,
    text: 'You close the mountain from the inside. Five nations bring the tribute as far as the door, out of habit, and then out of custom, and in the end it is a festival and nobody remembers what it was for. You sleep on all of it. It is warm. It is enough.' },
  ash: { name: 'The Crown of Ash', hint: 'Break all five nations by burning their capitals.', ok: () => IDS.every(i => nat(i).broken), prog: () => `${IDS.filter(i => nat(i).broken).length} of 5 nations broken`,
    text: 'There is nobody left who could stand against you, together or apart. There is nobody left to bring tribute, either, or to sing, or to be afraid. Nib asks what happens now. You realise you had never needed to think about that.' },
  hand: { name: 'The Hidden Hand', hint: 'Put a ruler you own on three thrones.', ok: () => puppets().length >= 3, prog: () => `${puppets().length} of 3 thrones`,
    text: 'Historians call it the Long Peace and give the credit to three wise rulers. They note, as a curiosity, that all three wrote their finest laws at night, in the same large and slightly scorched handwriting.' },
  god: { name: 'The Burning God', hint: 'Raise temples to yourself in three foreign nations.', ok: () => S.temples.length >= 3, prog: () => `${S.temples.length} of 3 temples`,
    text: 'You never have to fly anywhere again. They bring the goats, the gold, the questions. No army will ever march on you, because all of them would have to stop and pray first. You have not told them that gods can bleed. Zikka knows. Zikka says it doesn’t matter now.' },
  sixth: { name: 'The Sixth Banner', hint: 'There is an ending the elves know about.', ok: () => false, prog: () => 'Unknown', text: 'You tell them all of it: that they could always have killed you, and that you have been afraid since the day you woke. Nobody speaks for a long time. Then Skrit laughs until she has to sit down, and Borga sends for a stonecutter. There are six poles at the Old Stones now. The sixth is very tall and slightly burnt.' },
  death: { name: 'The Fifth Banner', hint: 'The one you are here to prevent.', ok: () => false, prog: () => '', text: 'You had beaten each of them. You had beaten them two at a time. But nobody had ever counted all the banners at once, not even you, and there they are, all together up the side of your own mountain. In the end it is quick. Ysolwen was right about that.' },
};
function finish(k) { if (!S.ended.includes(k)) S.ended.push(k); onEnd(k); }
if (typeof module !== 'undefined') module.exports = {};
