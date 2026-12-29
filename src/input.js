const clamp=v=>Math.max(-1,Math.min(1,v));
export function stickDeadzone(x,y,deadzone=.10){
  const length=Math.hypot(x,y);
  if(length<=deadzone)return {x:0,y:0};
  const magnitude=(Math.min(1,length)-deadzone)/(1-deadzone);
  return {x:x/length*magnitude,y:y/length*magnitude};
}

// The dragon looks along +Z; screen-right in the chase camera is world -X.
// Convert horizontal input once here, keeping the on-screen knobs and vertical axes unchanged.
export function readFlightControls(state){
  const k=state.keys;
  const horizontal=v=>-clamp(v)||0;
  return {
    forward:clamp(-state.move.y+(k.has('KeyW')?1:0)-(k.has('KeyS')?1:0)),
    bank:horizontal(state.move.x+(k.has('KeyD')?1:0)-(k.has('KeyA')?1:0)),
    steer:horizontal(state.look.x+state.mouse.x+(k.has('ArrowRight')?1:0)-(k.has('ArrowLeft')?1:0)),
    aim:clamp(-state.look.y-state.mouse.y+(k.has('ArrowUp')?1:0)-(k.has('ArrowDown')?1:0)),
    fire:state.fire||k.has('KeyF')
  };
}

export function createInput(canvas){
  const state={move:{x:0,y:0},look:{x:0,y:0},mouse:{x:0,y:0},keys:new Set(),fire:false};
  const actions={},resetters=[];
  function stick(id,key){
    const el=document.getElementById(id),knob=el.querySelector('.knob');let pointer=null;
    function set(e){
      const r=el.getBoundingClientRect(),limit=r.width*.35;
      const x=(e.clientX-r.left-r.width/2)/limit,y=(e.clientY-r.top-r.height/2)/limit;
      state[key]=stickDeadzone(x,y);
      const visual=Math.max(1,Math.hypot(x,y));
      knob.style.transform='translate('+x/visual*limit+'px,'+y/visual*limit+'px)';
    }
    function reset(){pointer=null;state[key]={x:0,y:0};knob.style.transform='';el.classList.remove('active');}
    resetters.push(reset);
    el.addEventListener('pointerdown',e=>{if(pointer!==null)return;pointer=e.pointerId;el.setPointerCapture(pointer);el.classList.add('active');set(e);e.preventDefault();});
    el.addEventListener('pointermove',e=>{if(pointer===e.pointerId)set(e);});
    const release=e=>{if(e.pointerId===pointer)reset();};
    el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
  }
  stick('moveStick','move');stick('lookStick','look');
  const fire=document.getElementById('fire');let firePointer=null;
  function resetFire(){firePointer=null;state.fire=false;fire.classList.remove('active');}
  resetters.push(resetFire);
  fire.addEventListener('pointerdown',e=>{if(firePointer!==null)return;firePointer=e.pointerId;fire.setPointerCapture(e.pointerId);state.fire=true;fire.classList.add('active');e.preventDefault();});
  const end=e=>{if(firePointer===e.pointerId)resetFire();};
  fire.addEventListener('pointerup',end);fire.addEventListener('pointercancel',end);fire.addEventListener('lostpointercapture',end);
  for(const name of ['flight','roar','interact','pause','speed','mapToggle'])document.getElementById(name).addEventListener('click',()=>actions[name]?.());
  const actionKeys={Space:'flight',KeyR:'roar',KeyE:'interact',Escape:'pause',KeyM:'mapToggle',KeyT:'speed'};
  window.addEventListener('keydown',e=>{if(e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();state.keys.add(e.code);if(!e.repeat)actions[actionKeys[e.code]]?.();});
  window.addEventListener('keyup',e=>state.keys.delete(e.code));
  let drag=null;
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}});
  canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;state.mouse=stickDeadzone((e.clientX-drag.x)/115,(e.clientY-drag.y)/115);});
  function resetMouse(){drag=null;state.mouse={x:0,y:0};}
  const up=e=>{if(drag?.id===e.pointerId)resetMouse();};
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);
  function reset(){state.keys.clear();for(const fn of resetters)fn();resetMouse();}
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  const read=()=>readFlightControls(state);
  return {read,actions,reset};
}
