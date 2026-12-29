import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const sources = ['data.js', 'sim.js'].map(file => readFileSync(new URL('../js/' + file, import.meta.url), 'utf8'));

// The game intentionally shares global lexical state across classic scripts.
// Isolate each scenario in its own context and control randomness for repeatability.
function realm(random = 0.5) {
  const math = Object.create(Math);
  math.random = () => random;
  const context = vm.createContext({ Math: math });
  for (const source of sources) vm.runInContext(source, context);
  vm.runInContext("S = newState('Test Dragon', 2)", context);
  return code => vm.runInContext(code, context);
}

test('five distinct nations and fifteen settlements are connected by roads', () => {
  const run = realm();
  assert.equal(run('IDS.length'), 5);
  assert.equal(run('Object.keys(SITES).length'), 15);
  assert.equal(run('IDS.every(i => nat(i).wealth > 0 && SITES[N[i].cap].n === i)'), true);
  assert.equal(run('Object.keys(SITES).every(a => Object.keys(SITES).every(b => { const r = route(a,b); return r[0] === a && r.at(-1) === b; }))'), true);
});

test('an intimidating dragon can demand tribute', () => {
  const run = realm();
  assert.equal(run("demandTribute('kob')"), true);
  assert.equal(run("nat('kob').tribute"), 1);
  assert.ok(run("tributeOf('kob')") > 0);
});

test('proof increases the odds of a successful lie and success damages relations', () => {
  const run = realm(0);
  assert.ok(run("lieChance('hum','dwf',1) > lieChance('hum','dwf',0)"));
  const before = run("rel('hum','dwf')");
  assert.equal(run("tellLie('hum','dwf',1)"), true);
  assert.ok(run("rel('hum','dwf')") < before);
});

test('exposed deception increases belief in the dragon’s vulnerability', () => {
  const run = realm(0.999);
  const before = run("nat('hum').belief");
  assert.equal(run("tellLie('hum','dwf')"), false);
  assert.equal(run('S.lies'), 1);
  assert.ok(run("nat('hum').belief") > before);
});

test('unwitnessed attacks leave blame open and witnessed attacks increase hatred', () => {
  const hidden = realm();
  hidden("burnedBuilding('wexley'); leaveBurned('wexley',.4,0)");
  assert.equal(hidden('S.sites.wexley.seen'), 0);
  assert.equal(hidden('S.sites.wexley.blame'), 'none');
  const seen = realm();
  seen("burnedBuilding('wexley'); leaveBurned('wexley',.4,3)");
  assert.equal(seen('S.sites.wexley.seen'), 1);
  assert.ok(seen("nat('hum').hate") > hidden("nat('hum').hate"));
  assert.ok(seen("nat('hum').wealth") < 60);
});

test('forged correspondence damages diplomatic relations', () => {
  const run = realm(0);
  const before = run("rel('hum','dwf')");
  run("deliver({a:'hum',b:'dwf',type:'trade',forged:1})");
  assert.ok(run("rel('hum','dwf')") < before);
  assert.equal(run('S.lies'), 0);
});

test('battle results reduce the defeated army’s might', () => {
  const run = realm();
  assert.equal(run("startWar('hum','dwf')"), true);
  run("openBattle(S.wars[0]); resolveBattle(1)");
  assert.ok(run("nat('dwf').might") < 66);
  assert.equal(run('S.wars[0].fought'), 1);
});

test('coalition meeting is triggered by a shared belief that the dragon can be defeated', () => {
  const run = realm();
  run('S.day = 20; coalition(false)');
  assert.equal(run('S.moot'), null);
  run('shiftAll({belief:60}); coalition(false)');
  assert.ok(run('S.moot && S.moot.day > S.day'));
});

test('campaign state is serializable without losing political or quest data', () => {
  const run = realm();
  run("startWar('hum','dwf'); S.flags.example=1; S.gold=42");
  assert.equal(run('JSON.stringify(JSON.parse(JSON.stringify(S)))'), run('JSON.stringify(S)'));
  assert.equal(run('JSON.parse(JSON.stringify(S)).wars.length'), 1);
});
