export const REALMS = [
  { id:'iron', name:'Ironroot Confederacy', short:'Ironroot', people:'Dwarves', leader:'Warden Brannik', color:'#a9b7cc', x:-370,z:-280, resource:'steel', doctrine:'resolve', power:1.08, ambition:.37 },
  { id:'silver', name:'Silverwood Covenant', short:'Silverwood', people:'Elves', leader:'Lady Sylvara', color:'#72c5a0', x:370,z:-265, resource:'lore', doctrine:'diplomacy', power:.95, ambition:.30 },
  { id:'crown', name:'Crownlands', short:'Crownlands', people:'Humans', leader:'King Aldren', color:'#e7c572', x:5,z:205, resource:'grain', doctrine:'expansion', power:1.12, ambition:.69 },
  { id:'red', name:'Redmarch Clans', short:'Redmarch', people:'Goblins', leader:'Chief Vekka', color:'#dc846c', x:-365,z:265, resource:'trade', doctrine:'opportunity', power:.92, ambition:.76 },
  { id:'ember', name:'Emberdeep Compact', short:'Emberdeep', people:'Kobolds', leader:'Speaker Keth', color:'#c5a0da', x:370,z:275, resource:'crystals', doctrine:'survival', power:.87, ambition:.44 }
];
export const ROOST={x:0,z:-475};
export const WORLD_LIMIT=540;
const clamp=(v,min=0,max=100)=>Math.min(max,Math.max(min,v));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const pairs=(ids)=>ids.flatMap((a,i)=>ids.slice(i+1).map(b=>[a,b]));
const key=(a,b)=>[a,b].sort().join(':');
const realm=id=>REALMS.find(f=>f.id===id);
function rand(s){s.rng=(s.rng+0x6D2B79F5)>>>0;let t=s.rng;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;}
function event(s,type,text,subjects=[]){s.events.unshift({day:Math.floor(s.time)+1,type,text,subjects});s.events=s.events.slice(0,60);}
const stats=(f,d)=>{for(const [k,v] of Object.entries(d))f[k]=clamp(f[k]+v);};
export const faction=(s,id)=>s.factions.find(f=>f.id===id);
export const relation=(s,a,b)=>s.relations[key(a,b)];
export function newWorld(seed=1407){
  const s={version:1,seed,rng:seed>>>0,time:0,hoard:110,events:[],factions:REALMS.map((r,i)=>({id:r.id,fear:26+i*3,trust:[36,44,32,29,55][i],respect:38,resentment:[20,13,25,28,10][i],dependence:12,knowledge:7,wealth:104+i*5,food:85+i*5,army:0,fort:100,tribute:0,protection:false,known:false,lastAudience:-100})),relations:{},armies:[],coalition:{members:[],readiness:0,discovered:[],assault:false},dragon:{hp:100,breath:100},battleCount:0,nextArmy:1,defeated:false};
  for(const [a,b] of pairs(REALMS.map(r=>r.id)))s.relations[key(a,b)]={a,b,affinity:rand(s)*48-28,war:false,grievance:15+rand(s)*25,warDays:0,truce:0};
  relation(s,'crown','red').affinity=-54;relation(s,'crown','red').war=true;
  relation(s,'iron','silver').affinity=-35;
  for(const r of REALMS){
    const pos=r.id==='crown'?{x:-48,z:30}:r.id==='red'?{x:-105,z:40}:r;
    spawnArmy(s,r.id,pos.x,pos.z,85+(r.id==='crown'?12:0));
  }
  event(s,'war','Crownlands and Redmarch are fighting over the River March.', ['crown','red']);
  event(s,'world','The ancient dragon awakens. Across the Five Realms, old stories become urgent again.');
  return s;
}
function spawnArmy(s,id,x,z,troops=90){
  const a={id:'army-'+s.nextArmy++,faction:id,x,z,troops,order:'garrison',target:null,tx:x,tz:z,morale:100,retreat:0};
  s.armies.push(a);faction(s,id).army=troops;return a;
}
function setWar(s,a,b,on,reason){
  const p=relation(s,a,b); if(p.war===on)return;
  p.war=on;p.warDays=0;p.truce=on?0:8;p.affinity=on?Math.min(p.affinity,-32):Math.max(p.affinity,-20);
  event(s,on?'war':'peace',realm(a).short+' and '+realm(b).short+(on?' go to war':' agree to a truce')+(reason?' — '+reason:'.'),[a,b]);
}
export function currentWars(s,id){return Object.values(s.relations).filter(p=>p.war&&(p.a===id||p.b===id));}
function enemyOf(p,id){return p.a===id?p.b:p.a;}
function dayTick(s){
  const day=Math.floor(s.time);
  for(const f of s.factions){
    const r=realm(f.id),wars=currentWars(s,f.id).length;
    f.knowledge=clamp(f.knowledge+(f.resentment>45?.9:.16)+(f.fear>65?.35:0));
    f.fear=clamp(f.fear-.5);f.resentment=clamp(f.resentment-(f.protection?.7:.25));
    f.wealth=clamp(f.wealth+3.6-wars*2.4-f.tribute*.26,0,190);
    f.food=clamp(f.food+2.5-wars*1.7,0,150);
    f.fort=clamp(f.fort+(f.wealth>30?.9:.3));
    if(f.protection && wars===0)stats(f,{trust:.45,dependence:.3});
    if(f.tribute>0 && day%3===0){
      if(f.wealth>=f.tribute && (f.fear+f.respect+f.trust*.75>f.resentment+48)){
        f.wealth-=f.tribute;s.hoard+=f.tribute;event(s,'tribute',r.short+' delivered '+f.tribute+' gold in tribute.',[f.id]);
      }else{event(s,'diplomacy',r.short+' withholds its tribute.',[f.id]);f.tribute=0;}
    }
    let a=s.armies.find(a=>a.faction===f.id);
    if(!a&& f.wealth>32){f.wealth-=12;a=spawnArmy(s,f.id,r.x,r.z,36);event(s,'army',r.short+' has raised a new host.',[f.id]);}
    if(a){
      if(distance(a,r)<65 && a.troops<100 && f.wealth>25){let n=Math.min(4,100-a.troops);a.troops+=n;f.wealth-=n*.65;}
      a.morale=clamp(a.morale+4);
    }
    f.army=a?.troops??0;
  }
  for(const p of Object.values(s.relations)){
    if(p.truce>0)p.truce--;
    if(p.war){p.warDays++;p.grievance=clamp(p.grievance+.45);
      const a=faction(s,p.a),b=faction(s,p.b);
      if((p.warDays>8 && (a.wealth<25||b.wealth<25||rand(s)<.065))||(p.warDays>23 && rand(s)<.3))setWar(s,p.a,p.b,false,'war weariness');
    }else if(!p.truce&&!s.coalition.assault){
      const a=faction(s,p.a),b=faction(s,p.b);
      const jointThreat=(a.resentment+b.resentment+a.fear+b.fear)/4;
      p.affinity=clamp(p.affinity+(jointThreat>55?.65:.08),-100,100);
      const ambition=(realm(p.a).ambition+realm(p.b).ambition)/2;
      if(day>3&&p.affinity<-24&&rand(s)<.018+ambition*.025&&jointThreat<62&&!s.coalition.members.includes(p.a)&&!s.coalition.members.includes(p.b))setWar(s,p.a,p.b,true,'border claims and old grievances');
    }
  }
  updateCoalition(s);
  if(day%4===0){
    const f=s.factions[Math.floor(rand(s)*s.factions.length)];
    if(f.known)event(s,'rumor',rumor(s,f),[f.id]);
  }
}
function rumor(s,f){
  const r=realm(f.id);
  if(s.coalition.members.includes(f.id))return 'Travelers report closed councils in '+r.short+'.';
  if(f.resentment>55)return 'Resentment simmers in '+r.short+' after recent demands.';
  if(f.protection&&f.trust>50)return r.short+' speaks warmly of the dragon’s protection.';
  if(currentWars(s,f.id).length)return r.short+' merchants report military preparations.';
  return r.short+' is gathering supplies and watching its borders.';
}
function updateCoalition(s){
  const c=s.coalition;
  for(const f of s.factions){
    const willing=f.resentment*.76+f.knowledge*.55+f.fear*.29-f.trust*.65-f.dependence*.23;
    const pledged=s.coalition.members.includes(f.id);
    if(pledged && willing<25 && !c.assault){c.members=c.members.filter(id=>id!==f.id);c.readiness=Math.max(0,c.readiness-20);event(s,'diplomacy',realm(f.id).short+' withdraws from a defensive council.',[f.id]);continue;}
    if(!pledged && willing>49 && f.knowledge>22 && rand(s)<.42){
      const blockers=c.members.filter(id=>relation(s,id,f.id).war);
      if(blockers.length){
        if(willing>68 && rand(s)<.5)for(const id of blockers)setWar(s,id,f.id,false,'a shared fear of the dragon');
        continue;
      }
      c.members.push(f.id);event(s,'rumor','Unusual diplomatic traffic is reported around '+realm(f.id).short+'.',[f.id]);
    }
  }
  if(c.members.length>=2){
    const affinities=pairs(c.members).map(([a,b])=>relation(s,a,b).affinity);
    const cohesion=affinities.reduce((a,b)=>a+b,0)/Math.max(1,affinities.length);
    c.readiness=clamp(c.readiness+(c.members.length-1)*.8+Math.max(0,cohesion)*.023);
  }else c.readiness=clamp(c.readiness-1.5);
  if(c.members.length===5&&c.readiness>=70&&!c.assault){
    c.assault=true;c.discovered=[...c.members];
    event(s,'danger','The Fivefold Concord has formed. All five hosts march on your mountain!',c.members);
  }
}
function planArmies(s){
  for(const a of s.armies){
    const r=realm(a.faction);
    if(s.coalition.assault&&s.coalition.members.includes(a.faction)){a.order='concord';a.tx=ROOST.x;a.tz=ROOST.z;a.target=null;continue;}
    if(a.retreat>0 || a.troops<15 || a.morale<25){a.order='retreat';a.tx=r.x;a.tz=r.z;a.target=null;continue;}
    const wars=currentWars(s,a.faction);
    if(wars.length){
      const enemies=s.armies.filter(b=>wars.some(p=>enemyOf(p,a.faction)===b.faction)&&b.retreat<=0);
      enemies.sort((b,c)=>distance(a,b)-distance(a,c));
      if(enemies[0]){a.order='campaign';a.target=enemies[0].id;a.tx=enemies[0].x;a.tz=enemies[0].z;continue;}
      const target=realm(enemyOf(wars[0],a.faction));a.order='raid';a.tx=target.x;a.tz=target.z;a.target=null;
    } else {a.order='patrol';a.tx=r.x+Math.sin(s.time*.36+REALMS.indexOf(r))*32;a.tz=r.z+Math.cos(s.time*.36)*32;a.target=null;}
  }
}
function resolveBattles(s,dt){
  for(let i=0;i<s.armies.length;i++)for(let j=i+1;j<s.armies.length;j++){
    const a=s.armies[i],b=s.armies[j];
    if(!relation(s,a.faction,b.faction).war||distance(a,b)>33||a.retreat>0||b.retreat>0||a.troops<=0||b.troops<=0)continue;
    const aa=a.troops,bb=b.troops;
    a.troops=Math.max(0,a.troops-dt*bb*.23*realm(b.faction).power);
    b.troops=Math.max(0,b.troops-dt*aa*.23*realm(a.faction).power);
    a.morale=clamp(a.morale-dt*10);b.morale=clamp(b.morale-dt*10);
    if(a.troops<20||b.troops<20||a.morale<24||b.morale<24){
      const loser=(a.troops+a.morale*.25)<(b.troops+b.morale*.25)?a:b,winner=loser===a?b:a;
      loser.retreat=3;loser.morale=20;s.battleCount++;
      event(s,'battle',realm(winner.faction).short+' drives '+realm(loser.faction).short+' from the field.',[winner.faction,loser.faction]);
    }
  }
}
export function advance(s,days){
  if(s.defeated||days<=0)return;
  while(days>1e-8){
    const d=Math.min(days,.08);days-=d;const prev=Math.floor(s.time);s.time+=d;
    planArmies(s);
    for(const a of s.armies){
      const dx=a.tx-a.x,dz=a.tz-a.z,dist=Math.hypot(dx,dz);
      const speed=(a.order==='retreat'?102:72)*d;
      if(dist>2&&!(a.target&&dist<20)){const m=Math.min(dist,speed)/dist;a.x+=dx*m;a.z+=dz*m;}
      a.retreat=Math.max(0,a.retreat-d);if(a.order==='retreat'&&distance(a,realm(a.faction))<25){a.morale=Math.max(a.morale,50);a.retreat=0;}
    }
    resolveBattles(s,d);
    s.armies=s.armies.filter(a=>a.troops>.1);
    if(Math.floor(s.time)>prev)dayTick(s);
    for (const f of s.factions) f.army=s.armies.find(a=>a.faction===f.id)?.troops??0;
  }
}
export function meet(s,id){const f=faction(s,id);if(!f)return false;f.known=true; if(s.coalition.members.includes(id)&&!s.coalition.discovered.includes(id)&&f.trust>42){s.coalition.discovered.push(id);event(s,'intel','An informant confirms '+realm(id).short+' is attending anti-dragon councils.',[id]);}return true;}
export const ACTIONS={
  tribute:{label:'Demand tribute',detail:'Demand 12 gold every three days. Fear may secure compliance; resentment may follow.'},
  protect:{label:'Pledge protection',detail:'Promise to shield this realm. Gain trust and obligations; breaking them carries a cost.'},
  gift:{label:'Offer aid · 25 gold',detail:'Support reconstruction and improve trust. Uses 25 gold from your hoard.'},
  mediate:{label:'Broker a truce',detail:'Press for peace in this realm’s first ongoing war. Requires respect or fear.'},
  discord:{label:'Sow distrust',detail:'Whisper a private warning about a rival. May undermine cooperation; discovery is possible.'},
  spy:{label:'Seek intelligence · 10 gold',detail:'Pay an informant to investigate closed councils.'},
  release:{label:'Remit tribute',detail:'End existing tribute obligations and ease resentment.'}
};
export function diplomacy(s,id,action,target=null){
  const f=faction(s,id),r=realm(id);if(!r||!ACTIONS[action])return{ok:false,message:'Invalid action.'};
  meet(s,id);
  if(s.time-f.lastAudience<.22)return{ok:false,message:'The ruler is considering your last words. Give the court a little time.'};
  let msg='',ok=true;
  switch(action){
    case 'tribute':{
      if(f.tribute){return{ok:false,message:'A tribute agreement is already in force.'};}
      if(f.fear+f.respect+f.trust*.6>=f.resentment+33 && f.wealth>=12){
        f.tribute=12;f.wealth-=12;s.hoard+=12;stats(f,{fear:9,respect:3,resentment:13,dependence:5});msg=r.leader+' bows. The first tribute is yours.';
      }else{stats(f,{resentment:7,respect:-4});msg=r.leader+' refuses your demand.';ok=false;}break;}
    case 'protect':
      if(f.protection)return{ok:false,message:'Your pledge is already active.'};
      f.protection=true;stats(f,{trust:14,respect:8,dependence:9,resentment:-9});msg=r.leader+' accepts your protection in good faith.';break;
    case 'gift':
      if(s.hoard<25)return{ok:false,message:'Your hoard holds less than 25 gold.'};
      s.hoard-=25;f.wealth=clamp(f.wealth+22,0,190);f.fort=clamp(f.fort+12);stats(f,{trust:12,respect:5,resentment:-12});msg=r.leader+' accepts your aid.';break;
    case 'release':
      if(!f.tribute)return{ok:false,message:'No tribute is currently owed.'};
      f.tribute=0;stats(f,{resentment:-14,trust:7});msg=r.leader+' accepts remission of the tribute.';break;
    case 'mediate':{
      const w=currentWars(s,id)[0];if(!w)return{ok:false,message:'This realm is not currently at war.'};
      const other=enemyOf(w,id),o=faction(s,other);
      if(f.fear+f.respect+f.trust*.5>67 && o.fear+o.respect+o.trust*.5>64){setWar(s,id,other,false,'at the dragon’s insistence');stats(f,{respect:7,trust:4});stats(o,{respect:5});msg='Both courts accept the truce.';}
      else{msg='The opposing ruler refuses your mediation.';ok=false;}break;}
    case 'discord':{
      if(!realm(target)||target===id)return{ok:false,message:'Select a rival realm first.'};
      const p=relation(s,id,target);
      p.affinity=clamp(p.affinity-17,-100,100);p.grievance=clamp(p.grievance+10);
      if(s.coalition.members.includes(id)&&s.coalition.members.includes(target)){s.coalition.readiness=Math.max(0,s.coalition.readiness-12);if(p.affinity<-42&&rand(s)<.6){s.coalition.members=s.coalition.members.filter(x=>x!==id);msg='Your warning opens a rift in the defensive council. ';}}
      if(rand(s)<.22){stats(f,{trust:-12,resentment:9});msg+='The rumor is challenged and your involvement suspected.';ok=false;}
      else msg+='The court takes your warning seriously.';break;}
    case 'spy':
      if(s.hoard<10)return{ok:false,message:'You need 10 gold to pay an informant.'};
      s.hoard-=10;const observed=s.coalition.members.filter(m=>m===id||relation(s,id,m).affinity>-35);
      if(observed.length){s.coalition.discovered=[...new Set([...s.coalition.discovered,...observed])];msg='Confirmed council contacts: '+observed.map(x=>realm(x).short).join(', ')+'.';}
      else msg='No credible council activity could be confirmed.';break;
  }
  f.lastAudience=s.time;event(s,action==='spy'?'intel':'diplomacy',msg,[id,...(target?[target]:[])]);return{ok,message:msg};
}
export function damageArmy(s,id,amount){
  const a=s.armies.find(a=>a.id===id);if(!a||a.troops<=0||amount<=0)return false;
  const f=faction(s,a.faction),damage=Math.min(a.troops,amount);
  a.troops=Math.max(0,a.troops-damage);f.army=a.troops;
  stats(f,{fear:damage*.22,resentment:damage*.18,knowledge:damage*.14,respect:damage*.055,trust:-damage*.06});
  a.morale=clamp(a.morale-damage*.7);
  if(f.protection){f.protection=false;stats(f,{trust:-18,resentment:16});event(s,'betrayal','You struck a host under your protection. '+realm(a.faction).short+' declares the pledge broken.',[a.faction]);}
  if(a.troops<=.1){s.armies=s.armies.filter(x=>x!==a);s.battleCount++;event(s,'battle','The dragon routs the host of '+realm(a.faction).short+'. Survivors carry the story home.',[a.faction]);}
  else if(a.morale<24)a.retreat=3;
  return true;
}
export function damageSettlement(s,id,amount){
  const f=faction(s,id);if(!f||f.fort<=0||amount<=0)return false;
  const prev=f.fort;stats(f,{fort:-amount,wealth:-amount*.4,fear:amount*.3,resentment:amount*.35,trust:-amount*.22,knowledge:amount*.18});
  if(f.protection){f.protection=false;stats(f,{trust:-18,resentment:16});event(s,'betrayal','Your protection of '+realm(id).short+' is shattered.',[id]);}
  if(prev>10&&f.fort<=10)event(s,'war',realm(id).short+' is badly damaged. Its court seeks refuge and allies.',[id]);
  return true;
}
export function roar(s,x,z){
  let hits=0;for(const a of s.armies)if(distance(a,{x,z})<95){a.morale=clamp(a.morale-25);stats(faction(s,a.faction),{fear:8,resentment:2});if(a.morale<28)a.retreat=2;hits++;}
  for(const r of REALMS)if(distance(r,{x,z})<95){stats(faction(s,r.id),{fear:8,respect:2,resentment:1});hits++;}
  if(hits)event(s,'world','The dragon’s roar echoes across nearby hosts and settlements.');
  return hits;
}
export function posture(s,id){
  const f=faction(s,id);if(s.coalition.discovered.includes(id)&&s.coalition.members.includes(id))return 'Concord contacts';
  if(f.tribute)return 'Tributary';if(f.protection && f.trust>=42)return 'Protected';
  if(f.resentment>58)return 'Resentful';if(f.fear>65)return 'Intimidated';if(f.trust>60)return 'Friendly';return 'Watchful';
}
export function summary(s){return {day:Math.floor(s.time)+1,hoard:Math.floor(s.hoard),tributes:s.factions.filter(f=>f.tribute>0).length,known:s.factions.filter(f=>f.known).length,wars:Object.values(s.relations).filter(p=>p.war).length,intel:s.coalition.discovered.filter(id=>s.coalition.members.includes(id)).length};}
