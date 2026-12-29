import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlight,restoreFlight,stepFlight,aimPose,chooseAimTarget,groundRange,rayPoint } from '../src/flight.js';
import { stickDeadzone,readFlightControls } from '../src/input.js';

const flat=()=>0;
const neutral={forward:0,bank:0,steer:0,aim:0};
const step=(p,c,seconds=1)=>{for(let i=0;i<Math.round(seconds*60);i++)stepFlight(p,{...neutral,...c},1/60,flat);return p;};
const close=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance, `${a} != ${b}`);

test('neutral sticks hold position, altitude and heading indefinitely',()=>{
  const p=createFlight(10,20,40);p.yaw=.8;
  step(p,{},3);close(p.x,10);close(p.z,20);close(p.y,40);close(p.yaw,.8);assert.equal(p.speed,0);
});

test('right stick is spring-centred: hover while aiming, release to level',()=>{
  const p=createFlight(0,0,60);
  step(p,{aim:1,steer:.5},1);
  assert.ok(p.aimPitch>.8);assert.ok(p.aimYaw>0);assert.ok(p.yaw>0);
  close(p.x,0);close(p.z,0);close(p.y,60);
  const yaw=p.yaw;step(p,{},.1);
  assert.equal(p.aimPitch,0);assert.equal(p.aimYaw,0);close(p.yaw,yaw);
});

test('forward and backward follow head pitch; no residual climb after release',()=>{
  for(const [forward,aim,vertical] of [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]){
    const p=createFlight(0,0,95);step(p,{forward,aim},.5);
    assert.equal(Math.sign(p.z),Math.sign(forward));assert.equal(Math.sign(p.y-95),vertical);
    const stoppedAltitude=p.y;step(p,{forward},.5);
    close(p.y,stoppedAltitude);assert.equal(p.aimPitch,0);
  }
});

test('left horizontal is a banked turn, not a strafe',()=>{
  const p=createFlight(0,0,40);step(p,{bank:1},1);
  close(p.x,0);close(p.z,0);close(p.y,40);assert.ok(p.yaw>1);assert.ok(p.bank<-.5);
  const turn=createFlight(0,0,40);step(turn,{forward:1,bank:-1},.5);
  assert.ok(turn.x<0&&turn.z>0&&turn.yaw<0&&turn.bank>0);
  step(turn,{},.1);assert.equal(turn.bank,0);
});

test('steering and flight speed are bounded',()=>{
  const p=createFlight(539,539,200);p.yaw=Math.PI/4;
  step(p,{forward:8,aim:8,bank:8,steer:8},.1);
  assert.ok(p.speed<=72&&p.x<=540&&p.z<=540&&p.y<=205);
  assert.ok(Math.abs(p.aimPitch)<=.86);
});

test('aim pose is level on neutral and accurately inclines with head pitch',()=>{
  const p=createFlight(0,0,40);
  const a=aimPose(p);close(a.dy,0);close(a.dx,0);close(a.dz,1);
  step(p,{aim:-.6},.1);const b=aimPose(p);assert.ok(b.dy<0);
  close(Math.hypot(b.dx,b.dy,b.dz),1);
  const floor=groundRange(b,flat);assert.ok(floor<84);
  assert.ok(rayPoint(b,floor).y<1);
});

test('breath targets the head ray, not only the horizontal heading',()=>{
  const p=createFlight(0,0,31);
  const host={x:0,y:2,z:60,radius:5,type:'army',name:'host'};
  assert.equal(chooseAimTarget(aimPose(p),[host]),null);
  step(p,{aim:-.56},.1);
  const ray=aimPose(p);assert.equal(chooseAimTarget(ray,[host],groundRange(ray,flat)).name,'host');
  step(p,{},.1);assert.equal(chooseAimTarget(aimPose(p),[host]),null);
});

test('old saved pitch cannot become a stuck input',()=>{
  const p=restoreFlight({...createFlight(2,3,40),pitch:.85,aimPitch:.9,aimYaw:.4,bank:.5,speed:72});
  assert.equal(p.aimPitch,0);assert.equal(p.aimYaw,0);assert.equal(p.bank,0);assert.equal(p.speed,0);
});

test('joysticks have a centred radial deadzone and bounded diagonals',()=>{
  assert.deepEqual(stickDeadzone(.04,.04),{x:0,y:0});
  const s=stickDeadzone(2,2);close(Math.hypot(s.x,s.y),1);
  assert.ok(stickDeadzone(.4,0).x>0);
});


test('both stick directions agree with chase-camera left/right without flipping vertical input',()=>{
  for(const sign of [-1,1]){
    const input={move:{x:sign*.6,y:-.5},look:{x:sign*.7,y:-.4},mouse:{x:0,y:0},keys:new Set(),fire:false};
    const c=readFlightControls(input);
    close(c.bank,-sign*.6);close(c.steer,-sign*.7);
    close(c.forward,.5);close(c.aim,.4);
    const p=createFlight(0,0,40);step(p,c,.1);
    assert.equal(Math.sign(p.yaw),-sign);
    assert.equal(Math.sign(p.aimYaw),-sign);
    assert.equal(Math.sign(p.bank),sign);
    assert.equal(Math.sign(p.x),-sign);
  }
});

test('desktop horizontal directions use the same screen-space convention',()=>{
  const input={move:{x:0,y:0},look:{x:0,y:0},mouse:{x:.2,y:-.3},keys:new Set(['KeyD','ArrowRight','KeyW']),fire:false};
  const c=readFlightControls(input);
  assert.equal(c.bank,-1);assert.equal(c.steer,-1);assert.equal(c.forward,1);close(c.aim,.3);
});
