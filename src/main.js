import './style.css';
import {REALMS,ROOST,WORLD_LIMIT,newWorld,advance,summary,faction,relation,currentWars,meet,diplomacy,ACTIONS,damageArmy,damageSettlement,roar,posture,distance} from './sim.js';
import {createScene,height,surfaceHeight} from './world.js';
import {createInput} from './input.js';

const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),SAVE='dragonmight-save-v1',DAY_SECONDS=20;
const canvas=$('world');let view;
try{view=createScene(canvas);}catch(error){$('start').classList.add('hidden');$('error').classList.remove('hidden');$('errorText').textContent='DragonMight requires a browser with WebGL 2 enabled. '+error.message;throw error;}
const input=createInput(canvas);
let state=newWorld(),player=initialPlayer(),active=false,paused=false,panel=null,speed=1,now=performance.now(),hudTimer=0,saveTimer=0,fireTimer=0,roarCooldown=0,alertTimer=null,lastEvent='',courtId=null,reply='';
const realm=id=>REALMS.find(r=>r.id===id);
function initialPlayer(){return{x:0,z:-395,y:height(0,-395)+33,yaw:0,pitch:-.12,bank:0,flying:true,landing:false,speed:0};}
function readSave(){try{const s=JSON.parse(localStorage.getItem(SAVE));return s?.state?.version===1&&s?.player&&Number.isFinite(s.state.time)&&Number.isFinite(s.player.x)?s:null;}catch{return null;}}
const initialSave=readSave();if(initialSave)$('continue').hidden=false;
function persist(){if(!active)return;try{localStorage.setItem(SAVE,JSON.stringify({state,player}));}catch{}}
window.addEventListener('pagehide',persist);document.addEventListener('visibilitychange',()=>{if(document.hidden){persist();now=performance.now();}});
function toast(message,danger=false){$('alert').textContent=message;$('alert').className='show'+(danger?' danger':'');clearTimeout(alertTimer);alertTimer=setTimeout(()=>$('alert').className='',4200);}
function start(saved=false){if(saved&&initialSave){state=initialSave.state;player={...initialPlayer(),...initialSave.player};}else{state=newWorld();player=initialPlayer();}player.y=Math.max(player.y,surfaceHeight(player.x,player.z)+3.1);active=true;paused=false;panel=null;courtId=null;lastEvent='';$('start').classList.add('hidden');$('modalBackdrop').classList.add('hidden');$('panel').classList.add('hidden');$('pause').textContent='Ⅱ';toast('The Five Realms await. Fly toward a banner to request an audience.');updateHud();persist();}
$('awaken').addEventListener('click',()=>start(false));$('continue').addEventListener('click',()=>start(true));
$('modalBackdrop').classList.remove('hidden');
function nearestPlace(){let best={...ROOST,name:"Dragon's Roost",id:'roost',color:'#e8c186',d:distance(player,ROOST)};for(const r of REALMS){const d=distance(player,r);if(d<best.d)best={...r,d};}return best;}
function audience(){const p=nearestPlace(),alt=player.y-height(player.x,player.z);return p.d<72&&alt<48?p:null;}
function target(){
  const list=[...state.armies.map(a=>({...a,type:'army',name:realm(a.faction).short+' host',color:realm(a.faction).color})),...REALMS.map(r=>({...r,type:'settlement'}))];
  const alt=player.y-height(player.x,player.z);
  if(alt>83)return null;
  let best=null;for(const r of list){const dx=r.x-player.x,dz=r.z-player.z,d=Math.hypot(dx,dz);if(d>84||d<.1)continue;const dot=(Math.sin(player.yaw)*dx+Math.cos(player.yaw)*dz)/d;if(dot<.72&&d>15)continue;const score=d+(1-dot)*60+(r.type==='settlement'?12:0);if(!best||score<best.score)best={...r,d,score};}
  return best;
}
function canAct(){return active&&!paused&&!panel&&!state.defeated;}
function togglePause(){if(!active)return;if(panel){closePanel();return;}paused=!paused;$('pause').textContent=paused?'▶':'Ⅱ';if(paused)toast('World paused');}
function changeSpeed(){if(!active)return;speed=speed===1?3:speed===3?6:1;$('speed').textContent=speed+'×';toast('World time '+speed+'×');}
function flight(){if(!canAct())return;if(player.flying){player.landing=!player.landing;toast(player.landing?'Descending to land':'Landing cancelled');}else{player.flying=true;player.landing=false;player.y=surfaceHeight(player.x,player.z)+5;toast('Take flight');}}
input.actions.pause=togglePause;input.actions.speed=changeSpeed;input.actions.flight=flight;
input.actions.roar=()=>{if(!canAct()||roarCooldown>0)return;roarCooldown=5;const n=roar(state,player.x,player.z);toast(n?'Your roar shakes nearby hosts and settlements.':'Your roar rolls across the valley.');};
input.actions.interact=()=>{if(!canAct())return;const a=audience();if(!a){toast('Approach a capital or your roost and descend for an audience.');return;}if(a.id==='roost')openPanel('map');else{meet(state,a.id);courtId=a.id;reply='';openPanel('court');}};
input.actions.mapToggle=()=>{if(!active)return;if(panel==='map'){closePanel();return;}openPanel('map');};
$('panelClose').addEventListener('click',closePanel);
$('modalBackdrop').addEventListener('click',()=>{if(active&&panel)closePanel();});
function openPanel(name){panel=name;$('panel').classList.remove('hidden');$('modalBackdrop').classList.remove('hidden');renderPanel();persist();}
function closePanel(){if(state.defeated)return;panel=null;courtId=null;$('panel').classList.add('hidden');$('modalBackdrop').classList.add('hidden');}
function pEl(tag,text='',cls=''){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
function detail(parent,a,b){const div=pEl('div','','detail-row');div.append(pEl('span',a),pEl('span',b));parent.append(div);}
function renderPanel(){
  const body=$('panelBody');body.replaceChildren();$('panelClose').style.display=state.defeated?'none':'';
  if(panel==='court'){
    const r=realm(courtId),f=faction(state,courtId);$('panelEyebrow').textContent=r.people.toUpperCase()+' • ROYAL AUDIENCE';$('panelTitle').textContent=r.name;
    const top=pEl('div','','court-summary'),badge=pEl('div','♜','herald'),desc=pEl('div');badge.style.background=r.color;desc.append(pEl('b',r.leader),pEl('div',posture(state,r.id)+' · '+r.doctrine,'muted'));top.append(badge,desc);body.append(top);
    body.append(pEl('p',f.resentment>55?'“You arrive with much power, dragon. Let us hope you bring wisdom as well.”':f.trust>55?'“Our court remembers your kindness. What brings you to our walls?”':'“Ancient one. The court awaits your terms.”','flavor'));
    detail(body,'Attitude',posture(state,r.id));detail(body,'Tribute',f.tribute?f.tribute+' gold every 3 days':'None');detail(body,'Protection',f.protection?'Pledged':'None');detail(body,'Treasury',Math.round(f.wealth)+' gold');
    detail(body,'At war with',currentWars(state,r.id).map(w=>realm(w.a===r.id?w.b:w.a).short).join(', ')||'No current war');
    detail(body,'Your hoard',Math.floor(state.hoard)+' gold');
    if(reply)body.append(pEl('div',reply,'response'));
    const selectRow=pEl('div','','select-row');selectRow.append(pEl('span','Rival for private warning'));const select=pEl('select');select.id='rival';for(const other of REALMS.filter(x=>x.id!==r.id)){let option=pEl('option',other.short);option.value=other.id;select.append(option);}selectRow.append(select);body.append(selectRow);
    const grid=pEl('div','','court-grid');
    for(const [key,action] of Object.entries(ACTIONS)){
      const btn=pEl('button','','court-btn');btn.append(pEl('b',action.label),pEl('span',action.detail));
      btn.disabled=(key==='tribute'&&f.tribute>0)||(key==='protect'&&f.protection)||(key==='release'&&!f.tribute)||(key==='gift'&&state.hoard<25)||(key==='spy'&&state.hoard<10)||(key==='mediate'&&!currentWars(state,r.id).length);
      btn.addEventListener('click',()=>{
        // Audience exchanges consume game time, so a player cannot spam one instantaneous action.
        if(state.time-f.lastAudience<.22){reply='Allow the court a little time after your previous decision. Return to the world or use an advance-audience turn.';renderPanel();return;}
        const res=diplomacy(state,r.id,key,select.value);reply=res.message;if(res.ok||state.time-f.lastAudience<.01)advance(state,.23);renderPanel();persist();updateHud();
      });grid.append(btn);
    }
    body.append(grid,pEl('p','An audience suspends real-time movement. Negotiated actions advance the world by a fraction of a day. Return to fly or fight.'));
  }else if(panel==='map'||panel==='defeat'){
    $('panelEyebrow').textContent=panel==='defeat'?'THE FIVE REALMS • REIGN ENDED':'THE FIVE REALMS';$('panelTitle').textContent=panel==='defeat'?'The dragon has fallen':'Realm atlas';
    if(panel==='defeat')body.append(pEl('p','Your injuries overwhelmed you. A new reign can begin, but the lessons of this one remain.'));
    const grid=pEl('div','','map-grid'),map=pEl('canvas','','big-map');map.width=420;map.height=420;grid.append(map);
    const list=pEl('div');for(const r of REALMS){const f=faction(state,r.id),line=pEl('div','','realm-row'),dot=pEl('i'),name=pEl('div');dot.style.background=r.color;name.append(pEl('b',r.short),pEl('small',r.people+' · '+(f.known?r.leader:'Unvisited')));line.append(dot,name,pEl('span',f.known?posture(state,r.id):'Unvisited','status'));list.append(line);}grid.append(list);body.append(grid);drawMap(map,false);
    const stats=summary(state);detail(body,'Day · gold',stats.day+' · '+stats.hoard);detail(body,'Tributary realms',stats.tributes+' / 5');detail(body,'Wars underway',String(stats.wars));detail(body,'Courts visited',stats.known+' / 5');
    const intel=state.coalition.assault?'The Fivefold Concord has formed and its armies are marching on your roost. Avoid a combined host.':stats.intel?'Confirmed defensive-council contacts: '+state.coalition.discovered.filter(id=>state.coalition.members.includes(id)).map(id=>realm(id).short).join(', ')+'. Intelligence is incomplete.':'No defensive coalition confirmed. Visit courts and pay informants to uncover hidden plans. Never assume peace means safety.';
    body.append(pEl('div',intel,'intel-warning'));
    body.append(pEl('h3','The chronicle'));for(const ev of state.events.slice(0,16)){const row=pEl('div','','log-entry');row.append(pEl('time','DAY '+ev.day),pEl('span',ev.text));body.append(row);}
    const actions=pEl('div','','panel-actions'),save=pEl('button','Save reign'),restart=pEl('button','New reign');save.addEventListener('click',()=>{persist();toast('Reign saved on this device.');});restart.addEventListener('click',()=>{if(confirm('Begin a fresh reign? This replaces your local save.')){state=newWorld();player=initialPlayer();roarCooldown=0;fireTimer=0;state.defeated=false;paused=false;panel=null;courtId=null;closePanel();lastEvent='';toast('The ancient dragon awakens again.');persist();updateHud();}});actions.append(save,restart);body.append(actions);
  }
}
function mapXY(x,z,w,h,pad){return [pad+(x+WORLD_LIMIT)/(WORLD_LIMIT*2)*(w-2*pad),pad+(z+WORLD_LIMIT)/(WORLD_LIMIT*2)*(h-2*pad)];}
function drawMap(el,small=true){
  const ctx=el.getContext('2d');if(!ctx)return;const w=el.width,h=el.height,pad=small?17:32;ctx.clearRect(0,0,w,h);ctx.fillStyle='#263d32';ctx.fillRect(0,0,w,h);
  const pt=(x,z)=>mapXY(x,z,w,h,pad);
  // Region atmosphere, roads, and the principal river.
  for(const r of REALMS){const [x,z]=pt(r.x,r.z);ctx.beginPath();ctx.arc(x,z,small?22:55,0,Math.PI*2);ctx.fillStyle=r.color+'23';ctx.fill();}
  ctx.strokeStyle='#77a6a4';ctx.lineWidth=small?2:4;ctx.beginPath();for(let z=-380;z<560;z+=10){let x=-42+72*Math.sin(z/170)+29*Math.sin(z/65);const [a,b]=pt(x,z);if(z===-380)ctx.moveTo(a,b);else ctx.lineTo(a,b);}ctx.stroke();
  ctx.strokeStyle='#c3b18a75';ctx.lineWidth=small?1:2;ctx.setLineDash([4,5]);const crown=realm('crown');for(const r of REALMS.filter(r=>r.id!=='crown')){ctx.beginPath();ctx.moveTo(...pt(r.x,r.z));ctx.lineTo(...pt(crown.x,crown.z));ctx.stroke();}ctx.setLineDash([]);
  const [rx,rz]=pt(ROOST.x,ROOST.z);ctx.fillStyle='#e9be78';ctx.beginPath();ctx.moveTo(rx,rz-6);ctx.lineTo(rx+6,rz+7);ctx.lineTo(rx-6,rz+7);ctx.closePath();ctx.fill();
  if(!small){ctx.font='12px system-ui';ctx.fillStyle='#efdab1';ctx.textAlign='center';ctx.fillText('Dragon’s Roost',rx,rz-11);}
  for(const r of REALMS){const [x,z]=pt(r.x,r.z);ctx.fillStyle=r.color;ctx.fillRect(x-4,z-4,8,8);ctx.strokeStyle='#14241d';ctx.strokeRect(x-4,z-4,8,8);if(!small){ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillStyle='#e8e0d1';ctx.fillText(r.short,x,z+19);}}
  for(const a of state.armies){const [x,z]=pt(a.x,a.z);ctx.fillStyle=realm(a.faction).color;ctx.beginPath();ctx.arc(x,z,small?2.4:4.1,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#1a251e';ctx.lineWidth=1;ctx.stroke();}
  const [px,pz]=pt(player.x,player.z);ctx.save();ctx.translate(px,pz);ctx.rotate(-player.yaw);ctx.fillStyle='#fdf0d2';ctx.strokeStyle='#232619';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(0,small?7:10);ctx.lineTo(small?4:6,-5);ctx.lineTo(0,-2);ctx.lineTo(small?-4:-6,-5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  ctx.font='9px system-ui';ctx.fillStyle='#eee2c8';ctx.textAlign='center';ctx.fillText('N',w/2,11);
}
const pins=new Map();
function updatePins(){
  const list=[{...ROOST,id:'roost',name:'Dragon’s Roost',color:'#e7bd7a',d:45},...REALMS.map(r=>({...r,d:34})),...state.armies.map(a=>({...a,name:realm(a.faction).short+' · '+Math.ceil(a.troops),color:realm(a.faction).color,d:8}))];
  for(const r of list){let pin=pins.get(r.id);if(!pin){pin=pEl('div','','world-pin');const dot=pEl('i');dot.style.background=r.color;const label=pEl('span');pin.append(dot,label);$('pins').append(pin);pins.set(r.id,pin);}pin.lastChild.textContent=r.name;
    const pos=view.screen(r.x,height(r.x,r.z)+r.d,r.z),visible=!panel&&active&&pos.visible&&distance(player,r)<(r.faction?195:500);
    pin.style.display=visible?'block':'none';if(visible){pin.style.left=pos.x+'px';pin.style.top=pos.y+'px';}}
  for(const [id,pin] of pins)if(!list.some(r=>r.id===id)){pin.remove();pins.delete(id);}
}
function updateHud(){
  const stat=summary(state),place=nearestPlace(),alt=Math.max(0,player.y-height(player.x,player.z));
  $('region').textContent=place.d<112?place.name:(player.z<-140?'Northern Highlands':Math.abs(player.x)<165?'River March':'The Five Realms');
  $('hp').style.width=state.dragon.hp+'%';$('hpValue').textContent=Math.ceil(state.dragon.hp);$('breath').style.width=state.dragon.breath+'%';$('breathValue').textContent=Math.floor(state.dragon.breath);
  $('day').textContent='DAY '+stat.day;$('hoard').textContent=stat.hoard;
  const near=audience(),aim=target();$('interact').disabled=!near||!canAct();$('interactText').textContent=near?.id==='roost'?'Roost':'Audience';$('flightText').textContent=player.landing?'Cancel':player.flying?'Land':'Fly';$('roar').disabled=roarCooldown>0||!canAct();
  $('prompt').textContent=!active||panel?'':near?(near.id==='roost'?'Enter your roost':'Audience available · '+near.short):place.d<80&&alt>48?'Descend for audience':player.landing?'Descending…':'';
  $('target').textContent=active&&!panel&&aim?aim.name+' · '+Math.round(aim.d)+' m':'';$('aim').classList.toggle('locked',!!aim);
  drawMap($('minimap'));$('dispatchText').replaceChildren(...state.events.slice(0,2).map(ev=>{const d=pEl('div','','dispatch-item');d.append(pEl('small','D'+ev.day),document.createTextNode(ev.text));return d;}));
  if(active&&state.events[0]&&state.events[0].text!==lastEvent){const ev=state.events[0];if(lastEvent&&['danger','battle','betrayal','tribute'].includes(ev.type))toast(ev.text,ev.type==='danger'||ev.type==='betrayal');lastEvent=ev.text;}
}
function updatePlayer(dt,c){
  player.yaw+=(c.turn*1.75)*dt+c.mouseX*.006;
  player.pitch=clamp(player.pitch+c.pitch*.95*dt-c.mouseY*.005,-.85,.85);
  if(Math.abs(c.pitch)<.02&&Math.abs(c.mouseY)<.1)player.pitch*=Math.pow(.8,dt);
  player.bank=clamp(-c.turn*.32-c.strafe*.09,-.45,.45);
  const maxSpeed=player.flying?(player.landing?28:72):21;
  const forward=c.forward*(player.flying?(c.forward<0?.48:1):1)*maxSpeed,strafe=c.strafe*maxSpeed*.62;
  const desired=Math.hypot(forward,strafe);player.speed+=(desired-player.speed)*Math.min(1,dt*4);
  player.x=clamp(player.x+(Math.sin(player.yaw)*forward+Math.cos(player.yaw)*strafe)*dt,-WORLD_LIMIT,WORLD_LIMIT);
  player.z=clamp(player.z+(Math.cos(player.yaw)*forward-Math.sin(player.yaw)*strafe)*dt,-WORLD_LIMIT,WORLD_LIMIT);
  const ground=surfaceHeight(player.x,player.z);
  if(player.flying){
    if(player.landing){player.y-=dt*24;if(player.y<ground+3.6){player.y=ground+3.05;player.landing=false;player.flying=false;player.pitch=0;}}
    else player.y+=dt*(c.lift*34+Math.max(0,c.forward)*player.pitch*42);
    if(player.flying)player.y=clamp(player.y,ground+4,205);
  }else player.y=ground+3.05;
  if(player.y<ground+3.05)player.y=ground+3.05;
}
function combat(dt,fire){
  const d=state.dragon,nearArmy=state.armies.filter(a=>distance(player,a)<62),alt=player.y-height(player.x,player.z);
  if(fire&&d.breath>0){
    d.breath=clamp(d.breath-20*dt,0,100);fireTimer+=dt;
    if(fireTimer>=.17){const a=target();if(a){if(a.type==='army')damageArmy(state,a.id,9.5);else damageSettlement(state,a.id,5.5);}fireTimer=0;}
  }else{d.breath=clamp(d.breath+13*dt,0,100);fireTimer=0;}
  if(alt<52){
    const enemy=nearArmy.filter(a=>faction(state,a.faction).resentment>46||state.coalition.assault);
    if(enemy.length){const coordinated=state.coalition.assault&&new Set(enemy.map(a=>a.faction)).size>=4;
      const risk=enemy.reduce((n,a)=>n+a.troops/100,0)*(coordinated?3.9:.48);
      d.hp=clamp(d.hp-dt*risk,0,100);
    }else if(distance(player,ROOST)<45)d.hp=clamp(d.hp+7*dt,0,100);
    else if(!nearArmy.length)d.hp=clamp(d.hp+.20*dt,0,100);
  }
  if(d.hp<=0&&!state.defeated){state.defeated=true;paused=true;openPanel('defeat');persist();}
}
function loop(t){
  let dt=Math.min(.05,Math.max(.001,(t-now)/1000));now=t;const c=input.read(),playing=canAct(),fire=playing&&c.fire&&state.dragon.breath>2;
  if(playing){updatePlayer(dt,c);advance(state,dt*speed/DAY_SECONDS);combat(dt,fire);roarCooldown=Math.max(0,roarCooldown-dt);saveTimer+=dt;if(saveTimer>7){persist();saveTimer=0;}}
  view.update(state,player,dt,fire);
  hudTimer+=dt;if(hudTimer>.14){updateHud();updatePins();hudTimer=0;}
  requestAnimationFrame(loop);
}
window.addEventListener('resize',()=>{view.resize();updatePins();});
updateHud();view.update(state,player,.016,false);requestAnimationFrame(loop);
