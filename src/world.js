import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { REALMS, ROOST, WORLD_LIMIT, distance } from './sim.js';
import { HEAD_PIVOT, aimPose, FLIGHT } from './flight.js';

const V=THREE.Vector3, C=THREE.Color, TAU=Math.PI*2;
const lerp=THREE.MathUtils.lerp, clamp=THREE.MathUtils.clamp;
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,s|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
const riverX=z=>-42+72*Math.sin(z/170)+29*Math.sin(z/65);
const bump=(x,z,cx,cz,w,h)=>h*Math.exp(-((x-cx)**2+(z-cz)**2)/(w*w));
export function height(x,z){
  let y=8+5*Math.sin(x/85)*Math.cos(z/79)+3*Math.sin(x/28+z/56)+2.5*Math.cos(z/35-x/42);
  y+=bump(x,z,-440,-380,120,86)+bump(x,z,-330,-410,88,70)+bump(x,z,-70,-515,120,100)+bump(x,z,65,-495,80,85)+bump(x,z,435,-345,125,48)+bump(x,z,475,420,100,55)+bump(x,z,-490,414,115,45);
  y+=bump(x,z,-270,-155,84,16)+bump(x,z,300,145,95,20);
  const river=Math.abs(x-riverX(z));if(z>-380&&river<28)y=lerp(1.5,y,clamp((river-10)/18,0,1));
  for(const r of REALMS){const d=distance({x,z},r);if(d<56){
    const base=12+(r.id==='iron'?8:0)+(r.id==='ember'?5:0);
    y=lerp(base,y,clamp((d-28)/28,0,1));}}
  return y;
}
// Approximate architectural envelopes avoid the worst camera/model clipping.
export function surfaceHeight(x,z){
  let y=height(x,z);
  for(const r of REALMS){
    const d=distance({x,z},r);
    if(d<15)y=Math.max(y,height(r.x,r.z)+(r.id==='silver'?34:r.id==='ember'?29:25));
    else if(d<32&&d>23)y=Math.max(y,height(r.x,r.z)+13);
    else if(d>=32&&d<51)y=Math.max(y,height(x,z)+7);
  }
  if(distance({x,z},ROOST)<23)y=Math.max(y,height(ROOST.x,ROOST.z)+14);
  return y;
}
const mat=(color,opts={})=>new THREE.MeshStandardMaterial({color,flatShading:true,roughness:.95,...opts});
const stone=mat('#9b9c91'),darkStone=mat('#555c60'),roof=mat('#654d39'),wood=mat('#694b34'),gold=mat('#e5ba71'),linen=mat('#ddd1a2');
const flagMaterials=new Map();
const boxGeo=new THREE.BoxGeometry(1,1,1),cylGeo=new THREE.CylinderGeometry(1,1,1,8),coneGeo=new THREE.ConeGeometry(1,1,5),rockGeo=new THREE.IcosahedronGeometry(1,0);
function mesh(parent,geo,material,x=0,y=0,z=0,sx=1,sy=1,sz=1){
  const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;
}
const box=(p,m,x,y,z,sx,sy,sz)=>mesh(p,boxGeo,m,x,y,z,sx,sy,sz);
const cone=(p,m,x,y,z,sx,sy,sz)=>mesh(p,coneGeo,m,x,y,z,sx,sy,sz);
const cyl=(p,m,x,y,z,sx,sy,sz)=>mesh(p,cylGeo,m,x,y,z,sx,sy,sz);
function beam(p,m,a,b,r1=.4,r2=r1,n=6){
  const v=new V(...a),w=new V(...b),d=w.clone().sub(v),o=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),n),m);o.position.copy(v.add(w).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());p.add(o);return o;
}
function groundColor(x,z,y){
  const c=new C();
  if(y>100) return c.set('#a7b1b5');
  if(y>57) return c.set('#6c7779').lerp(new C('#969a8c'),clamp((y-57)/42,0,1));
  if(z<-180&&x>120)return c.set('#567c57');
  if(z>90&&x<-210)return c.set('#a68b58');
  if(z>70&&x>220)return c.set('#817a71');
  if(y<4)return c.set('#577d64');
  return c.set('#879c64').lerp(new C('#54794d'),.5+.4*Math.sin(x/95+z/70));
}
function terrain(scene){
  const n=110,extent=650,positions=[],colors=[],random=rng(12);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=-extent+2*extent*i/n,z=-extent+2*extent*j/n,step=2*extent/n;
    const pts=[[x,z],[x+step,z],[x,z+step],[x+step,z+step]];
    for(const order of [[0,2,1],[1,2,3]]){
      const xx=order.reduce((s,k)=>s+pts[k][0],0)/3,zz=order.reduce((s,k)=>s+pts[k][1],0)/3;
      const col=groundColor(xx,zz,height(xx,zz));col.multiplyScalar(.91+random()*.18);
      for(const k of order){const [px,pz]=pts[k];positions.push(px,height(px,pz),pz);colors.push(col.r,col.g,col.b);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  scene.add(new THREE.Mesh(g,mat('#ffffff',{vertexColors:true})));
  const water=[];
  for(let z=-378;z<650;z+=8){
    const a=riverX(z),b=riverX(z+8),w=10+3*Math.sin(z/80);
    water.push(a-w,2.7,z,a+w,2.7,z,b-w,2.7,z+8,a+w,2.7,z,b+w,2.7,z+8,b-w,2.7,z+8);
  }
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(water,3));wg.computeVertexNormals();scene.add(new THREE.Mesh(wg,mat('#4b99a2',{side:THREE.DoubleSide,roughness:.3,metalness:.16})));
}
function ribbon(scene,points,w,color){
  const p=[];
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),ox=dz/l*w,oz=-dx/l*w;
    const point=(x,z)=>[x,height(x,z)+.18,z];
    const A=point(a.x+ox,a.z+oz),B=point(a.x-ox,a.z-oz),D=point(b.x+ox,b.z+oz),E=point(b.x-ox,b.z-oz);
    p.push(...A,...B,...D,...B,...E,...D);
  }const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();scene.add(new THREE.Mesh(g,mat(color,{side:THREE.DoubleSide})));
}
const roads=[['iron','crown'],['silver','crown'],['red','crown'],['ember','crown'],['red','iron'],['silver','ember']];
function buildRoads(scene){
  const paths=[];
  for(const [a,b] of roads){
    const r=REALMS.find(f=>f.id===a),s=REALMS.find(f=>f.id===b);const path=[];
    for(let i=0;i<=65;i++){let t=i/65;path.push({x:lerp(r.x,s.x,t)+Math.sin(t*Math.PI)*21,z:lerp(r.z,s.z,t)+Math.sin(t*4)*7});}
    ribbon(scene,path,2.1,'#b7a584');paths.push({r,s,path});
  }
  return paths;
}
function instanced(scene,geo,material,items){
  if(!items.length)return;
  const m=new THREE.InstancedMesh(geo,material,items.length),d=new THREE.Object3D();
  items.forEach(({x,y,z,sx,sy,sz,ry=0,color},i)=>{d.position.set(x,y,z);d.scale.set(sx,sy,sz);d.rotation.set(0,ry,0);d.updateMatrix();m.setMatrixAt(i,d.matrix);if(color)m.setColorAt(i,new C(color));});
  m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();scene.add(m);return m;
}
function scatter(scene){
  const random=rng(105),trunks=[],foliage=[],rocks=[],grass=[];
  const nearestRoad=(x,z)=>roads.some(([a,b])=>{
    const r=REALMS.find(f=>f.id===a),s=REALMS.find(f=>f.id===b);const dx=s.x-r.x,dz=s.z-r.z,t=clamp(((x-r.x)*dx+(z-r.z)*dz)/(dx*dx+dz*dz),0,1);
    return Math.hypot(x-(r.x+dx*t),z-(r.z+dz*t))<7;
  });
  for(let i=0;i<3850;i++){
    const x=(random()-.5)*1130,z=(random()-.5)*1130,y=height(x,z);
    if(REALMS.some(r=>distance(r,{x,z})<72)||distance(ROOST,{x,z})<42||Math.abs(x-riverX(z))<21&&z>-380||nearestRoad(x,z))continue;
    const forest=(x>120&&z<-80)||Math.sin(x*.014+z*.022)+Math.cos(z*.03-x*.012)>.6;
    if(y<45&&forest&&random()<.78){
      const s=3.1+random()*5.2,sw=.8+random()*.65;
      trunks.push({x,y:y+1.2,z,sx:.55,sy:2.4,sz:.55});
      const colors=['#315b3c','#436f45','#567a46','#66844f'];const color=colors[Math.floor(random()*colors.length)];
      foliage.push({x,y:y+s*.45+1.6,z,sx:s*.44*sw,sy:s,sz:s*.44*sw,ry:random()*TAU,color});
      foliage.push({x,y:y+s*.75+1.9,z,sx:s*.32*sw,sy:s*.72,sz:s*.32*sw,ry:random()*TAU,color});
    }else if(random()<.22){
      const s=.9+random()*3.4;rocks.push({x,y:y+s*.43,z,sx:s,sy:s*.64,sz:s*.7,ry:random()*TAU,color:y>55?'#a2a7a3':'#8c9381'});
    }else if(y<43&&random()<.48){grass.push({x,y:y+.3,z,sx:.3,sy:.8+random(),sz:.4,ry:random()*TAU,color:'#6a8b54'});}
  }
  instanced(scene,cylGeo,wood,trunks);instanced(scene,coneGeo,mat('#ffffff'),foliage);instanced(scene,rockGeo,mat('#ffffff'),rocks);instanced(scene,coneGeo,mat('#ffffff'),grass);
}
// Combine each settlement's static meshes by material. Keep dynamic entities independent.
function batchStatic(scene,group){
  group.updateWorldMatrix(true,true);
  const batches=new Map();
  group.traverse(o=>{
    if(!o.isMesh||Array.isArray(o.material))return;
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);
    if(!g.attributes.normal)g.computeVertexNormals();
    g.applyMatrix4(o.matrixWorld);
    const key=o.material.uuid;
    if(!batches.has(key))batches.set(key,{material:o.material,geometries:[]});
    batches.get(key).geometries.push(g);
  });
  scene.remove(group);
  for(const {material,geometries} of batches.values()){
    const g=mergeGeometries(geometries,false);
    if(g){g.computeBoundingSphere();scene.add(new THREE.Mesh(g,material));}
    for(const temp of geometries)temp.dispose();
  }
}
function pennant(p,x,y,z,color,h=7){
  beam(p,wood,[x,y,z],[x,y+h,z],.15);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,3.5,-1.1,0,0,-2.2,0],3));g.computeVertexNormals();if(!flagMaterials.has(color))flagMaterials.set(color,mat(color,{side:THREE.DoubleSide}));const flag=new THREE.Mesh(g,flagMaterials.get(color));flag.position.set(x,y+h-.5,z);p.add(flag);
}
function house(p,x,z,style,random){
  const y=height(x,z),w=4+random()*3,h=3.1+random()*1.8,dep=4+random()*2;
  const group=new THREE.Group();group.position.set(x,y,z);group.rotation.y=random()*TAU;p.add(group);
  box(group,style.wall,0,h*.5,0,w,h,dep);const rg=new THREE.ConeGeometry(1,1,4,1);const r=mesh(group,rg,style.roof,0,h+1.4,0,w*.85,2.8,dep*.85);r.rotation.y=Math.PI/4;
  box(group,darkStone,0,1.1,dep*.5+.04,.8,2.2,.12);box(group,wood,w*.23,h*.65,dep*.5+.05,.85,.8,.15);
}
function settlement(scene,r,index){
  const p=new THREE.Group();scene.add(p);
  const random=rng(820+index),y=height(r.x,r.z),wallMat=mat(index===0?'#8c989d':index===1?'#9eb7a0':index===2?'#bda98a':index===3?'#82664c':'#847c8d');
  const roofMat=mat(index===0?'#4f687b':index===1?'#437752':index===2?'#8d563c':index===3?'#a85738':'#65516e');
  const bannerMat=mat(r.color);
  const keep=new THREE.Group();keep.position.set(r.x,y,r.z);p.add(keep);
  // Each realm has its own silhouette: bastion, spire, citadel, palisade, crystal keep.
  if(index===1){
    cyl(keep,wallMat,0,9,0,7,18,7);cone(keep,roofMat,0,24,0,8,13,8);
    for(let j=0;j<4;j++){const a=j*Math.PI/2;const x=Math.sin(a)*10,z=Math.cos(a)*10;cyl(keep,wallMat,x,5.5,z,3.6,11,3.6);cone(keep,roofMat,x,14,z,4.8,7,4.8);}
  }else if(index===3){
    box(keep,wallMat,0,4,0,12,8,12);cone(keep,roofMat,0,12,0,9,8,9);
    for(let i=0;i<12;i++){let a=i*TAU/12,x=Math.cos(a)*19,z=Math.sin(a)*19;beam(keep,wood,[x,0,z],[x,6,z],1.1,.25); }
  }else if(index===4){
    box(keep,wallMat,0,6,0,15,12,15);for(let j=0;j<5;j++){const a=j*TAU/5,xx=Math.sin(a)*9,zz=Math.cos(a)*9;let c=mesh(keep,new THREE.OctahedronGeometry(1),bannerMat,xx,12+random()*5,zz,2.6,5.7,2.6);c.rotation.z=.17;}
    mesh(keep,new THREE.OctahedronGeometry(1),bannerMat,0,19,0,3.8,8,3.8);
  }else{
    box(keep,wallMat,0,8,0,index===0?19:14,16,15);box(keep,roofMat,0,17,0,17,2,17);
    for(let j=0;j<4;j++){const x=j%2?10:-10,z=j<2?10:-10;cyl(keep,wallMat,x,8,z,3.8,16,3.8);cyl(keep,darkStone,x,16.4,z,4.3,1.1,4.3);if(index===2)cone(keep,roofMat,x,19.5,z,4.8,7,4.8);else for(let k=0;k<4;k++)box(keep,wallMat,x+Math.sin(k*TAU/4)*3.2,17.8,z+Math.cos(k*TAU/4)*3.2,1.8,2.4,1.8);}
  }
  pennant(keep,0,index===1?28:19,0,r.color,6);
  // Ring walls and corner watchtowers, open gate facing south.
  const ring=28;
  for(let j=0;j<8;j++){const a=j*TAU/8,b=(j+1)*TAU/8;
    const ax=Math.sin(a)*ring,az=Math.cos(a)*ring,bx=Math.sin(b)*ring,bz=Math.cos(b)*ring;
    if(j!==0){const m=box(keep,index===3?wood:wallMat,(ax+bx)/2,index===3?2.6:3.4,(az+bz)/2,Math.hypot(bx-ax,bz-az),index===3?5.2:6.8,2.2);m.rotation.y=-Math.atan2(bz-az,bx-ax);}
    if(j%2===0){cyl(keep,index===3?wood:wallMat,ax,5,az,3.1,10,3.1);cone(keep,roofMat,ax,11,az,4.3,4.5,4.3);pennant(keep,ax,12.5,az,r.color,4);}
  }
  for(let j=0;j<13;j++){const a=j*TAU/13+random()*.18,d=36+random()*12;house(p,r.x+Math.sin(a)*d,r.z+Math.cos(a)*d,{wall:index===3?wood:wallMat,roof:roofMat},random);}
  for(let j=0;j<4;j++){const a=j*Math.PI/2+.35,x=r.x+Math.sin(a)*58,z=r.z+Math.cos(a)*58;
    const field=new THREE.Group();field.position.set(x,height(x,z)+.18,z);field.rotation.y=a;p.add(field);
    if(index===2||index===3){for(let k=0;k<5;k++)box(field,mat(index===2?'#bda45b':'#8c8550'),k*2-4,.08,0,1.5,.18,10);}
    else{for(let k=0;k<3;k++)mesh(field,rockGeo,index===4?bannerMat:darkStone,k*2-2,.6,0,1.1,1.0,1.2);}
  }
  return {group:p,keep};
}
function lair(scene){
  const y=height(ROOST.x,ROOST.z),p=new THREE.Group();p.position.set(ROOST.x,y,ROOST.z);scene.add(p);
  const rock=mat('#535c65');for(let i=0;i<7;i++){let a=i*TAU/7;mesh(p,rockGeo,rock,Math.sin(a)*15,5,Math.cos(a)*15,8,9,9);}
  cyl(p,mat('#737f86'),0,1.5,0,14,3,14);
  box(p,darkStone,0,4,-5,16,8,4);box(p,mat('#202c36'),0,4,-2.8,7,6,.25);
  for(let i=0;i<11;i++)mesh(p,rockGeo,gold,Math.sin(i*2.1)*5,3.2,7+Math.cos(i*2.1)*3,1.1,.65,.85);
  return p;
}
function dragon(){
  const root=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group(),headGeometry=new THREE.Group();root.add(body,head);head.position.set(0,HEAD_PIVOT.y,HEAD_PIVOT.z);head.rotation.order='YXZ';headGeometry.position.set(0,-HEAD_PIVOT.y,-HEAD_PIVOT.z);head.add(headGeometry);
  const scale=mat('#823f37'),ridge=mat('#492c2e'),belly=mat('#b57e50'),horn=mat('#e6c9a0'),membrane=mat('#a65442',{side:THREE.DoubleSide}),membrane2=mat('#793a37',{side:THREE.DoubleSide}),eye=mat('#ffbd55',{emissive:'#bf5d00',emissiveIntensity:1.4});
  const oval=new THREE.IcosahedronGeometry(1,1);
  mesh(body,oval,scale,0,0,0,2.15,1.9,4.0);
  mesh(body,oval,belly,0,-.95,.6,1.7,.85,3.25);
  mesh(body,oval,ridge,0,.9,-.2,1.7,.9,3.6);
  beam(headGeometry,scale,[0,.1,2],[0,1.4,5.0],1.45,.86,7);
  beam(headGeometry,scale,[0,1.4,5.0],[0,1.25,6.6],.88,.95,7);
  mesh(headGeometry,oval,scale,0,1.45,6.4,1.18,1.02,1.52);
  mesh(headGeometry,oval,belly,0,1.02,7.35,.85,.52,1.1);
  mesh(headGeometry,oval,ridge,0,1.52,7.35,.91,.55,1.02);
  for(const side of [-1,1]){
    mesh(headGeometry,oval,eye,side*.9,1.79,6.85,.22,.21,.22);
    beam(headGeometry,horn,[side*.7,2.0,6.2],[side*1.06,2.75,5.25],.28,.025,6);
    beam(headGeometry,horn,[side*1.1,1.6,6.05],[side*1.85,1.65,5.38],.18,.025,5);
    for(const front of [-1,1]){
      let z=front>0?1.8:-2.2;
      mesh(body,oval,scale,side*1.55,-.56,z,.78,1.12,1.0);
      beam(body,scale,[side*1.65,-.6,z],[side*2.02,-2.2,z-.18],.53,.36);
      beam(body,ridge,[side*2.02,-2.1,z-.18],[side*2.2,-2.48,z+.8],.35,.26);
      for(let i=-1;i<=1;i++)beam(body,horn,[side*2.17+i*.22,-2.45,z+.48],[side*2.2+i*.25,-2.56,z+1.02],.1,.014,5);
    }
  }
  for(let z=-2.8;z<5;z+=1.0)beam(z>2?headGeometry:body,horn,[0,1.1+(z>2?.5:0),z],[0,1.8+(z>2?.4:0),z-.4],.21,.015,5);
  const tail=new THREE.Group();tail.position.set(0,-.15,-3.1);body.add(tail);let last=[0,0,0];for(let i=1;i<=6;i++){const end=[Math.sin(i*.55)*.8,-.19*i,-i*1.2];beam(tail,scale,last,end,1.14*(1-(i-1)/6)+.07,1.14*(1-i/6)+.06,7);if(i<6)beam(tail,ridge,end,[end[0],end[1]+.65*(1-i/7),end[2]-.4],.2,.02,5);last=end;}
  const wings=[];
  for(const s of [-1,1]){
    const wing=new THREE.Group();wing.position.set(s*1.35,.65,1.0);body.add(wing);wings.push({s,wing});
    const A=[0,0,0],B=[s*4.6,.34,2.1],P=[s*8.8,.12,1.5],Q=[s*12.8,-.15,-1.8],D=[s*11.3,-.35,-4.4],E=[s*7.9,-.5,-4.05],F=[s*6.2,-.25,-6.1],G=[s*3.3,-.18,-4.7],H=[s*.55,-.05,-3.7];
    beam(wing,scale,A,B,.65,.38);beam(wing,scale,B,P,.38,.22);beam(wing,scale,P,Q,.22,.045);
    for(const [a,b] of [[P,D],[P,E],[B,F],[B,G],[A,H]])beam(wing,ridge,a,b,.15,.035,5);
    const tris=[[A,B,G],[A,G,H],[B,P,E],[B,E,F],[B,F,G],[P,Q,D],[P,D,E]];
    tris.forEach((t,i)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(t.flat(),3));g.computeVertexNormals();wing.add(new THREE.Mesh(g,i%2?membrane2:membrane));});
  }
  return {root,body,head,tail,wings};
}
function armyView(color){
  const g=new THREE.Group(),bodies=new THREE.InstancedMesh(new THREE.CylinderGeometry(.42,.65,1.6,5),mat(color),18),
    heads=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.33,0),mat('#d6bea1'),18),
    spears=new THREE.InstancedMesh(new THREE.CylinderGeometry(.035,.055,2.8,4),wood,18);
  g.add(bodies,heads,spears);pennant(g,0,0,0,color,6);
  return {group:g,bodies,heads,spears};
}
function updateArmy(view,a,t){
  let count=Math.ceil(a.troops/6);count=Math.max(1,Math.min(18,count));view.bodies.count=view.heads.count=view.spears.count=count;
  view.group.position.set(a.x,height(a.x,a.z),a.z);view.group.rotation.y=Math.atan2(a.tx-a.x,a.tz-a.z);
  const d=new THREE.Object3D();
  for(let i=0;i<count;i++){
    const xx=(i%5-2)*1.85,zz=Math.floor(i/5)*-2.05+2.5,yy=Math.sin(t*7+i*2)*.05;
    d.position.set(xx,.8+yy,zz);d.rotation.set(0,0,0);d.scale.setScalar(1);d.updateMatrix();view.bodies.setMatrixAt(i,d.matrix);
    d.position.y=1.9+yy;d.updateMatrix();view.heads.setMatrixAt(i,d.matrix);
    d.position.set(xx+.62,1.5+yy,zz);d.rotation.z=.14;d.updateMatrix();view.spears.setMatrixAt(i,d.matrix);
  }
  for(const m of [view.bodies,view.heads,view.spears]){m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;}
}
function cloud(scene,x,y,z,s,random){
  const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);const cm=new THREE.MeshBasicMaterial({color:'#e3edf0',transparent:true,opacity:.77,depthWrite:false});
  for(let i=0;i<6;i++)mesh(g,rockGeo,cm,(i-2.5)*s*.55,random()*s*.12,Math.sin(i)*s*.25,s*(.6+random()*.35),s*.22,s*.53);
}
export function createScene(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));renderer.setClearColor('#9ebcc5');renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
  const scene=new THREE.Scene();scene.background=new C('#a8c5ce');scene.fog=new THREE.FogExp2('#a8c5ce',.00165);
  scene.add(new THREE.HemisphereLight('#d4e8f6','#5c684d',2.35));const sun=new THREE.DirectionalLight('#ffdfaa',2.6);sun.position.set(-180,300,-110);scene.add(sun);
  const camera=new THREE.PerspectiveCamera(65,1,.3,1800);
  terrain(scene);const paths=buildRoads(scene);scatter(scene);
  for(let i=0;i<REALMS.length;i++)batchStatic(scene,settlement(scene,REALMS[i],i).group);batchStatic(scene,lair(scene));
  const random=rng(540);for(let i=0;i<17;i++)cloud(scene,(random()-.5)*1340,165+random()*35,(random()-.5)*1200,19+random()*25,random);
  const dragonModel=dragon();scene.add(dragonModel.root);
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({color:'#263930',transparent:true,opacity:.27,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.scale.set(5.8,3.7,1);scene.add(shadow);
  const armyViews=new Map();
  const caravans=paths.map(()=>{const g=new THREE.Group();box(g,wood,0,.7,0,2.5,1.4,3.7);box(g,linen,0,1.6,0,2.6,1.3,3.2);for(let i of [-1,1])for(let j of [-1,1])cyl(g,darkStone,i*1.32,.5,j*1.15,.65,.38,.65).rotation.z=Math.PI/2;scene.add(g);return g;});
  const maxFlame=90,flame=new THREE.InstancedMesh(rockGeo,mat('#ffffff',{emissive:'#ff4214',emissiveIntensity:1.65,roughness:1}),maxFlame),particles=[];
  flame.count=0;flame.frustumCulled=false;scene.add(flame);
  const d=new THREE.Object3D(),look=new V(),camPos=new V(),camLook=new V(),project=new V(),flameColor=new C();let started=false,elapsed=0;
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=camera.aspect<.8?77:65;camera.updateProjectionMatrix();}}
  function update(s,p,dt,fire){
    elapsed+=dt;const t=elapsed,root=dragonModel.root;
    root.position.set(p.x,p.y,p.z);root.rotation.y=p.yaw;
    dragonModel.body.rotation.z=lerp(dragonModel.body.rotation.z,p.bank||0,1-Math.exp(-dt*12));
    dragonModel.body.rotation.x=lerp(dragonModel.body.rotation.x,p.flying?-p.bodyPitch:0,1-Math.exp(-dt*12));
    dragonModel.head.rotation.y=p.aimYaw||0;
    dragonModel.head.rotation.x=-(p.aimPitch||0);
    for(const {s:side,wing} of dragonModel.wings){const flap=p.flying?(.15+Math.sin(t*(p.speed>20?5.8:7.5))*.42):.94;wing.rotation.z=side*flap;wing.rotation.y=side*(p.flying?.03:.38);}
    dragonModel.tail.rotation.y=Math.sin(t*2.5)*.13;
    shadow.position.set(p.x,height(p.x,p.z)+.26,p.z);const h=Math.max(0,p.y-height(p.x,p.z));shadow.material.opacity=clamp(.29-h/350,.05,.29);shadow.scale.set(5.8+h*.018,3.7+h*.018,1);
    for(const a of s.armies){let view=armyViews.get(a.id);if(!view){view=armyView(REALMS.find(r=>r.id===a.faction).color);armyViews.set(a.id,view);scene.add(view.group);}updateArmy(view,a,t);}
    for(const [id,view] of armyViews)if(!s.armies.some(a=>a.id===id)){scene.remove(view.group);view.group.traverse(o=>{if(o.isInstancedMesh){o.dispose();o.geometry.dispose();}});armyViews.delete(id);}
    for(let i=0;i<caravans.length;i++){const route=paths[i],u=(s.time*.025+i*.13)%1,a=route.path[Math.floor(u*64)],b=route.path[Math.min(65,Math.floor(u*64)+1)],f=u*64%1,g=caravans[i];g.position.set(lerp(a.x,b.x,f),height(lerp(a.x,b.x,f),lerp(a.z,b.z,f)),lerp(a.z,b.z,f));g.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);}
    if(fire){
      const ray=aimPose(p),yaw=p.yaw+(p.aimYaw||0),pitch=p.aimPitch||0;
      for(let i=0;i<Math.min(6,Math.ceil(dt*100));i++)if(particles.length<maxFlame){
        const angle=yaw+(Math.random()-.5)*.21,elevation=pitch+(Math.random()-.5)*.18;
        const vel=72+Math.random()*20,life=FLIGHT.breathRange/vel;
        particles.push({x:ray.x,y:ray.y,z:ray.z,vx:Math.sin(angle)*Math.cos(elevation)*vel,vy:Math.sin(elevation)*vel,vz:Math.cos(angle)*Math.cos(elevation)*vel,life,max:life,scale:.58+Math.random()*.55});
      }
    }
    for(let i=particles.length-1;i>=0;i--){const e=particles[i];e.life-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;if(e.life<=0||e.y<height(e.x,e.z))particles.splice(i,1);}
    particles.forEach((a,i)=>{d.position.set(a.x,a.y,a.z);d.scale.setScalar(a.scale*(.7+(1-a.life/a.max)*2.8));d.rotation.set(t+i,t*2+i,0);d.updateMatrix();flame.setMatrixAt(i,d.matrix);flameColor.set(a.life>.55?'#ffe696':a.life>.25?'#ff8a36':'#cf4728');flame.setColorAt(i,flameColor);});flame.count=particles.length;flame.instanceMatrix.needsUpdate=true;if(flame.instanceColor)flame.instanceColor.needsUpdate=true;
    const yaw=p.yaw,portrait=camera.aspect<.8,far=p.flying?(portrait?40:25):(portrait?31:20),up=p.flying?(portrait?16:11):(portrait?12:8);
    const headYaw=yaw+(p.aimYaw||0),headPitch=p.aimPitch||0,aimLift=Math.sin(headPitch);
    camPos.set(p.x-Math.sin(yaw)*far,p.y+up-aimLift*(aimLift>=0?(portrait?21:16):(portrait?5:3)),p.z-Math.cos(yaw)*far);
    camPos.y=Math.max(camPos.y,surfaceHeight(camPos.x,camPos.z)+6);
    camLook.set(p.x+Math.sin(headYaw)*21,p.y+1.5+aimLift*20,p.z+Math.cos(headYaw)*21);
    if(!started){camera.position.copy(camPos);look.copy(camLook);started=true;}
    camera.position.lerp(camPos,1-Math.exp(-dt*11));camera.position.y=Math.max(camera.position.y,surfaceHeight(camera.position.x,camera.position.z)+5);look.lerp(camLook,1-Math.exp(-dt*15));camera.lookAt(look);renderer.render(scene,camera);
  }
  function screen(x,y,z){project.set(x,y,z).project(camera);return {x:(project.x*.5+.5)*canvas.clientWidth,y:(-.5*project.y+.5)*canvas.clientHeight,inFront:project.z>-1&&project.z<1,visible:project.z<1&&project.z>0&&Math.abs(project.x)<.97&&Math.abs(project.y)<.9};}
  resize();return {renderer,scene,camera,resize,update,screen};
}
