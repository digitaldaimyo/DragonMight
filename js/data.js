// World data: nations, places, roads, voices.
const IDS = ['hum', 'dwf', 'elf', 'gob', 'kob'];
const N = {
  hum: { name: 'Aldermark', folk: 'humans', color: '#4a7fd0', cap: 'highcourt', towns: ['wexley', 'saltmere'],
    who: 'maren', might: 62, wealth: 60, dread: 30, belief: 12, trust: 25,
    about: 'Rich, proud and quarrelling over whose head the crown belongs on.' },
  dwf: { name: 'Karn Dol', folk: 'dwarves', color: '#d4743a', cap: 'karn', towns: ['brasshold', 'deepgate'],
    who: 'borga', might: 66, wealth: 72, dread: 24, belief: 14, trust: 25,
    about: 'They keep every contract and forgive no insult. Their forges make the only bolts that can pierce you.' },
  elf: { name: 'Sylvaren', folk: 'elves', color: '#3fae85', cap: 'caersylva', towns: ['moonwell', 'thornreach'],
    who: 'ysolwen', might: 50, wealth: 48, dread: 20, belief: 24, trust: 20,
    about: 'Few and very old. Some of them were alive when the last dragon died.' },
  gob: { name: 'The Gutterfen', folk: 'goblins', color: '#b3bd3a', cap: 'mudcrown', towns: ['stilts', 'rotmarket'],
    who: 'skrit', might: 48, wealth: 40, dread: 42, belief: 10, trust: 30,
    about: 'Everything is for sale here: secrets, soldiers, and you.' },
  kob: { name: 'The Underscale', folk: 'kobolds', color: '#cf5a86', cap: 'scalehome', towns: ['emberwarren', 'clutchpit'],
    who: 'zikka', might: 36, wealth: 28, dread: 70, belief: 0, trust: 70,
    about: 'They worship you. Gods, they believe, do not bleed.' },
};
const BASE_REL = { 'dwf-gob': -58, 'dwf-elf': -34, 'gob-hum': -36, 'elf-hum': 2, 'dwf-hum': 18,
  'gob-kob': -22, 'dwf-kob': -46, 'elf-kob': -38, 'hum-kob': -20, 'elf-gob': -28 };
const relKey = (a, b) => a < b ? a + '-' + b : b + '-' + a;

const SITES = {
  highcourt: { n: 'hum', name: 'Highcourt', x: 0, z: 60, cap: 1 },
  wexley: { n: 'hum', name: 'Wexley', x: -290, z: 330, who: 'osric' },
  saltmere: { n: 'hum', name: 'Saltmere', x: 350, z: 130 },
  karn: { n: 'dwf', name: 'Karn Dol', x: -120, z: -830, cap: 1 },
  brasshold: { n: 'dwf', name: 'Brasshold', x: -470, z: -640 },
  deepgate: { n: 'dwf', name: 'Deepgate', x: 220, z: -640, who: 'hroth' },
  caersylva: { n: 'elf', name: 'Caer Sylva', x: -900, z: 40, cap: 1 },
  moonwell: { n: 'elf', name: 'Moonwell', x: -760, z: 420 },
  thornreach: { n: 'elf', name: 'Thornreach', x: -640, z: -240, who: 'faelar' },
  mudcrown: { n: 'gob', name: 'Mudcrown', x: 260, z: 880, cap: 1 },
  stilts: { n: 'gob', name: 'Stilts', x: -120, z: 730 },
  rotmarket: { n: 'gob', name: 'Rotmarket', x: 580, z: 660 },
  scalehome: { n: 'kob', name: 'Scalehome', x: 900, z: 190, cap: 1 },
  emberwarren: { n: 'kob', name: 'Emberwarren', x: 740, z: -140 },
  clutchpit: { n: 'kob', name: 'Clutchpit', x: 970, z: 510 },
};
const LAIR = { x: 640, z: -590, name: 'Your lair' };
const MOOT = { x: -300, z: -270, name: 'The Old Stones' };
const FIELD = { x: 455, z: -330, name: 'Cinder Field' };
const placeOf = id => id === 'field' ? FIELD : id === 'lair' ? LAIR : id === 'moot' ? MOOT : SITES[id];

const ROADS = [['highcourt', 'wexley'], ['highcourt', 'saltmere'], ['highcourt', 'moot'], ['moot', 'karn'], ['moot', 'brasshold'],
  ['moot', 'thornreach'], ['thornreach', 'caersylva'], ['caersylva', 'moonwell'], ['moonwell', 'wexley'], ['karn', 'brasshold'],
  ['karn', 'deepgate'], ['wexley', 'stilts'], ['stilts', 'mudcrown'], ['mudcrown', 'rotmarket'], ['rotmarket', 'saltmere'],
  ['saltmere', 'scalehome'], ['scalehome', 'emberwarren'], ['scalehome', 'clutchpit'], ['clutchpit', 'rotmarket'], ['deepgate', 'saltmere']];
function route(a, b) {
  const prev = { [a]: null }, q = [a];
  while (q.length) {
    const c = q.shift(); if (c === b) break;
    for (const [p, r] of ROADS) { const o = p === c ? r : r === c ? p : null; if (o && !(o in prev)) { prev[o] = c; q.push(o); } }
  }
  const out = []; for (let c = b; c; c = prev[c]) out.unshift(c); return out;
}

// People. `f` drives the drawn portrait.
const WHO = {
  nib: { name: 'Nib', role: 'Your kobold', f: { skin: '#c9583f', dark: '#8a3328', ears: 'frill', muzzle: 1, eye: '#ffd23f', hat: 'spoon', cloth: '#5b4a6e', bg: '#7a2a3a' } },
  maren: { name: 'Queen Maren', role: 'Queen of Aldermark', f: { skin: '#e2b08c', dark: '#b97f5e', hair: '#5a2f22', long: 1, eye: '#2f4a7a', hat: 'crown', cloth: '#35569a', bg: '#7fa6d8' } },
  osric: { name: 'Duke Osric Vane', role: 'Lord of Wexley, uncle to the Queen', f: { skin: '#d9a582', dark: '#a87455', hair: '#9a9a98', beard: 'goatee', eye: '#444', cloth: '#6d2333', hat: 'circlet', bg: '#b9896a' } },
  borga: { name: 'Thane Borga Ironvow', role: 'Thane of Karn Dol', f: { skin: '#d3936c', dark: '#9c6243', hair: '#b5451f', beard: 'braids', eye: '#3d2a1a', hat: 'helm', cloth: '#5c4636', bg: '#8d6e58' } },
  hroth: { name: 'Hroth the Struck-Out', role: 'The Thane’s exiled brother', f: { skin: '#c98d68', dark: '#925c40', hair: '#3b2a22', beard: 'full', eye: '#222', cloth: '#4a4a50', bg: '#6b6470' } },
  ysolwen: { name: 'Elder Ysolwen', role: 'Eldest of Sylvaren', f: { skin: '#cbbf9f', dark: '#978a6b', hair: '#eef0ea', long: 1, ears: 'long', eye: '#2c8f7a', hat: 'antlers', cloth: '#2f6b57', bg: '#8fc4a8' } },
  faelar: { name: 'Captain Faelar', role: 'Warden of Thornreach', f: { skin: '#d8b48c', dark: '#a37f5a', hair: '#c98a2e', ears: 'long', eye: '#1d5c4a', cloth: '#244c40', bg: '#5b9a7d' } },
  skrit: { name: 'Skrit Nine-Knives', role: 'Boss of the Gutterfen', f: { skin: '#8fae3e', dark: '#5f7a28', ears: 'wide', eye: '#e8452c', hat: 'knives', cloth: '#4d3a5c', bg: '#c6b04a' } },
  zikka: { name: 'Ember-Mother Zikka', role: 'High priest of the Underscale', f: { skin: '#b5437a', dark: '#7a2a54', ears: 'frill', muzzle: 1, eye: '#ffe06a', hat: 'flame', cloth: '#d08a2c', bg: '#5a2347' } },
};
const LOCAL = { hum: 'The town reeve', dwf: 'The hold-warden', elf: 'A grove-keeper', gob: 'Whoever was slowest', kob: 'The whole warren, kneeling' };
const LOCAL_FACE = {
  hum: { skin: '#dba67f', dark: '#a9764f', hair: '#6b4a2c', eye: '#333', cloth: '#7a7f6a', bg: '#a8c0d8' },
  dwf: { skin: '#cf8f68', dark: '#96603f', hair: '#6e4a2a', beard: 'full', eye: '#2a2018', cloth: '#6a5a4a', bg: '#9a8570' },
  elf: { skin: '#cdb993', dark: '#96845f', hair: '#7c8a4a', long: 1, ears: 'long', eye: '#2c6f5a', cloth: '#48705a', bg: '#a5cfb0' },
  gob: { skin: '#9ab54a', dark: '#667c2c', ears: 'wide', eye: '#d8b02c', cloth: '#6a5238', bg: '#c9bd6a' },
  kob: { skin: '#c4567c', dark: '#863555', ears: 'frill', muzzle: 1, eye: '#ffd860', cloth: '#8a4a2a', bg: '#6b2f4a' } };

// How each ruler receives you, by mood.
const GREET = {
  hum: { puppet: 'The court rises. Nobody looks at the throne. They look at you.', afraid: 'Archers, lower your bows. Lower them! …Great one. Aldermark is listening.', warm: 'You came by daylight and burned nothing. My council owes me a wager.', hate: 'There are children under that ash. Say what you came to say.', bold: 'You are smaller than my grandmother’s stories. Speak.', plain: 'Dragon. I will not kneel, but I will not be rude either.' },
  dwf: { puppet: 'The seal on the door is yours. So is the chair, whoever sits in it.', afraid: 'State your terms. We’ll have them carved before you’ve finished speaking.', warm: 'You kept your word. We carved that down too.', hate: 'Your name has a wall of its own now. We add to it nightly.', bold: 'We’ve been measuring you, wyrm. Wingspan. Reach. Thickness of hide.', plain: 'If this is business, sit. If it’s threats, those are business too.' },
  elf: { puppet: 'The grove is quiet. It has learned to be.', afraid: 'The birds left an hour ago. We should have gone with them.', warm: 'You have your mother’s way of folding her wings.', hate: 'We plant a tree for each of them. Look how the forest has grown.', bold: 'I have seen one of you die. I remember being surprised how quickly.', plain: 'Sit, child. You’re young. You’ll outgrow this, or you won’t.' },
  gob: { puppet: 'Boss! BOSS! No, wait. You’re the boss. Hello, boss.', afraid: 'Whatever it was, the others did it. We have a list.', warm: 'My favourite customer! Mind the roof. Or don’t, it’s a bad roof.', hate: 'We don’t do grudges, bad for trade. We’ve made room for one.', bold: 'Funny thing. Three different people offered me money for you this week.', plain: 'Buying, selling or burning?' },
  kob: { puppet: 'O Flame! O Weather! O Large!', afraid: 'We are ash already, O Flame. Tell us which ash.', warm: 'You came BACK. I told them. Didn’t I tell them?', hate: 'The hatchlings ask why the god is angry. I have run out of answers.', bold: 'Some of us saw… no. Nobody saw anything. Did it hurt?', plain: 'The fire is lit. The good goat is washed. Speak, O Flame.' },
};
const PERKS = [
  { id: 'breath', name: 'White heart', d: 'Your fire burns half again as hot.' },
  { id: 'lungs', name: 'Deep lungs', d: 'You can breathe fire for much longer.' },
  { id: 'scales', name: 'Second hide', d: 'Arrows and bolts do a third less harm.' },
  { id: 'wings', name: 'Storm wings', d: 'You fly and dive faster.' },
  { id: 'tongue', name: 'Forked tongue', d: 'Your lies and forgeries are much harder to see through.' },
  { id: 'eyes', name: 'Courier’s bane', d: 'You sense every rider on every road.' },
  { id: 'voice', name: 'Terrible voice', d: 'Your roar breaks whole companies and is spoken of for weeks.' },
  { id: 'shadow', name: 'Night-coloured', d: 'After dark, fewer people live to say who came.' },
];
const PERK_AT = [250, 600, 1100, 1800, 2700, 3800];
const HUES = [
  { name: 'Cinder red', top: '#8e1f24', side: '#c23a2b', belly: '#eab56a', wing: '#e0663a', horn: '#f0dcc0' },
  { name: 'Verdigris', top: '#14524f', side: '#2b8c80', belly: '#d9d59a', wing: '#5fc2a4', horn: '#e8dfc4' },
  { name: 'Storm slate', top: '#2a2f45', side: '#56608a', belly: '#c5c9dc', wing: '#8d7fc0', horn: '#d8d4e4' },
  { name: 'Old gold', top: '#80500f', side: '#d29a2b', belly: '#f6e6b0', wing: '#f0b84a', horn: '#5a3a22' },
];
