// The controller is independent of rendering so the flight and aiming rules can be tested.
export const FLIGHT = Object.freeze({
  forwardSpeed: 72,
  reverseSpeed: 35,
  walkSpeed: 21,
  landingSpeed: 28,
  turnRate: 2.05,
  bankTurnRate: 1.3,
  maxPitch: .86,
  headYaw: .34,
  maxBank: .58,
  breathRange: 84
});
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const axis=v=>clamp(Number.isFinite(v)?v:0,-1,1);
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));

export function createFlight(x,z,y){
  return {x,y,z,yaw:0,aimYaw:0,aimPitch:0,bank:0,bodyPitch:0,flying:true,landing:false,speed:0};
}

// Legacy saves retain position and heading, but never restore a held control.
export function restoreFlight(saved){
  return {...saved,aimYaw:0,aimPitch:0,bank:0,bodyPitch:0,speed:0};
}

export function stepFlight(p,controls,dt,surfaceHeight,limit=540){
  const thrust=axis(controls.forward),bank=axis(controls.bank);
  const steer=axis(controls.steer),look=axis(controls.aim);
  // Right stick is an absolute, spring-centred head orientation plus yaw steering.
  // Releasing it immediately restores level aim. Heading itself is not reset.
  p.aimYaw=steer*FLIGHT.headYaw;
  p.aimPitch=look*FLIGHT.maxPitch;
  p.yaw=wrapAngle(p.yaw+clamp(steer*FLIGHT.turnRate+bank*FLIGHT.bankTurnRate,-2.8,2.8)*dt);
  p.bank=p.flying&&bank!==0?-bank*FLIGHT.maxBank:0;
  p.bodyPitch=p.flying&&!p.landing?Math.abs(thrust)*p.aimPitch*.35:0;

  const speed=p.flying?(p.landing?FLIGHT.landingSpeed:thrust<0?FLIGHT.reverseSpeed:FLIGHT.forwardSpeed):FLIGHT.walkSpeed;
  const v=thrust*speed;
  const pitch=p.flying&&!p.landing?p.aimPitch:0;
  const horizontal=v*Math.cos(pitch);
  // The left stick's X axis steers a bank; it never creates a sideways translation.
  p.x=clamp(p.x+Math.sin(p.yaw)*horizontal*dt,-limit,limit);
  p.z=clamp(p.z+Math.cos(p.yaw)*horizontal*dt,-limit,limit);
  p.speed=Math.abs(v);

  const ground=surfaceHeight(p.x,p.z);
  if(p.flying){
    if(p.landing){
      p.y-=24*dt;
      if(p.y<=ground+3.6){p.y=ground+3.05;p.landing=false;p.flying=false;p.bodyPitch=0;}
    }else{
      // Moving backward follows the opposite of the direction the head faces.
      // With neither forward nor reverse, vertical speed is exactly zero.
      p.y+=v*Math.sin(pitch)*dt;
    }
    if(p.flying)p.y=clamp(p.y,ground+4,205);
  }else p.y=ground+3.05;
  p.y=Math.max(p.y,ground+3.05);
}

// Shared articulated head geometry and straight-line flame aim.
export const HEAD_PIVOT={y:.1,z:2};
export const MUZZLE={y:1.25,z:6.35};

export function aimPose(p){
  const yaw=p.yaw+(p.aimYaw||0),pitch=p.aimPitch||0;
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const muzzleZ=MUZZLE.z*cp-MUZZLE.y*sp;
  return {
    x:p.x+Math.sin(p.yaw)*HEAD_PIVOT.z+sy*muzzleZ,
    y:p.y+HEAD_PIVOT.y+MUZZLE.y*cp+MUZZLE.z*sp,
    z:p.z+Math.cos(p.yaw)*HEAD_PIVOT.z+cy*muzzleZ,
    dx:sy*cp,dy:sp,dz:cy*cp
  };
}

export function rayPoint(ray,d){
  return {x:ray.x+ray.dx*d,y:ray.y+ray.dy*d,z:ray.z+ray.dz*d};
}

export function groundRange(ray,height,range=FLIGHT.breathRange){
  for(let d=2;d<=range;d+=2){
    const p=rayPoint(ray,d);
    if(p.y<=height(p.x,p.z))return d;
  }
  return range;
}

// A forgiving but genuinely three-dimensional cone: a level fire stream does
// not hit a host far below it. The tapered cone shares the visual flame spread.
export function chooseAimTarget(ray,targets,range=FLIGHT.breathRange){
  let best=null;
  for(const t of targets){
    const x=t.x-ray.x,y=t.y-ray.y,z=t.z-ray.z;
    const along=x*ray.dx+y*ray.dy+z*ray.dz;
    if(along<0||along>range+t.radius)continue;
    const perpendicular=Math.sqrt(Math.max(0,x*x+y*y+z*z-along*along));
    const radius=t.radius+along*.13;
    if(perpendicular>radius)continue;
    const hit=Math.max(2,along-Math.sqrt(Math.max(0,radius*radius-perpendicular*perpendicular)));
    if(hit>range)continue;
    const score=hit+perpendicular*.35+(t.type==='settlement'?5:0);
    if(!best||score<best.score)best={...t,d:Math.hypot(x,y,z),hit,score};
  }
  return best;
}
