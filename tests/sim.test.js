import test from 'node:test';
import assert from 'node:assert/strict';
import { newWorld,advance,diplomacy,damageArmy,damageSettlement,faction,REALMS,meet,relation } from '../src/sim.js';
test('seeded world is reproducible',()=>{const a=newWorld(81),b=newWorld(81);advance(a,18);advance(b,18);assert.deepEqual(a,b)});
test('each nation has a host, the world begins with a war',()=>{const s=newWorld();assert.equal(s.armies.length,5);assert.equal(relation(s,'crown','red').war,true)});
test('tribute, pledge and gifts have persistent consequences',()=>{const s=newWorld();const before=s.hoard;assert(diplomacy(s,'iron','tribute').ok);assert.equal(s.hoard,before+12);advance(s,.23);assert(diplomacy(s,'iron','protect').ok);assert(faction(s,'iron').protection);advance(s,.23);assert(diplomacy(s,'iron','gift').ok);assert.equal(s.hoard,before+12-25)});
test('military intervention increases fear, grievance, knowledge and breaks a pledge',()=>{const s=newWorld();diplomacy(s,'iron','protect');const f=faction(s,'iron'),fear=f.fear,grudge=f.resentment;damageArmy(s,s.armies.find(a=>a.faction==='iron').id,100);assert(f.fear>fear);assert(f.resentment>grudge);assert(!f.protection);assert(!s.armies.some(a=>a.faction==='iron'));assert(s.events.some(e=>e.type==='betrayal'))});
test('knowledge and hostility are needed for a coalition; full cooperation enables assault',()=>{const s=newWorld(12);for(const f of s.factions){f.knowledge=100;f.resentment=95;f.fear=95;f.trust=3;f.dependence=0;}for(const p of Object.values(s.relations)){p.war=false;p.affinity=40;}advance(s,60);assert.equal(s.coalition.members.length,5);assert(s.coalition.assault);assert(s.armies.every(a=>a.order==='concord'));});
test('peaceful faction relations do not cause automatic coalition formation',()=>{const s=newWorld(12);for(const f of s.factions){f.trust=90;f.resentment=0;f.fear=30;f.dependence=50;}advance(s,60);assert.equal(s.coalition.members.length,0)});
test('settlements remain bounded and can recover',()=>{const s=newWorld();damageSettlement(s,'red',200);assert.equal(faction(s,'red').fort,0);advance(s,3);assert(faction(s,'red').fort>0);assert(s.factions.every(f=>Number.isFinite(f.wealth)&&f.fort<=100))});
test('deliberate aggression and protective play diverge through normal action APIs',()=>{
  const aggressive=newWorld(7),guardian=newWorld(7);
  for(let day=0;day<40;day++){
    if(day%4===0)for(const r of REALMS){
      const a=aggressive.armies.find(a=>a.faction===r.id);if(a)damageArmy(aggressive,a.id,45);
      damageSettlement(aggressive,r.id,22);diplomacy(aggressive,r.id,'tribute');
      diplomacy(guardian,r.id,'protect');advance(guardian,.23);if(guardian.hoard>=25)diplomacy(guardian,r.id,'gift');
    }
    advance(aggressive,1);advance(guardian,1);
  }
  assert.equal(aggressive.coalition.members.length,5);
  assert(aggressive.coalition.assault);
  assert.equal(guardian.coalition.members.length,0);
});
