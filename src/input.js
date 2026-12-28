export function createInput(canvas){
  const state={move:{x:0,y:0},look:{x:0,y:0},keys:new Set(),mouseX:0,mouseY:0,fire:false,climb:false,dive:false};
  const actions={};
  function stick(id,key){
    const el=document.getElementById(id),knob=el.querySelector('.knob');let pointer=null;
    function set(e){const r=el.getBoundingClientRect(),limit=r.width*.35;let x=(e.clientX-r.left-r.width/2)/limit,y=(e.clientY-r.top-r.height/2)/limit;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}state[key]={x,y};knob.style.transform='translate('+x*limit+'px,'+y*limit+'px)';}
    el.addEventListener('pointerdown',e=>{if(pointer!==null)return;pointer=e.pointerId;el.setPointerCapture(pointer);el.classList.add('active');set(e);e.preventDefault();});
    el.addEventListener('pointermove',e=>{if(pointer===e.pointerId)set(e);});
    const release=e=>{if(e.pointerId!==pointer)return;pointer=null;state[key]={x:0,y:0};knob.style.transform='';el.classList.remove('active');};
    el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
  }
  stick('moveStick','move');stick('lookStick','look');
  for(const name of ['fire','climb','dive']){
    const el=document.getElementById(name);let p=null;
    el.addEventListener('pointerdown',e=>{p=e.pointerId;el.setPointerCapture(p);state[name]=true;el.classList.add('active');e.preventDefault();});
    const end=e=>{if(p!==e.pointerId)return;p=null;state[name]=false;el.classList.remove('active');};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);
  }
  for(const name of ['flight','roar','interact','pause','speed','mapToggle'])document.getElementById(name).addEventListener('click',()=>actions[name]?.());
  const actionKeys={Space:'flight',KeyR:'roar',KeyE:'interact',Escape:'pause',KeyM:'mapToggle',KeyT:'speed'};
  window.addEventListener('keydown',e=>{if(e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();state.keys.add(e.code);if(!e.repeat)actions[actionKeys[e.code]]?.();});
  window.addEventListener('keyup',e=>state.keys.delete(e.code));
  let drag=null;
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}});
  canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;state.mouseX+=e.clientX-drag.x;state.mouseY+=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;});
  const up=e=>{if(drag?.id===e.pointerId)drag=null;};
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  window.addEventListener('blur',()=>{state.keys.clear();state.fire=false;state.climb=false;state.dive=false;drag=null;});
  function read(){const k=state.keys;const mx=state.mouseX,my=state.mouseY;state.mouseX=state.mouseY=0;
    return {forward:Math.max(-1,Math.min(1,-state.move.y+(k.has('KeyW')?1:0)-(k.has('KeyS')?1:0))),
      strafe:Math.max(-1,Math.min(1,state.move.x+(k.has('KeyD')?1:0)-(k.has('KeyA')?1:0))),
      turn:state.look.x+(k.has('ArrowRight')?1:0)-(k.has('ArrowLeft')?1:0),
      pitch:-state.look.y+(k.has('ArrowUp')?1:0)-(k.has('ArrowDown')?1:0),mouseX:mx,mouseY:my,
      fire:state.fire||k.has('KeyF'),lift:((state.climb||k.has('ShiftLeft'))?1:0)-((state.dive||k.has('ControlLeft'))?1:0)};}
  return {read,actions};
}
