// Story threads, errands and everything rulers can say to you.
// A node is {who, text, opts:[{t, sub, go}]}; go returns the next node, or nothing to end the talk.
const SPECIAL = { // things that exist in the world only while an errand needs them
  granary: { site: 'wexley', dx: 95, dz: -50, kind: 'barn', name: 'The Duke’s granary' },
  camp: { site: 'deepgate', dx: 150, dz: 120, kind: 'barn', name: 'The raiders’ camp' },
  forge: { site: 'brasshold', dx: -100, dz: 40, kind: 'barn', name: 'The hidden forge' },
  tree: { site: 'moonwell', dx: -90, dz: 60, kind: 'tree', name: 'The Memory Tree' },
  altar: { site: 'scalehome', dx: -110, dz: 60, kind: 'altar', name: 'The dead altar' },
  annals: { site: 'highcourt', dx: -100, dz: -70, kind: 'barn', name: 'The hall of annals' },
  tam: { site: 'highcourt', dx: 70, dz: -70, kind: 'person', c: '#5f8fe0', name: 'Prince Tam' },
  chest: { site: 'deepgate', dx: -80, dz: 60, kind: 'chest', name: 'The dwarven paychest' },
  bolt: { site: 'brasshold', dx: -92, dz: 58, kind: 'chest', name: 'The black bolt' },
  priest: { site: 'scalehome', dx: 80, dz: 60, kind: 'person', c: '#e08a2c', name: 'The missionary' },
  heretic: { site: 'clutchpit', dx: 80, dz: 40, kind: 'person', c: '#e8d8c0', name: 'The heretic' },
};
const flag = (k, v = 1) => { S.flags[k] = v; };
const start = id => { S.obj[id] = 1; S.track = id; };
const drop = id => { delete S.obj[id]; if (S.track === id) S.track = Object.keys(S.obj)[0] || null; };
const OBJ = {
  p_wake: { t: 'Fly to Scalehome and be worshipped', type: 'visit', at: 'scalehome' },
  p_show: { t: 'Make one nation pay you tribute', sub: 'Burn a town to be feared, then land at its capital and demand it', type: 'flag', at: 'highcourt', ok: () => S.flags.firstTribute },
  h_granary: { t: 'Burn the granary at Wexley', type: 'burn', sp: 'granary', done() { flag('granary'); shift('hum', { trust: 12 }); gold(80); say('The granary is burning. The Queen has sent 80 gold and a note that says only “Weather.”', 'maren'); } },
  h_tam: { t: 'Carry Prince Tam out of Highcourt', sub: 'Your lair, Wexley and Mudcrown would all be interested', type: 'carry', sp: 'tam', to: {
    wexley() { flag('tam', 'osric'); flag('osric'); shift('hum', { trust: -6 }); gold(180); say('My nephew. How thin he’s got. Your 180 gold is in the usual place: wherever you like.', 'osric'); },
    lair() { flag('tam', 'lair'); shift('hum', { dread: 14, hate: 8 }); say('There’s a prince in the hoard. He’s asked for a blanket. Do we… have a blanket?', 'nib'); },
    mudcrown() { flag('tam', 'gob'); changeRel('hum', 'gob', -45); gold(120); say('A prince! In MY swamp! They’ll think we took him. Oh, that’s good. 120 gold, and I never saw you.', 'skrit'); },
  } },
  h_annals: { t: 'Burn the hall of annals at Highcourt', type: 'burn', sp: 'annals', done() { flag('annals', 'burnt'); shift('hum', { belief: -22, hate: 12, dread: 5 }); say('Four hundred years of paper. The page about your mother went up first. I watched for it.', 'nib'); } },
  d_camp: { t: 'Burn the raiders’ camp below Deepgate', type: 'burn', sp: 'camp', done() { flag('camp'); shift('dwf', { trust: 18 }); shift('gob', { hate: 10 }); changeRel('dwf', 'gob', -8); gold(150); say('Clause one, discharged. 150 gold, weighed twice. We have carved a tick beside it.', 'borga'); } },
  d_forge: { t: 'Burn the hidden forge at Brasshold', type: 'burn', sp: 'forge', done() { flag('forge', 'burnt'); shift('dwf', { belief: -24, hate: 18, dread: 10, might: -10, trust: -12 }); say('The forge is slag. They had eleven bolts racked and a chalk drawing of you on the wall, with a circle on it. Under the left wing.', 'nib'); } },
  d_bolt: { t: 'Steal the black bolt from Brasshold', type: 'carry', sp: 'bolt', to: { lair() { flag('forge', 'stolen'); shift('dwf', { belief: -12, hate: 4 }); say('It’s heavy. It hums. I’ve put it under the goats. Now we know what they know.', 'nib'); },
    mudcrown() { flag('forge', 'sold'); gold(420); shift('gob', { might: 10, belief: 10 }); changeRel('dwf', 'gob', -20); say('You’re selling ME the thing that kills YOU? 420 gold. I think I’m in love.', 'skrit'); } } },
  e_tree: { t: 'Burn the Memory Tree at Moonwell', type: 'burn', sp: 'tree', done() { flag('tree', 'burnt'); shift('elf', { belief: -30, hate: 40, dread: 12, trust: -30 }); say('She was in there. The only one who wrote down your name. It is only a tree now. It is not even that.', 'ysolwen'); } },
  g_chest: { t: 'Take the paychest from Deepgate', sub: 'Skrit wants it at Mudcrown. Your lair is closer', type: 'carry', sp: 'chest', to: {
    mudcrown() { flag('chest', 'skrit'); shift('gob', { trust: 20, wealth: 8 }); shift('dwf', { might: -8 }); changeRel('dwf', 'gob', -14); gold(140); say('Ha! They won’t make payroll. 140 for you, and a secret when you want one.', 'skrit'); },
    lair() { flag('chest', 'kept'); shift('gob', { trust: -14 }); shift('dwf', { might: -8 }); gold(320); say('320 gold, all stamped with the Thane’s face. I’ve turned them face down.', 'nib'); } } },
  k_altar: { t: 'Breathe on the dead altar at Scalehome', type: 'burn', sp: 'altar', done() { flag('altar'); shift('kob', { trust: 20, belief: -12, dread: 6 }); say('IT BURNS. IT BURNS AND IT IS YOURS. We have been leaving soup on that altar for two hundred years!', 'zikka'); } },
  k_priest: { t: 'Carry the missionary to a foreign town', sub: 'Any settlement that isn’t kobold will do', type: 'carry', sp: 'priest', to: 'foreign', done(site) {
    const i = SITES[site].n; const ok = nat(i).dread > 38 || nat(i).trust > 45 || nat(i).puppet;
    if (ok && !S.temples.includes(i)) { S.temples.push(i); shift(i, { belief: -10, dread: 5 }); shift('kob', { trust: 6 }); say(`There is a small, badly built temple in ${SITES[site].name}. People were laughing at it this morning. By evening there was a queue.`, 'nib'); }
    else { shift(i, { belief: 4 }); say(`They listened politely in ${SITES[site].name}, then walked the missionary to the gate. People have to fear you or trust you before they will pray.`, 'nib'); } } },
  k_heretic: { t: 'Fetch the heretic from Clutchpit', sub: 'Bring them to your lair, or to Scalehome for judgement', type: 'carry', sp: 'heretic', to: {
    scalehome() { flag('heretic', 'judged'); shift('kob', { belief: -10, dread: 10, trust: -14 }); say('It is done, O Flame. It was quick. The hatchlings asked what blood is, and we told them it is a kind of lie.', 'zikka'); },
    lair() { flag('heretic', 'nib'); flag('spymaster'); shift('kob', { trust: 6 }); say('Sharp eyes, this one. Saw you bleed from a mile off. I’ve given them a hat and made them a spy.', 'nib'); } } },
};
function objDone(id, out) {
  const o = OBJ[id]; drop(id); S.done[id] = 1;
  if (o.type === 'carry') { if (typeof o.to === 'string') o.done(out); else o.to[out](); } else if (o.done) o.done();
  if (id === 'p_wake') setTimeout(() => {}, 0);
}

// ---- story topics -----------------------------------------------------------
const N_ = (who, text, opts) => ({ who, text, opts });
const end = (t = 'Leave') => ({ t, go() {} });
const R = (who, text, ...opts) => N_(who, text, opts.length ? opts : [end()]);
const STORY = [
  { id: 'k0', site: 'scalehome', t: 'Let them worship', when: () => S.obj.p_wake, node: () => R('zikka', 'Two hundred years, O Flame! We kept count on the wall, and then we ran out of wall. The world got cocky while you slept. Nobody pays. Nobody even remembers how to scream properly.',
    { t: 'What happened to the dragon before me?', go: () => { flag('askedMother'); return R('zikka', 'Your mother? She, ah. Ascended. With… some help. The elves tell it differently. We don’t speak to the elves.', { t: 'Then teach them again', go: k0go }); } },
    { t: 'Then I’ll remind them', go: k0go }) },
  { id: 'k1', site: 'scalehome', t: 'Ask about the dead altar', when: () => S.done.k0 && S.day >= 2 && !S.flags.altar && !S.obj.k_altar, node: () => R('zikka', 'The altar went out the day your mother… ascended. If you breathed on it, the whole warren would see. They would believe through anything, after that. Nearly anything.',
    { t: 'Then I’ll light it', go: () => { start('k_altar'); } }, { t: 'I am not a candle', sub: 'They’ll fear you more and love you less', go: () => { shift('kob', { dread: 8, trust: -10 }); flag('altar', 'no'); return R('zikka', 'No, O Flame. Of course not, O Flame. We’ll keep leaving soup.'); } }) },
  { id: 'k2', site: 'scalehome', t: 'Speak of spreading the faith', repeat: 1, when: () => S.flags.altar === 1 && !S.obj.k_priest && S.temples.length < 4, node: () => R('zikka', S.temples.length ? `${cap(WORDS[S.temples.length])} temple${S.temples.length > 1 ? 's' : ''} beyond our borders, O Flame. Another volunteer is packing. Who shall be saved next?` : 'A god with one country is only a large neighbour. Give us someone to carry the word abroad. They’re volunteering. Mostly.',
    { t: 'Send one. I’ll carry them myself', sub: 'Take them where you are feared or trusted', go: () => start('k_priest') }, end('Not yet')) },
  { id: 'k3', site: 'scalehome', t: 'Why has the singing stopped?', when: () => S.day >= 18 && (S.done.k1 || S.flags.altar), node: () => R('zikka', 'It is one voice, O Flame. One. In Clutchpit. They say they saw a drop of blood on the grass, and that it was yours, and that it was red. Bring them to me and it will stop being said.',
    { t: 'I’ll fetch them', sub: 'What happens next is up to you', go: () => start('k_heretic') }, { t: 'Let them talk', go: () => { flag('heretic', 'free'); shift('kob', { belief: 10, trust: 4 }); return R('zikka', 'That is… very merciful. Mercy is a difficult thing to explain to people about a god.'); } }) },

  { id: 'h1', site: 'highcourt', t: '“You have a problem in Wexley”', when: () => S.done.k0, node: () => R('maren', 'My uncle Osric has the bigger army and the better cheekbones. If his granary burned, he couldn’t feed one or display the other. I’m not asking you for anything. I’m describing a building.',
    { t: 'I can picture it clearly', sub: 'Burn Osric’s granary for the Queen', go: () => { start('h_granary'); } },
    { t: 'And what would your uncle pay me?', sub: 'Wexley may have a counter-offer', go: () => { shift('hum', { trust: -4 }); start('h_granary'); return R('maren', 'More than he has. That’s rather the trouble with him. Ask him yourself, if you like. The granary is on the way.'); } },
    { t: 'Settle your own family', go: () => { shift('hum', { dread: 4, trust: -5 }); return R('maren', 'I had hoped you’d be more bored than that.'); } }) },
  { id: 'w1', site: 'wexley', t: 'Hear the Duke’s side', when: () => S.done.h1, node: () => R('osric', (S.flags.guided ? 'My favourite form of transport! I still have the bruises. ' : '') + (S.flags.granary ? 'You owe me a winter’s bread. I’d rather have a favour. The boy, Tam. The Queen’s heir. He sits in a tower at Highcourt with a very poor view.' : 'She sent you for the granary. She would. Here’s a better errand: Prince Tam, her heir, sits in a tower at Highcourt. A crown without an heir is only a hat.'),
    { t: 'I’ll take the boy', sub: 'You can decide later who gets him', go: () => { start('h_tam'); } },
    ...(S.obj.h_granary ? [{ t: 'What is your granary worth to you?', sub: 'Take his money instead', go: () => { drop('h_granary'); gold(200); flag('osric'); shift('hum', { trust: -4 }); return R('osric', '200 gold. A family that bribes together, and so on. Do tell my niece it was raining.', { t: 'Now, about the boy', go: () => { start('h_tam'); } }, end()); } }] : []),
    { t: 'I don’t carry children', go: () => { flag('tam', 'safe'); shift('hum', { trust: 8 }); return R('osric', 'A dragon with scruples. How expensive that will turn out to be.'); } }) },
  { id: 'h2', site: 'highcourt', t: 'Decide who wears the crown', when: () => S.day >= 20 && S.flags.tam && !nat('hum').broken && !nat('hum').puppet, node: () => {
    const o = []; if (S.flags.osric) o.push({ t: 'Osric will be king. He’ll remember who made him', sub: 'Aldermark gets a ruler you own', go: () => { nat('hum').puppet = 1; nat('hum').tribute = 1; shift('hum', { might: -14, belief: -15, hate: 14 }); return R('osric', 'Long live me. And, quietly, you. What would you like signed first?'); } });
    if (S.flags.tam === 'lair') o.push({ t: 'You will reign, and Tam will stay with me', sub: 'The Queen obeys while you hold her brother', go: () => { nat('hum').puppet = 1; nat('hum').tribute = 1; shift('hum', { hate: 22, belief: -12, dread: 10 }); return R('maren', 'Is he warm? …Then yes. Whatever it is, yes. I will hate you very obediently.'); } }, { t: 'I’ll bring your brother home', sub: 'She will not forget it', go: () => { flag('tam', 'home'); shift('hum', { trust: 45, hate: -30, belief: -5 }); return R('maren', 'You could have had anything for him. Anything. Why…? No. Don’t tell me. Thank you.'); } });
    o.push({ t: 'It’s your crown. Keep it', go: () => { shift('hum', { trust: 14 }); return R('maren', 'I keep waiting for the second half of that sentence.'); } });
    return N_('maren', S.flags.tam === 'gob' ? 'The goblins have my brother, or they had him. Half my lords want war and the other half want Osric. Whatever you say today, both halves will believe it.' : S.flags.tam === 'osric' ? 'My uncle has my heir and the lords have noticed. Say the word and there’s a coronation tomorrow. I’d just like to know whose.' : S.flags.tam === 'lair' ? 'You have my brother in your mountain. So let’s stop pretending this is an audience. What do you want?' : 'You left Tam alone when it would have paid you not to. The lords are still circling. Your word would settle it.', o); } },
  { id: 'h3', site: 'highcourt', t: 'Ask what the scholars are digging up', when: () => S.day >= 34 && !S.flags.annals, node: () => R('maren', 'Oh, only history. A page about the last dragon. It doesn’t say who killed her. It lists five names and five banners, and then somebody has cut the rest out with a knife.',
    { t: 'Paper burns', sub: 'Burn the hall of annals', go: () => start('h_annals') }, { t: '300 gold for the scholar’s silence', sub: S.gold < 300 ? 'You don’t have 300 gold' : 'Quiet, for now', off: S.gold < 300, go: () => { gold(-300); flag('annals', 'bought'); shift('hum', { belief: -14 }); return R('maren', 'He’s bought a boat. He says he never could remember what it was he’d found.'); } },
    { t: 'Let them read', go: () => { flag('annals', 'read'); shift('hum', { belief: 14, trust: 10 }); return R('maren', 'You’re either very confident or very tired. I can’t tell, and it’s my job to tell.'); } }) },

  { id: 'd1', site: 'karn', t: 'Hear the Thane’s contract', when: () => S.done.k0 && S.day >= 3, node: () => R('borga', 'Goblin raiders camped below Deepgate. You burn them, we pay 150. Standard terms, nine clauses. Put a claw to it.',
    { t: 'Sign it', sub: 'You haven’t read clause seven', go: () => { flag('scale'); shift('dwf', { trust: 16, belief: 9 }); start('d_camp'); return R('borga', 'Done. Clause seven: one shed scale, for our records. My lad picked it up while you were signing. Pleasure.'); } },
    { t: 'Read every clause first', sub: 'Takes a while', go: () => R('nib', 'Boss. Clause seven. They want one of your scales “for the records.” What does a record want with a scale? You could test things on a scale.', { t: 'Strike out clause seven, then sign', go: () => { shift('dwf', { trust: 8 }); start('d_camp'); return R('borga', 'Hm. You read it. Most don’t. Struck, then, and signed.'); } }, { t: 'No contract', go: () => { shift('dwf', { trust: -8 }); } }) },
    { t: 'I don’t sign things', go: () => { shift('dwf', { trust: -10, dread: 5 }); return R('borga', 'Then we have nothing in writing. Remember that it was you who preferred it so.'); } }) },
  { id: 'd2', site: 'brasshold', t: 'Ask what the new forge is for', when: () => S.day >= 22 && !S.flags.forge, node: () => R('nib', 'They said it’s for doors. It isn’t for doors. There’s a black bolt in there as long as a horse, and it’s pointing up. ' + (S.flags.scale ? 'They’ve been testing it on your scale, boss. The one from the contract. It goes through.' : 'They haven’t got it to work yet. They keep saying they need a scale.'),
    { t: 'Burn the forge', sub: 'They will know exactly why', go: () => start('d_forge') }, { t: 'Steal the bolt quietly', go: () => start('d_bolt') },
    { t: 'Buy it, openly, for 400 gold', off: S.gold < 400, sub: S.gold < 400 ? 'You don’t have 400 gold' : 'Dwarves respect a receipt', go: () => { gold(-400); flag('forge', 'bought'); shift('dwf', { belief: -20, trust: 14 }); return R('borga', 'You bought the weapon meant for you, and paid list price. I don’t know if that’s wisdom or an insult. I’ve carved it either way.'); } }) },
  { id: 'd3', site: 'deepgate', t: 'Speak with the exile', when: () => S.day >= 28 && !nat('dwf').broken && !nat('dwf').puppet, node: () => R('hroth', 'They chiselled my name off the wall. You know what that is, to us? I’m not dead. I’m a gap. Put me in my sister’s chair and I’ll put your name where mine was.',
    { t: 'Take the chair', sub: nat('dwf').might < 52 ? 'Karn Dol gets a ruler you own' : 'Karn Dol’s army is still too strong for this', off: nat('dwf').might >= 52, go: () => { nat('dwf').puppet = 1; nat('dwf').tribute = 1; shift('dwf', { hate: 16, belief: -18, might: -10 }); return R('hroth', 'It’s a very uncomfortable chair. She never said. What do you want done about the forges?'); } },
    { t: 'Tell your sister about this', sub: 'The Thane will owe you', go: () => { shift('dwf', { trust: 28 }); gold(120); return R('hroth', 'Ah. Well. At least it’ll be written down somewhere.'); } }, { ...end('Wait for me'), keep: 1 }) },

  { id: 'e1', site: 'caersylva', t: 'Ask how she knows you', when: () => S.done.k0, node: () => R('ysolwen', 'You have your mother’s eyes. I was standing nearer to them than you are now, at the end.',
    { t: 'How did she die?', go: () => { flag('e_truth'); shift('elf', { trust: 10 }); return R('ysolwen', 'Slowly at first. She had beaten each of us. Then two of us. Then, one spring, for no reason I ever understood, we all happened to be angry on the same day. …You shouldn’t have asked me that in front of my captain.', { t: 'Who else remembers?', go: () => { flag('knowsTree'); return R('ysolwen', 'The Memory Tree, at Moonwell. We don’t write. We plant. Everything we know is in there, including you.'); } }, end('Then forget it')); } },
    { t: 'Speak of her again and I’ll burn this grove', go: () => { shift('elf', { dread: 14, hate: 14, trust: -12 }); return R('ysolwen', 'Yes. She used to say that too.'); } }, end('Say nothing')) },
  { id: 'e2', site: 'moonwell', t: 'Look at the Memory Tree', when: () => S.done.e1 && S.day >= 14 && !S.flags.tree, node: () => R('ysolwen', 'Everyone comes to it eventually. Put your head against the bark and you can hear her. It also holds the day we killed her, and the way of it. Any elf who sleeps here wakes up knowing.',
    { t: 'Listen', sub: 'Then leave it standing', go: () => { flag('tree', 'heard'); shift('elf', { trust: 30, hate: -20 }); return R('ysolwen', 'You’re shaking. Nobody will hear about that from me. …She was singing to you. You were still in the egg. Did you know that?'); } },
    { t: 'Burn it', sub: 'The knowledge dies with it. So does any friendship', go: () => start('e_tree') }, { ...end('Leave it for now'), keep: 1 }) },
  { id: 'e3', site: 'thornreach', t: 'Meet the captain who wants a war', when: () => S.day >= 24 && !nat('elf').broken && !nat('elf').puppet, node: () => R('faelar', 'The Elder will talk until the last leaf drops. I have four hundred bows and I’m tired of being wise. Back me and Sylvaren will march wherever you point.',
    { t: 'Take her seat', sub: rel('dwf', 'elf') < -40 || nat('elf').trust > 45 ? 'Sylvaren gets a ruler you own' : 'He needs an enemy first: sour the elves and dwarves', off: !(rel('dwf', 'elf') < -40 || nat('elf').trust > 45), go: () => { nat('elf').puppet = 1; nat('elf').tribute = 1; shift('elf', { belief: -20, hate: 18 }); return R('faelar', 'She just stood up and gave it to me. She said, “You’ll see.” What will I see?'); } },
    { t: 'Then march on Karn Dol', sub: 'A war, and no throne', go: () => { if (!startWar('elf', 'dwf')) return R('faelar', 'Not while the last war is still burning. Ask me again when it’s out.'); } },
    { t: 'Listen to your Elder', go: () => { shift('elf', { trust: 18 }); return R('faelar', 'You too? …Everyone old says the same thing. It’s suspicious.'); } }) },

  { id: 'g1', site: 'mudcrown', t: '“I hear you buy things”', when: () => S.done.k0 && S.day >= 2, node: () => R('skrit', 'There’s a paychest in Deepgate. Dwarven army wages. If it landed in my swamp I’d be so surprised I’d drop 140 gold. If it landed somewhere else I’d be a different kind of surprised.',
    { t: 'I’ll go and look at it', go: () => start('g_chest') }, { t: 'Not interested', go: () => { return R('skrit', 'Nobody’s not interested. Some people are just slow.'); } }) },
  { id: 'g2', site: 'mudcrown', t: '“You sold a map of my mountain”', when: () => S.day >= 19 && S.done.g1, node: () => R('skrit', 'Ah. Heard about that, did you? To Highcourt. And Karn Dol. And, all right, Sylvaren. It was a GOOD map. In my defence, I’d have sold you the names of the buyers.',
    { t: 'Work for me. Only me', sub: S.gold < 200 ? 'She wants 200 gold' : '200 gold. Your lies get better, and spying is free', off: S.gold < 200, go: () => { gold(-200); flag('spymaster'); flag('skritSpy'); shift('gob', { trust: 20 }); return R('skrit', 'Exclusive! Fancy! I’ll only sell your secrets to people who already know them.'); } },
    { t: 'Eat her second-in-command', sub: 'Make the point', go: () => { shift('gob', { dread: 24, hate: 10, trust: -12, belief: -10 }); return R('skrit', 'That was Grub. I liked Grub. …Point taken, boss. Point absolutely taken.'); } },
    { t: 'Sell them a second map. A wrong one', sub: 'If they ever march, fewer will arrive', go: () => { flag('falseMap'); shift('gob', { trust: 8 }); return R('skrit', 'Oh, that’s lovely. Same buyers, twice the price, and they end up in a bog. You should have been a goblin.'); } }) },
  { id: 'g3', site: 'mudcrown', t: '“Who owns the Gutterfen?”', when: () => S.day >= 26 && S.done.g2 && !nat('gob').broken && !nat('gob').puppet, node: () => R('skrit', 'I do. But if you’re asking the price: 600 gold and I’m your boss. No. You’re my boss. I’d be your boss of here. You know what I mean.',
    { t: 'Bought', sub: S.gold < 600 ? 'You don’t have 600 gold' : 'The Gutterfen gets a ruler you own', off: S.gold < 600, go: () => { gold(-600); nat('gob').puppet = 1; nat('gob').tribute = 1; shift('gob', { belief: -25 }); return R('skrit', 'SOLD! Tell no one. I’ll tell everyone.'); } }, { ...end('Too dear'), keep: 1 }) },
];
function k0go() { objDone('p_wake'); start('p_show'); shift('kob', { trust: 6 }); nat('kob').tribute = 1; return R('nib', 'So here’s how it works, boss. Burn a town and they’re scared. Land at the capital while they’re scared and they pay. Just… between us? Don’t let them get friendly with each other. I can’t say why. It’s a feeling. It’s in all the songs.', end('Take flight')); }

// ---- standing business with a ruler ------------------------------------------
const nameList = i => others(i).filter(alive);
function audience(site) {
  if (S.intro) return trekAudience(site);
  const P = SITES[site], i = P.n, a = nat(i);
  const cur = STORY.filter(s => s.site === site && !(S.done[s.id] && !s.repeat) && s.when());
  const opts = cur.map(s => ({ t: s.t, story: 1, go: () => { const n = s.node(); n.opts.forEach(o => { const g = o.go; if (!o.keep) o.go = () => { S.done[s.id] = 1; return g && g(); }; }); return n; } }));
  if (!P.cap) {
    const who = P.who && opts.length ? P.who : 'local:' + i;
    opts.push({ t: 'Demand whatever they have', sub: 'A little gold, a little hatred', off: S.sites[site].shook === S.day, go: () => { S.sites[site].shook = S.day; const g = Math.round(8 + a.wealth * .3); gold(g); shift(i, { hate: 4, dread: 1, trust: -2 }); return R('local:' + i, `They empty their pockets into a cart. It comes to ${g} gold and one very good pie.`, end()); } });
    opts.push({ t: 'Ask what people are saying', go: () => R('local:' + i, rumour(i), end()) }); opts.push(end('Take flight'));
    return N_(who, a.belief > 50 ? 'They don’t run. A few of them are holding tools in a way that isn’t about farming.' : a.hate > 50 ? 'Shutters close all down the street. Someone has painted a dragon on the well with a line through it.' : a.trust > 50 ? 'A child waves. She’s pulled indoors, but not quickly.' : 'Everyone has found a reason to be looking at the ground.', opts);
  }
  if (a.broken) { opts.push(end('Take flight')); return N_('local:' + i, 'There is no throne room now. A few people are sorting bricks into piles. They stop when you land, and wait, and when you do nothing they start again.', opts); }
  if (!a.tribute) opts.push({ t: 'Kneel, and pay me tribute', sub: tributeScore(i) > 40 ? 'They look ready to give in' : 'They don’t fear you enough yet', go: () => demandTribute(i) ? R(P0(i), { hum: 'Then we pay. Every fifth day. I’ll call it a road tax. God help me, it might even fix the roads.', dwf: 'Agreed, and carved. Every fifth day. We’re never late. Remember that we also never forget.', elf: 'Gold. It was always gold with your kind. Take it. Leaves are worth more.', gob: 'Tribute? Protection money! I INVENTED protection money. Fine. Fine!', kob: 'We thought you’d never ask.' }[i]) : R(P0(i), { hum: 'No. You’ve given me no reason but your size, and I’ve met large men before.', dwf: 'For what? We’ve seen no ledger of damages. Come back when you’ve done some.', elf: 'No. You will have to do something terrible first, and I don’t think you want to yet.', gob: 'Ooh, no. If I paid everyone who LOOKED scary I’d be broke.', kob: 'We… would, O Flame. But the hatchlings are hungry.' }[i]) });
  else opts.push({ t: 'Forgive them the tribute', sub: `Give up ${tributeOf(i)} gold every fifth day for their goodwill`, go: () => { a.tribute = 0; shift(i, { trust: 24, hate: -24, dread: -10 }); return R(P0(i), 'There is a long silence while everyone looks for the trick.'); } });
  if (typeof foodTopics === 'function') opts.push(...foodTopics(i));
  if (typeof raidTopics === 'function') opts.push(...raidTopics(i));
  opts.push({ t: 'Whisper something about a rival', sub: 'Turn them against another nation', go: () => pickNation(i, 'About whom?', x => whisper(i, x)) });
  opts.push({ t: 'Push them toward war', sub: 'Or toward peace', go: () => warMenu(i) });
  if (!a.pact && !a.puppet) opts.push({ t: 'Offer your protection', sub: 'Trust grows. Burning them afterwards is treachery', go: () => { a.pact = 1; shift(i, { trust: 14, hate: -8, dread: -3 }); return R(P0(i), { hum: 'Protection from what, exactly? …No. I’ll take it. I’ll just keep one eye open.', dwf: 'A mutual defence clause. With teeth. Carve it.', elf: 'Your mother offered us the same. She meant it, too, for a while.', gob: 'We’re under the DRAGON! Tell everyone! Tell people we owe money to!', kob: 'We were already… yes. Yes, thank you, O Flame.' }[i]); } });
  opts.push({ t: 'Give them gold', sub: S.gold < 100 ? 'You need 100 gold' : '100 gold for their goodwill', off: S.gold < 100, go: () => { gold(-100); shift(i, { trust: 11, hate: -9, wealth: 5 }); return R(P0(i), i === 'gob' ? 'What’s wrong with it? Is it cursed? It’s cursed. We’ll take it.' : 'You are giving us… I see. The scribe would like that said again, slowly.'); } });
  opts.push({ t: 'Threaten them', sub: 'More fear, more hatred', go: () => { const bold = a.belief > 50; shift(i, bold ? { belief: 4, hate: 5 } : { dread: 9, hate: 6, trust: -7 }); return R(P0(i), bold ? 'You finish speaking. Nobody has moved. Somebody at the back, very quietly, laughs.' : 'You don’t raise your voice. You breathe out, a little, and the banners behind the throne begin to smoke.'); } });
  opts.push(end('Take flight'));
  return N_(P0(i), GREET[i][mood(i)], opts);
}
const P0 = i => i === 'hum' && nat('hum').puppet && S.flags.osric && S.flags.tam !== 'lair' ? 'osric' : i === 'dwf' && nat('dwf').puppet ? 'hroth' : i === 'elf' && nat('elf').puppet ? 'faelar' : N[i].who;
function pickNation(i, text, f, filter = () => true) { return N_(P0(i), text, [...nameList(i).filter(filter).map(x => ({ t: N[x].name, sub: `They are ${relWord(rel(i, x))}`, go: () => f(x) })), end('Never mind')]); }
function whisper(i, x) {
  const proof = S.letters.filter(l => l.type === 'plot' && l.x === i && l.a === x)[0];
  const say_ = (t, p, extra) => { const ok = tellLie(i, x, p); if (extra) extra(); return R(P0(i), ok ? pick([`${N[x].name}. Of course. It was always going to be ${N[x].name}.`, 'I didn’t want to believe that. It’s surprising how easy it was.', 'Leave us. We have some letters to write, and none of them are friendly.']) : pick([`Strange. ${N[x].name} said you would come and tell me exactly that.`, 'You tell it well. You’ve had practice, I think.', 'And you’re telling me this out of kindness? You?'])); };
  const o = []; const odds = p => { const c = lieChance(i, x, p); return c > 75 ? 'They’ll very likely believe it' : c > 50 ? 'They’ll probably believe it' : c > 30 ? 'A risky lie' : 'They would see through it'; };
  if (proof) o.push({ t: 'Show them the war plan you intercepted', sub: 'It’s even true', go: () => say_('', 1, () => { S.letters = S.letters.filter(l => l !== proof); shift(i, { trust: 10 }); }) });
  o.push({ t: `“${N[x].name} is planning to attack you”`, sub: odds(0), go: () => say_('', 0) });
  o.push({ t: `“${N[x].name} pays me to stay away from them”`, sub: odds(.1), go: () => say_('', .1, () => shift(x, { belief: -1 })) });
  o.push(end('Say nothing after all')); return N_(P0(i), `${cap(N[x].folk)}? What about them?`, o);
}
function warMenu(i) {
  const w = atWar(i), o = [];
  if (w) { const x = otherOf(w, i); if (!nat(i).pledge) o.push({ t: `Promise to fight beside them against ${N[x].name}`, sub: 'They’ll count on it. So will everyone watching', go: () => { nat(i).pledge = 1; shift(i, { trust: 12 }); const both = nat(x).pledge; return R(P0(i), both ? 'Then it’s won! …Why is your kobold making that face?' : 'Then it’s won. I’ll tell the captains to leave room for your wings.'); } });
    o.push({ t: 'Order them to make peace', sub: 'Needs fear or trust. Peace has its own dangers', go: () => { if (nat(i).dread + nat(i).trust > 95 || nat(i).puppet) { changeRel(i, x, 18); shift(i, { trust: 5 }); shift(x, { trust: 5 }); endWar(w, `You ended the war between ${N[i].name} and ${N[x].name}. They have a good deal of free time now.`); return R(P0(i), 'It will be done tonight. My soldiers will be glad. They’ll wonder what to do next.'); } shift(i, { trust: -3 }); return R(P0(i), 'It has gone too far for that, and you haven’t gone far enough.'); } }); }
  else for (const x of nameList(i).filter(x => !atWar(x))) o.push({ t: `March on ${N[x].name}`, sub: `They are ${relWord(rel(i, x))}`, go: () => incite(i, x) ? R(P0(i), `${N[x].name}. Yes. I’ve wanted someone to say it out loud.`) : R(P0(i), 'My people would die of that, and you’d watch. No.') });
  o.push(end('Never mind')); return N_(P0(i), w ? `We’re already at war with ${N[otherOf(w, i)].name}, if you hadn’t noticed the smoke.` : 'You want somebody to fight. Whom did you have in mind?', o);
}
function rumour(i) {
  const o = []; for (const x of others(i)) { const r = rel(i, x); if (r < -55) o.push(`“If ${N[x].name} sends one more rider, we’re sending back the horse.”`); if (r > 20) o.push(`“My cousin married into ${N[x].name}. Lovely people, it turns out. Nobody ever told us.”`); }
  if (nat(i).belief > 30) o.push('“They say it limps. They say that if you know where to look, it limps.”'); if (nat(i).belief > 50) o.push('“Five banners. That’s all my gran would ever say. Five banners, and she’d hold up her hand like this.”');
  const m = IDS.slice().sort((p, q) => nat(q).might - nat(p).might)[0]; o.push(`“Biggest army these days? ${N[m].name}. By a long way.”`);
  if (S.wars[0]) o.push(`“It’s ${N[S.wars[0].a].name} and ${N[S.wars[0].b].name} now. As long as it’s not us.”`); return pick(o);
}
// ---- the letter in your claws -------------------------------------------------
function courierNode(c) {
  if (c.type === 'intro') return introRider(c);
  const L = LETTER[c.type], A = N[c.a], B = N[c.b], onward = f => { c.forged = f; c.held = 0; };
  const gone = () => { S.couriers = S.couriers.filter(k => k !== c); };
  return { name: 'A royal rider', ...N_('local:' + c.a, `The rider from ${A.name} is upside down and very polite. In the satchel, for ${B.name}, is ${L.name}. ${L.f(c.a, c.b, c.x)}`, [
    { t: 'Burn it and send the rider home', sub: 'It never arrives. The rider talks, a little', go: () => { gone(); shift(c.a, { hate: 3, belief: c.type === 'plea' ? 2 : 0 }); if (c.type === 'plea') say(`One letter fewer. ${B.name} still thinks it’s alone.`, 'nib', 'lie'); } },
    { t: 'Forge an insult in its place', sub: `Sour ${A.name} and ${B.name}, if nobody spots the handwriting`, go: () => { onward(1); say('I did the signature. I put a little face in the O.', 'nib', 'lie'); } },
    ...(c.type === 'plot' ? [{ t: 'Keep it as proof', sub: `Show it to ${N[c.x].name}. The rider vanishes`, go: () => { gone(); S.letters.push({ type: 'plot', a: c.a, b: c.b, x: c.x }); shift(c.a, { hate: 2 }); say(`Proof that ${A.name} means to attack ${N[c.x].name}. In writing! People should never write things down.`, 'nib', 'lie'); } }] : []),
    { t: 'Eat the rider', sub: 'No letter, no witness', go: () => { gone(); S.kills++; if (typeof feed === 'function') feed(10); if (rnd() < .3) { shift(c.a, { hate: 8, dread: 5 }); say(`${A.name} found the horse. They can guess the rest.`, 'nib', 'omen'); } else say('Nobody saw. The horse saw. The horse won’t say anything.', 'nib', 'lie'); } },
    { t: 'Let them ride on', go: () => onward(0) }]) };
}
// ---- the lair ----------------------------------------------------------------
function lairNode() {
  if (S.intro) return R('nib', S.intro === 'trek' ? `So far: ${S.trek.length ? S.trek.map(k => ({ kob: 'the kobolds were told you were alive', gob: 'the rider was paid in old dragon silver', hum: 'the letter came through a locked palace', dwf: 'the paper’s bark and the ink’s ancient' }[k])).filter(Boolean).join('; ') : 'five letters, one hand, no name'}. The marker shows where’s next.` : 'They’re still out there, boss. On the LAWN.', end('Take flight'));
  if (S.raid) return N_('nib', 'They’re HERE, boss! Up! Up! Get the ones with sacks!', [end('Take flight')]);
  const o = []; if (S.nibGone) o.push(...hatNode().opts); if (S.captives.length) o.push({ t: 'See the prisoners', story: 1, sub: `${cap(WORDS[S.captives.length])} in the cage`, go: cageNode }); const due = PERK_AT.filter(g => S.hoardPeak >= g).length - S.perks.length;
  if (S.march && S.march.on) return N_('nib', 'They’re all over the mountain! Get UP there!', [end('Take flight')]);
  if (due > 0) o.push({ t: 'Grow', story: 1, sub: 'The hoard has changed you. Choose how', go: () => N_('nib', 'You were bigger when you woke up this morning. I measured. It’s the gold, isn’t it? It gets into you.', PERKS.filter(p => !S.perks.includes(p.id)).map(p => ({ t: p.name, sub: p.d, go: () => { S.perks.push(p.id); return R('nib', 'I felt that from over here. Do it again.'); } }))) });
  for (const k of ['hoard', 'ash', 'hand', 'god']) if (ENDINGS[k].ok() && !S.ended.includes(k)) o.push({ t: `Claim your ending: ${ENDINGS[k].name}`, story: 1, sub: 'You can keep playing afterwards', go: () => { finish(k); } });
  const near_ = (S.armies || []).filter(a => a.host).length; if (near_) o.push({ t: 'Where are their columns?', story: 1, sub: 'On the map, and on the road', go: () => R('nib', S.armies.filter(a => a.host).map(a => `${N[a.n].name}: ${a.men}`).join('. ') + '. Each one’s alone until they get here. I’d go and say hello, separately.', { t: 'Good', go: lairNode }) });
  o.push({ t: 'Sleep until morning', sub: 'Heals you. One day passes, and you wake hungrier', go: () => { const v = nightVisit(1); if (v) return v; sleep(1); return lairNode(); } });
  o.push({ t: 'Sleep for five days', sub: S.battle || S.moot || S.march || (S.armies || []).some(a => a.st !== 'home') ? 'Not now. Something is about to happen' : 'The world carries on without you. You’ll wake very hungry', off: !!(S.battle || S.moot || S.march || (S.armies || []).some(a => a.st !== 'home')), go: () => { const v = nightVisit(5); if (v) return v; sleep(5); return lairNode(); } });
  o.push({ t: 'Send Nib to listen at a throne', sub: S.flags.skritSpy ? 'Free, with Skrit’s people' : '40 gold. Learn what a ruler really thinks', off: !!S.nibGone || !S.flags.skritSpy && S.gold < 40, go: () => N_('nib', 'I’m very small and I have a hat. Where am I going?', [...IDS.filter(alive).map(i => ({ t: N[i].name, go: () => { if (!S.flags.skritSpy) gold(-40); S.spied[i] = S.day; return R('nib', spyReport(i), { t: 'Anything else?', go: lairNode }); } })), { t: 'Nowhere', go: lairNode }]) });
  o.push(end('Take flight'));
  const t = S.march ? `${Math.max(0, S.march.day - S.day)} day${S.march.day - S.day === 1 ? '' : 's'} until they come. ${list(S.march.who.map(i => N[i].name))}. If some of them were busy fighting each other, there’d be fewer. I’m only saying.` : S.moot ? 'They’re meeting at the Old Stones. Are you going? I’d go. I’d go right now.' : pick(['Welcome home, boss. I’ve arranged the gold by how it sounds.', 'You smell of village. Good village?', 'Quiet day. The goats are nervous, but they’re goats.', `Day ${S.day} since you woke. Nobody’s killed us yet!`]);
  return S.nibGone ? N_('hat', hatNode().text, o) : N_('nib', t, o);
}
function sleep(n) { for (let k = 0; k < n; k++) { nextDay(true); S.food = Math.max(4, S.food - 11); if (S.battle || S.moot || S.march) { S.hp = Math.max(S.hp, maxHp() * .8); break; } } S.hp = Math.min(maxHp(), S.hp + (n > 1 ? 1e4 : 350)); S.clock = .22; if (typeof onSlept === 'function') onSlept(); }
function spyReport(i) {
  const a = nat(i), w = (v, l) => l[Math.min(l.length - 1, Math.floor(v / (100 / l.length)))];
  const foe = others(i).sort((p, q) => rel(i, p) - rel(i, q))[0], fr = others(i).sort((p, q) => rel(i, q) - rel(i, p))[0];
  return `${WHO[P0(i)].name.split(' ').slice(0, 2).join(' ')} ${w(a.dread, ['isn’t scared of you', 'worries about you', 'sleeps badly because of you', 'jumps at every shadow'])}, and ${w(a.hate, ['doesn’t hold much against you', 'has a list of things you did', 'would like you dead', 'talks about you being dead over breakfast'])}. ${w(a.belief, ['They think you can’t be killed.', 'Someone asked at dinner whether you bleed. They were told to be quiet.', 'They’ve started asking the other nations careful questions.', 'They think it can be done. They only need company.', 'They have a plan with a drawing of you on it.'])} The army is ${w(a.might, ['a few men and a dog', 'thin', 'ready', 'very large'])}. They’d fight ${N[foe].name} tomorrow. They’d listen to ${N[fr].name}.`;
}
// ---- the moot ------------------------------------------------------------------
function mootNode() {
  const who = members(); if (who.length < 2) return N_('nib', 'There’s hardly anyone here. A few of them are pretending they came for a picnic.', [{ t: 'Watch them leave', go: () => { S.moot = null; } }]);
  const pairs = []; for (const a of who) for (const b of who) if (a < b) pairs.push([a, b]); pairs.sort((p, q) => rel(...p) - rel(...q)); const [a, b] = pairs[0];
  const proof = S.letters.find(l => who.includes(l.a) && who.includes(l.x)), poor = who.slice().sort((p, q) => nat(p).wealth - nat(q).wealth)[0], out = S.gold;
  const leave = i => shift(i, { belief: -34 });
  const o = [];
  if (S.flags.e_truth && S.flags.tree === 'heard' && IDS.every(i => nat(i).trust >= 45 && !nat(i).broken)) o.push({ t: 'Tell them the truth. All of it', story: 1, sub: 'Every nation here has some reason to trust you', go: () => { S.moot = null; shiftAll({ hate: -100, trust: 60, belief: -30 }); finish('sixth'); } });
  if (proof) o.push({ t: `Drop the war plan on the table`, sub: `${N[proof.a].name} was going to attack ${N[proof.x].name}`, go: () => { S.letters = S.letters.filter(l => l !== proof); changeRel(proof.a, proof.x, -60); leave(proof.a); leave(proof.x); S.moot = null; startWar(proof.x, proof.a); return R(P0(proof.x), 'Is this your seal? Is this YOUR SEAL?'); } });
  const c = clamp(45 - rel(a, b) * .5 + (has('tongue') ? 22 : 0) + (S.flags.spymaster ? 12 : 0) - S.lies * 5, 10, 92);
  o.push({ t: `Ask ${N[a].name} what ${N[b].name} was promised`, sub: c > 60 ? 'They already half suspect each other' : 'They’re closer than they were. A gamble', go: () => { S.moot = null; if (rnd(100) < c) { changeRel(a, b, -40); leave(a); leave(b); return R(P0(a), `Promised? Nobody said anything about ${N[b].name} being PROMISED anything.`); } S.lies++; who.forEach(i => shift(i, { belief: 8 })); S.march = { day: S.day + 6, who }; return R(P0(b), 'There. You see? That is what it’s afraid of. It came all this way because it’s afraid. We march in six days.'); } });
  o.push({ t: `Buy ${N[poor].name} out of it`, sub: out < 400 ? 'You need 400 gold' : '400 gold', off: out < 400, go: () => { gold(-400); leave(poor); shift(poor, { trust: 15 }); others(poor).forEach(i => changeRel(poor, i, -18)); S.moot = null; const left = members(); if (left.length >= 3) S.march = { day: S.day + 6, who: left }; return R(P0(poor), 'We’ve remembered a prior engagement. It’s, ah. It’s all of them. All the engagements.'); } });
  o.push({ t: 'Burn the stones and everyone on them', sub: 'Terrible. And it will prove them right', go: () => { S.moot = null; who.forEach(i => shift(i, { hate: 35, dread: 24, might: -12, belief: -6 })); shiftAll({ belief: 6 }); if (who.length >= 3) S.march = { day: S.day + 8, who }; return R('nib', 'Some of them got away. They were… carrying each other, boss. Different ones. An elf had a goblin on her back.'); } });
  o.push({ t: 'Only look at them, and leave', sub: 'Let them know that you know', go: () => { who.forEach(i => shift(i, { dread: 10, belief: 2 })); } });
  return N_(P0(who[0]), `${list(who.map(i => N[i].name))}. Their guards are mixed together and nobody is fighting. As you land the talking stops, and ${WORDS[who.length]} rulers look up at you, with the same expression.`, o);
}
