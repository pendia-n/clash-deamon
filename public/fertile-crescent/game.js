import {sound,startMusic,audioControls} from '/audio.js';

import * as THREE from 'three';

const isMobile = (matchMedia('(pointer:coarse)').matches && matchMedia('(hover:none)').matches) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
const ROUND_TIME = 210; // 3.5 min

// Audio
const actx = new (window.AudioContext||window.webkitAudioContext)();
function beep(f=440,d=0.08,t='square',v=0.07){try{const o=actx.createOscillator(),g=actx.createGain();o.type=t;o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(actx.destination);o.start();g.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+d);o.stop(actx.currentTime+d);}catch(e){}}

// Mythical BGM (procedural drone + pulse)
let bgmNodes=[];
function startBGM(){
  try{
    if(bgmNodes.length)return;
    const master=actx.createGain();master.gain.value=0.04;master.connect(actx.destination);
    // low drone
    const d1=actx.createOscillator();d1.type='sawtooth';d1.frequency.value=55;
    const g1=actx.createGain();g1.gain.value=0.3;d1.connect(g1);g1.connect(master);d1.start();
    // fifth
    const d2=actx.createOscillator();d2.type='sawtooth';d2.frequency.value=82.5;
    const g2=actx.createGain();g2.gain.value=0.15;d2.connect(g2);g2.connect(master);d2.start();
    // slow pulse
    const pulse=actx.createOscillator();pulse.type='sine';pulse.frequency.value=0.15;
    const pGain=actx.createGain();pGain.gain.value=0.12;
    pulse.connect(pGain.gain);g1.connect(pGain);pGain.connect(master);pulse.start();
    bgmNodes=[d1,d2,pulse,master];
  }catch(e){}
}

const sfx={shoot:()=>beep(700,0.05),hit:()=>beep(200,0.1,'sawtooth',0.09),thunder:()=>{beep(120,0.25,'sawtooth',0.11);setTimeout(()=>beep(80,0.3,'sawtooth',0.09),80);},pick:()=>{beep(660,0.07,'sine');setTimeout(()=>beep(880,0.07,'sine'),50);},hurt:()=>beep(140,0.14,'sawtooth',0.1),king:()=>{beep(300,0.14,'sine');setTimeout(()=>beep(420,0.18,'sine'),90);}};

// Scene
const scene=new THREE.Scene();
scene.background=new THREE.Color(0xc8d8e8);
scene.fog=new THREE.FogExp2(0xd0dce8,0.0032);
const cam=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,0.1,520);
const ren=new THREE.WebGLRenderer({antialias:true});
ren.setSize(innerWidth,innerHeight);ren.setPixelRatio(Math.min(devicePixelRatio,1.5));
document.body.appendChild(ren.domElement);
scene.add(new THREE.HemisphereLight(0xe0e8f0,0x6a7a80,1.0));
const sun=new THREE.DirectionalLight(0xf0f4ff,1.15);sun.position.set(60,110,30);scene.add(sun);
scene.add(new THREE.Mesh(new THREE.SphereGeometry(400,20,14),new THREE.MeshBasicMaterial({color:0xc8d8e8,side:THREE.BackSide})));

// ===== NORSE VILLAGE TERRAIN =====
const MAP=400;
const lakeC=new THREE.Vector3(50,0,-50), lakeR=18;
const trees=[], heightMap=new Map();
function key(x,z){return Math.round(x/2)+','+Math.round(z/2);}
function getH(x,z){
  const k=key(x,z);if(heightMap.has(k))return heightMap.get(k);
  let h=Math.sin(x*0.015)*Math.cos(z*0.015)*3.5+Math.sin(x*0.03)*0.9;
  const edge=Math.max(0,Math.hypot(x,z)/170-0.5);h+=edge*edge*14;
  const ld=Math.hypot(x-lakeC.x,z-lakeC.z);if(ld<lakeR)h=-1.1+(ld/lakeR)*0.85;
  heightMap.set(k,h);return h;
}
const gGeo=new THREE.PlaneGeometry(MAP,MAP,90,90);gGeo.rotateX(-Math.PI/2);
const gp=gGeo.attributes.position,gc=new Float32Array(gp.count*3);
for(let i=0;i<gp.count;i++){
  const x=gp.getX(i),z=gp.getZ(i);const h=getH(x,z);gp.setY(i,h);
  const ld=Math.hypot(x-lakeC.x,z-lakeC.z);
  if(ld<lakeR*0.9){gc[i*3]=0.45;gc[i*3+1]=0.55;gc[i*3+2]=0.65;}
  else{const v=0.82+h*0.004;gc[i*3]=v;gc[i*3+1]=v*0.99;gc[i*3+2]=v*1.02;}
}
gGeo.setAttribute('color',new THREE.BufferAttribute(gc,3));gGeo.computeVertexNormals();
scene.add(new THREE.Mesh(gGeo,new THREE.MeshLambertMaterial({vertexColors:true})));
const water=new THREE.Mesh(new THREE.CircleGeometry(lakeR*0.9,40),new THREE.MeshLambertMaterial({color:0x3a7aaa,transparent:true,opacity:0.8}));
water.rotation.x=-Math.PI/2;water.position.set(lakeC.x,-0.1,lakeC.z);scene.add(water);

// Norse longhouses
function longhouse(x,z,rot=0){
  const g=new THREE.Group();const yh=getH(x,z);
  const wall=new THREE.MeshLambertMaterial({color:0x6a5a3a,flatShading:true});
  const roofM=new THREE.MeshLambertMaterial({color:0x4a3a22,flatShading:true});
  const body=new THREE.Mesh(new THREE.BoxGeometry(6,2.2,3.2),wall);body.position.y=1.1;g.add(body);
  // curved roof feel
  const roof=new THREE.Mesh(new THREE.CylinderGeometry(1.8,1.8,6.2,8,1,false,0,Math.PI),roofM);
  roof.rotation.z=Math.PI/2;roof.position.y=2.5;g.add(roof);
  const snowRoof=new THREE.Mesh(new THREE.CylinderGeometry(1.85,1.85,6.0,8,1,false,0,Math.PI),new THREE.MeshLambertMaterial({color:0xf0f4f8,flatShading:true}));
  snowRoof.rotation.z=Math.PI/2;snowRoof.position.y=2.65;snowRoof.scale.y=0.35;g.add(snowRoof);
  // door
  const door=new THREE.Mesh(new THREE.BoxGeometry(0.8,1.4,0.15),new THREE.MeshLambertMaterial({color:0x3a2a15}));door.position.set(0,0.7,1.65);g.add(door);
  // posts
  for(let s of [-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.12,2.4,6),wall);p.position.set(s*2.8,1.2,1.5);g.add(p);}
  g.position.set(x,yh,z);g.rotation.y=rot;scene.add(g);trees.push({x,z,r:3.2});
}
[[-25,10,0.2],[20,25,-0.3],[-40,-20,0.5],[35,-30,0],[10,50,0.8],[-55,30,-0.4],[0,-55,0.1]].forEach(p=>longhouse(p[0],p[1],p[2]));

// Mead hall (bigger)
function meadHall(x,z){
  const g=new THREE.Group();const yh=getH(x,z);
  const wall=new THREE.MeshLambertMaterial({color:0x5a4a30,flatShading:true});
  const body=new THREE.Mesh(new THREE.BoxGeometry(10,3,5),wall);body.position.y=1.5;g.add(body);
  const roof=new THREE.Mesh(new THREE.CylinderGeometry(2.8,2.8,10.2,8,1,false,0,Math.PI),new THREE.MeshLambertMaterial({color:0x3a2a18,flatShading:true}));
  roof.rotation.z=Math.PI/2;roof.position.y=3.4;g.add(roof);
  // dragon head gable
  const head=new THREE.Mesh(new THREE.ConeGeometry(0.4,1.2,6),new THREE.MeshLambertMaterial({color:0x4a3a20,flatShading:true}));
  head.position.set(5.2,3.8,0);head.rotation.z=-Math.PI/2;g.add(head);
  g.position.set(x,yh,z);scene.add(g);trees.push({x,z,r:5.5});
}
meadHall(0,0);

// Trees (pine-like for Norse feel)
function addPine(x,z){
  if(Math.hypot(x-lakeC.x,z-lakeC.z)<lakeR+6)return;
  const g=new THREE.Group();const h=4+Math.random()*3;
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.2,h*0.5,7),new THREE.MeshLambertMaterial({color:0x4a3a22}));
  trunk.position.y=h*0.25;g.add(trunk);
  const leaf=new THREE.MeshLambertMaterial({color:new THREE.Color().setHSL(0.32,0.25,0.35+Math.random()*0.08),flatShading:true});
  for(let k=0;k<4;k++){
    const cone=new THREE.Mesh(new THREE.ConeGeometry(1.3-k*0.2,1.4,7),leaf);
    cone.position.y=h*0.35+k*0.7;g.add(cone);
  }
  // snow cap on tree
  const snowCap=new THREE.Mesh(new THREE.ConeGeometry(0.7,0.5,7),new THREE.MeshLambertMaterial({color:0xf5f8fc,flatShading:true}));
  snowCap.position.y=h*0.35+3.1;g.add(snowCap);
  g.position.set(x,getH(x,z),z);scene.add(g);trees.push({x,z,r:1.1});
}
for(let i=0;i<100;i++){const a=Math.random()*6.28,r=30+Math.random()*150;addPine(Math.cos(a)*r,Math.sin(a)*r);}

// Rocks
for(let i=0;i<30;i++){
  const a=Math.random()*6.28,r=20+Math.random()*140;
  const x=Math.cos(a)*r,z=Math.sin(a)*r;
  const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(0.6+Math.random()*0.8,0),new THREE.MeshLambertMaterial({color:0x6a6a5a,flatShading:true}));
  rock.position.set(x,getH(x,z),z);scene.add(rock);trees.push({x,z,r:0.9});
}

// Mountains
for(let i=0;i<10;i++){
  const a=(i/10)*6.28,r=175;
  const m=new THREE.Mesh(new THREE.ConeGeometry(16+Math.random()*12,26+Math.random()*18,6),new THREE.MeshLambertMaterial({color:0x5a5a55,flatShading:true}));
  m.position.set(Math.cos(a)*r,10,Math.sin(a)*r);scene.add(m);
  const snow=new THREE.Mesh(new THREE.ConeGeometry(6,8,6),new THREE.MeshLambertMaterial({color:0xe8eef5,flatShading:true}));
  snow.position.set(Math.cos(a)*r,22,Math.sin(a)*r);scene.add(snow);
}

// Zone
let zoneCenter=new THREE.Vector3(0,0,0),zoneBaseR=95,zoneTime=0;
const zoneGroup=new THREE.Group();scene.add(zoneGroup);
function rebuildZoneVisual(){
  while(zoneGroup.children.length){const c=zoneGroup.children[0];zoneGroup.remove(c);if(c.geometry)c.geometry.dispose();}
  const pts=[],pts2=[],steps=64;
  for(let i=0;i<=steps;i++){
    const ang=(i/steps)*Math.PI*2;
    const lobe=Math.sin(ang*2.3+zoneTime*0.15)*0.18+Math.sin(ang*3.7-zoneTime*0.1)*0.12+Math.sin(ang*1.1+zoneTime*0.08)*0.1;
    const r=zoneBaseR*(1+lobe);
    pts.push(new THREE.Vector3(zoneCenter.x+Math.cos(ang)*r,0.5,zoneCenter.z+Math.sin(ang)*r));
    pts2.push(new THREE.Vector3(zoneCenter.x+Math.cos(ang)*(r+3.5),0.45,zoneCenter.z+Math.sin(ang)*(r+3.5)));
  }
  zoneGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x44ff88})));
  zoneGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts2),new THREE.LineBasicMaterial({color:0xff3333,transparent:true,opacity:0.7})));
}
rebuildZoneVisual();
function zoneRAt(wx,wz){const dx=wx-zoneCenter.x,dz=wz-zoneCenter.z,ang=Math.atan2(dz,dx);const lobe=Math.sin(ang*2.3+zoneTime*0.15)*0.18+Math.sin(ang*3.7-zoneTime*0.1)*0.12+Math.sin(ang*1.1+zoneTime*0.08)*0.1;return zoneBaseR*(1+lobe);}
function inSafe(x,z){return Math.hypot(x-zoneCenter.x,z-zoneCenter.z)<=zoneRAt(x,z);}
function blocked(x,z,rad=0.7){
  for(const t of trees){if(Math.hypot(x-t.x,z-t.z)<t.r+rad)return true;}
  if(Math.abs(x)>MAP/2-6||Math.abs(z)>MAP/2-6)return true;
  const h0=getH(x,z),h1=getH(x+1.5,z),h2=getH(x-1.5,z),h3=getH(x,z+1.5),h4=getH(x,z-1.5);
  if(Math.max(h1,h2,h3,h4)-h0>2.8)return true;
  return false;
}

// Player
const P={x:5,y:2,z:15,yaw:0,pitch:0,hp:100,cd:0,kills:0,spears:15,crows:1,food:0,herbs:0,potions:0,shields:0,weapon:0,autoRun:false,outT:0,inWater:false,iframes:0,vy:0,grounded:true,dashT:0,lakeHideT:0,frozen:0,venomStacks:[],venomDot:0};
const move={x:0,y:0};const keys={};
scene.add(cam);

// Mode
let mode='solo',started=false,transitioning=false,level=1,matchTime=ROUND_TIME,spawnTimer=3;
let NPC_COUNT=15,NPC_FAIL=14;
const AI_PLAYERS=[];
let killWindow=[],kingReady=false,kingUsed=false,carriedKing=0,kingSummonsUsed=0,maxKings=1;

// Controls
if(isMobile){
  document.getElementById('jl').style.display='block';
  let swipe=false,sx=0,sy=0;const SENS=0.0075;
  ren.domElement.addEventListener('touchstart',e=>{if(e.touches.length!==1)return;const t=e.touches[0];if(t.clientY>innerHeight-190&&t.clientX<160)return;if(t.clientY>innerHeight-230&&t.clientX>innerWidth-90)return;swipe=true;sx=t.clientX;sy=t.clientY;},{passive:true});
  ren.domElement.addEventListener('touchmove',e=>{if(!swipe||!e.touches[0]||P.frozen>0)return;const t=e.touches[0];P.yaw-=(t.clientX-sx)*SENS;P.pitch-=(t.clientY-sy)*SENS*0.8;P.pitch=Math.max(-1.2,Math.min(1.2,P.pitch));sx=t.clientX;sy=t.clientY;},{passive:true});
  ren.domElement.addEventListener('touchend',()=>{swipe=false;});
  const jl=document.getElementById('jl'),sl=document.getElementById('sl');
  let joyOn=false,ox,oy,R=38;
  function js(e){e.preventDefault();if(P.frozen>0)return;joyOn=true;const r=jl.getBoundingClientRect();ox=r.left+r.width/2;oy=r.top+r.height/2;jm(e);}
  function jm(e){if(!joyOn||P.frozen>0)return;const t=e.touches?e.touches[0]:e;let dx=t.clientX-ox,dy=t.clientY-oy;const l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l;}sl.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;move.x=(dx/R)*1.2;move.y=(dy/R)*1.2;}
  function je(){joyOn=false;sl.style.transform='translate(-50%,-50%)';move.x=0;move.y=0;}
  jl.addEventListener('touchstart',js,{passive:false});window.addEventListener('touchmove',jm,{passive:false});window.addEventListener('touchend',je);
}else{
  document.getElementById('jl').style.display='none';document.getElementById('desktopHint').style.display='block';
  ren.domElement.addEventListener('click',()=>{if(!document.pointerLockElement)ren.domElement.requestPointerLock();});
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement!==ren.domElement||P.frozen>0)return;P.yaw-=e.movementX*0.0022;P.pitch-=e.movementY*0.002;P.pitch=Math.max(-1.25,Math.min(1.25,P.pitch));});
  window.addEventListener('keydown',e=>{keys[e.code]=true;handleKey(e.code);});
  window.addEventListener('keyup',e=>{keys[e.code]=false;});
}
function handleKey(code){
  if(P.frozen>0)return;
  if(code==='Digit1'||code==='KeyG'){setWeapon(0);shoot();}
  if(code==='Digit2'||code==='KeyB'){setWeapon(1);shoot();}
  if(code==='Digit3'||code==='KeyC'){setWeapon(2);shoot();}
  if(code==='KeyQ')quickTurn();if(code==='KeyF')fallback();if(code==='KeyJ')doJump();if(code==='KeyR')doDash();
  if(code==='KeyP')deliverPotion();if(code==='KeyK')tryKing();
}
function setWeapon(i){P.weapon=i;}
['btnSpear','btnAxe','btnCrow'].forEach((id,i)=>{const el=document.getElementById(id);el.onclick=()=>{setWeapon(i);shoot();};el.addEventListener('touchstart',e=>{e.preventDefault();setWeapon(i);shoot();},{passive:false});});
document.getElementById('autoBtn').onclick=()=>{P.autoRun=!P.autoRun;document.getElementById('autoBtn').textContent=P.autoRun?'AUTO:ON':'AUTO RUN';};
document.getElementById('dashBtn').onclick=()=>doDash();document.getElementById('dashBtn').addEventListener('touchstart',e=>{e.preventDefault();doDash();},{passive:false});
document.getElementById('jumpBtn').onclick=()=>doJump();document.getElementById('jumpBtn').addEventListener('touchstart',e=>{e.preventDefault();doJump();},{passive:false});
document.getElementById('quickBtn').onclick=()=>quickTurn();document.getElementById('quickBtn').addEventListener('touchstart',e=>{e.preventDefault();quickTurn();},{passive:false});
document.getElementById('fallBtn').onclick=()=>fallback();document.getElementById('fallBtn').addEventListener('touchstart',e=>{e.preventDefault();fallback();},{passive:false});

function doDash(){if(P.dashT>0||P.frozen>0)return;P.dashT=0.9;const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);P.x+=fx*5.5;P.z+=fz*5.5;showMsg('DASH');}
function doJump(){if(!P.grounded||P.frozen>0)return;P.vy=7.8;P.grounded=false;showMsg('JUMP');}
function fallback(){if(P.frozen>0)return;const fx=Math.sin(P.yaw),fz=Math.cos(P.yaw);for(let i=0;i<4;i++){const tx=P.x+fx*(3+i*3),tz=P.z+fz*(3+i*3);if(!blocked(tx,P.z,0.8))P.x=tx;if(!blocked(P.x,tz,0.8))P.z=tz;}showMsg('FALLBACK');}
function quickTurn(){
  if(P.frozen>0)return;
  const POWER={serpent:5,fenrir:4,medusa:3,vampire:2,tengu:1};
  let best=null,bestScore=-1;
  monsters.forEach(mo=>{if(!mo.userData.alive)return;const d=Math.hypot(mo.position.x-P.x,mo.position.z-P.z);if(d>22)return;const score=(POWER[mo.userData.type]||1)*1000-d;if(score>bestScore){bestScore=score;best=mo;}});
  if(best){const dx=best.position.x-P.x,dz=best.position.z-P.z;P.yaw=Math.atan2(-dx,-dz);showMsg('TURN → '+best.userData.type.toUpperCase());}
  else showMsg('NO TARGET');
}


// Entities
const pickups=[],npcs=[],monsters=[],kings=[],shots=[],beams=[],fx=[];
function spawnPickup(type,x,z){
  const g=new THREE.Group();
  if(type==='herb'){const m=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.15,0.3),new THREE.MeshLambertMaterial({color:0x33aa44}));m.position.y=0.15;g.add(m);}
  else if(type==='potion'){const b=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.16,0.4,8),new THREE.MeshLambertMaterial({color:0x2266cc,transparent:true,opacity:0.85}));b.position.y=0.25;g.add(b);}
  else if(type==='spear'){const s=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.9,5),new THREE.MeshLambertMaterial({color:0x8a6a3a}));s.rotation.z=Math.PI/2;s.position.y=0.2;g.add(s);}
  else if(type==='food'){const f=new THREE.Mesh(new THREE.SphereGeometry(0.18,7,5),new THREE.MeshLambertMaterial({color:0xaa6633}));f.position.y=0.2;g.add(f);}
  else if(type.startsWith('shield')){
    const cols={gold:0xffd700,silver:0xc0c0c0,copper:0xb87333,metal:0x888888,wood:0x8a6a3a};
    const col=cols[type.split('_')[1]]||0x888;
    const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.35,0.35,0.08,10),new THREE.MeshLambertMaterial({color:col,flatShading:true}));sh.rotation.x=Math.PI/2;sh.position.y=0.2;g.add(sh);
  }
  g.position.set(x,getH(x,z),z);g.userData={type,alive:true};scene.add(g);pickups.push(g);
}

function spawnNPC(x,z){
  const g=new THREE.Group();
  const skin=new THREE.MeshLambertMaterial({color:0xc0a070});
  const cloth=new THREE.MeshLambertMaterial({color:new THREE.Color().setHSL(0.08,0.3,0.3+Math.random()*0.1)});
  for(let s of [-1,1]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.1,0.5,6),cloth);leg.position.set(s*0.12,0.25,0);g.add(leg);}
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.16,0.6,8),cloth);torso.position.y=0.8;g.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.17,9,7),skin);head.position.y=1.3;g.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(0.18,7,5),new THREE.MeshLambertMaterial({color:0x3a2a1a}));hair.position.y=1.4;hair.scale.y=0.65;g.add(hair);
  for(let s of [-1,1]){const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.45,5),skin);arm.position.set(s*0.26,0.9,0);arm.rotation.z=s*0.25;g.add(arm);}
  const barBg=new THREE.Mesh(new THREE.PlaneGeometry(0.55,0.07),new THREE.MeshBasicMaterial({color:0x330000,side:THREE.DoubleSide}));barBg.position.y=1.6;barBg.visible=false;g.add(barBg);
  const barFill=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.05),new THREE.MeshBasicMaterial({color:0x33cc55,side:THREE.DoubleSide}));barFill.position.set(0,1.6,0.01);barFill.visible=false;g.add(barFill);
  const shield=new THREE.Mesh(new THREE.TorusGeometry(0.28,0.045,5,12),new THREE.MeshLambertMaterial({color:0xffd700,transparent:true,opacity:0.85}));shield.position.y=0.95;shield.rotation.x=Math.PI/2;shield.visible=false;g.add(shield);
  g.position.set(x,getH(x,z),z);
  g.userData={alive:true,hp:100,dir:Math.random()*6.28,barFill,barBg,underAttack:false,outT:0,defense:0,shield,lakeHideT:0,frozen:0};
  scene.add(g);npcs.push(g);
}

function hpBar(g,y,w=1.2){
  const barBg=new THREE.Mesh(new THREE.PlaneGeometry(w,0.1),new THREE.MeshBasicMaterial({color:0x330000,side:THREE.DoubleSide}));barBg.position.y=y;g.add(barBg);
  const barFill=new THREE.Mesh(new THREE.PlaneGeometry(w*0.94,0.07),new THREE.MeshBasicMaterial({color:0xee3333,side:THREE.DoubleSide}));barFill.position.set(0,y,0.01);g.add(barFill);
  return {barFill,barBg};
}

// ===== MONSTERS =====
// Jörmungandr - World Serpent (highest everything)
function makeSerpent(x,z){
  const g=new THREE.Group();
  const mat=new THREE.MeshLambertMaterial({color:0x1a5a4a,flatShading:true});
  const dark=new THREE.MeshLambertMaterial({color:0x0d3a30,flatShading:true});
  for(let i=0;i<12;i++){
    const seg=new THREE.Mesh(new THREE.SphereGeometry(0.7-i*0.035,12,10),i%2?mat:dark);
    seg.scale.set(1.4,0.85,1.25);seg.position.set(Math.sin(i*0.5)*0.35,0.5+i*0.18, -i*0.5);g.add(seg);
  }
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.65,12,10),mat);head.scale.set(1.35,0.9,1.55);head.position.set(0.25,1.3,1.0);g.add(head);
  const jaw=new THREE.Mesh(new THREE.SphereGeometry(0.25,7,5),dark);jaw.scale.set(1.1,0.5,1.3);jaw.position.set(0.2,0.75,1.2);g.add(jaw);
  for(let s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(0.08,6,5),new THREE.MeshBasicMaterial({color:0xff2200}));eye.position.set(s*0.2,1.15,1.3);g.add(eye);}
  // fangs
  for(let s of [-1,1]){const fang=new THREE.Mesh(new THREE.ConeGeometry(0.04,0.25,4),new THREE.MeshLambertMaterial({color:0xeee}));fang.position.set(s*0.12,0.7,1.45);fang.rotation.x=Math.PI;g.add(fang);}
  const bars=hpBar(g,3.2,1.6);g.position.set(x,getH(x,z)+0.2,z);
  g.userData={type:'serpent',atk:'venom',hp:300,maxHp:300,def:0.4,alive:true,t:0,attackCD:2.8,aggro:false,speed:3.8,animT:0,dmg:16,...bars};
  scene.add(g);monsters.push(g);
}

// Fenrir
function makeFenrir(x,z){
  const g=new THREE.Group();
  const mat=new THREE.MeshLambertMaterial({color:0x5a5a5a,flatShading:true});
  const dark=new THREE.MeshLambertMaterial({color:0x2a2a2a,flatShading:true});
  const body=new THREE.Mesh(new THREE.SphereGeometry(0.85,12,9),mat);body.scale.set(1.2,0.9,1.7);body.position.y=0.95;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.45,10,8),mat);head.scale.set(1.1,0.9,1.3);head.position.set(0,1.3,1.2);g.add(head);
  const snout=new THREE.Mesh(new THREE.SphereGeometry(0.25,8,6),dark);snout.scale.set(0.8,0.7,1.4);snout.position.set(0,1.15,1.65);g.add(snout);
  // wolf ears (pointed but not horns)
  for(let s of [-1,1]){const ear=new THREE.Mesh(new THREE.ConeGeometry(0.1,0.28,5),mat);ear.position.set(s*0.22,1.65,1.05);ear.rotation.x=-0.3;g.add(ear);}
  // thicker wolf neck fur
  const fur=new THREE.Mesh(new THREE.SphereGeometry(0.4,8,6),dark);fur.position.set(0,1.15,0.7);fur.scale.set(1.2,0.7,1);g.add(fur);
  for(let s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(0.07,6,5),new THREE.MeshBasicMaterial({color:0xffaa00}));eye.position.set(s*0.18,1.4,1.5);g.add(eye);}
  for(let i=0;i<4;i++){const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.14,0.75,7),mat);leg.position.set((i%2?0.4:-0.4),0.38,(i<2?0.55:-0.55));g.add(leg);}
  const clawL=new THREE.Mesh(new THREE.ConeGeometry(0.12,0.4,5),new THREE.MeshLambertMaterial({color:0xddd}));clawL.position.set(-0.55,0.9,1.0);clawL.rotation.x=-0.6;g.add(clawL);
  const clawR=clawL.clone();clawR.position.x=0.55;g.add(clawR);
  const tail=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.12,1.2,6),mat);tail.position.set(0,1.0,-1.3);tail.rotation.x=0.4;g.add(tail);
  const bars=hpBar(g,2.4,1.3);g.position.set(x,getH(x,z),z);
  g.userData={type:'fenrir',atk:'claw',hp:220,maxHp:220,def:0.22,alive:true,t:0,attackCD:2.0,aggro:false,speed:5.8,animT:0,claws:[clawL,clawR],dmg:13,...bars};
  scene.add(g);monsters.push(g);
}

// Medusa
function makeMedusa(x,z){
  const g=new THREE.Group();
  const mat=new THREE.MeshLambertMaterial({color:0x4a6a4a,flatShading:true});
  const skin=new THREE.MeshLambertMaterial({color:0x8a9a70,flatShading:true});
  const body=new THREE.Mesh(new THREE.SphereGeometry(0.5,10,8),skin);body.scale.set(1,1.4,0.9);body.position.y=1.4;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.35,10,8),skin);head.position.set(0,2.3,0.15);g.add(head);
  // snake hair
  for(let i=0;i<8;i++){
    const ang=(i/8)*6.28;
    const snake=new THREE.Mesh(new THREE.SphereGeometry(0.1,6,5),mat);
    snake.scale.set(0.7,0.7,1.8);
    snake.position.set(Math.cos(ang)*0.35,2.5+Math.sin(i)*0.1,Math.sin(ang)*0.35);
    g.add(snake);
  }
  // eyes (freeze)
  for(let s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(0.06,6,5),new THREE.MeshBasicMaterial({color:0x44ff88}));eye.position.set(s*0.12,2.35,0.4);g.add(eye);}
  // snake lower body
  for(let i=0;i<5;i++){
    const seg=new THREE.Mesh(new THREE.SphereGeometry(0.35-i*0.04,8,6),mat);
    seg.position.set(0,0.5-i*0.05,-0.3-i*0.4);g.add(seg);
  }
  const bars=hpBar(g,3.0,1.2);g.position.set(x,getH(x,z),z);
  g.userData={type:'medusa',atk:'freeze',hp:160,maxHp:160,def:0.28,alive:true,t:0,attackCD:2.5,aggro:false,speed:4.3,animT:0,dmg:11,...bars};
  scene.add(g);monsters.push(g);
}

// Vampire
function makeVampire(x,z){
  const g=new THREE.Group();
  const mat=new THREE.MeshLambertMaterial({color:0x2a2a3a,flatShading:true});
  const skin=new THREE.MeshLambertMaterial({color:0xc0b0a0,flatShading:true});
  const body=new THREE.Mesh(new THREE.SphereGeometry(0.32,10,8),mat);body.scale.set(1,1.4,0.85);body.position.y=1.05;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.22,9,7),skin);head.position.set(0,1.75,0.08);g.add(head);
  // cape
  const cape=new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.5),new THREE.MeshLambertMaterial({color:0x4a1020,side:THREE.DoubleSide,flatShading:true}));
  cape.position.set(0,1.4,-0.35);g.add(cape);
  // fangs
  for(let s of [-1,1]){const fang=new THREE.Mesh(new THREE.ConeGeometry(0.03,0.12,4),new THREE.MeshLambertMaterial({color:0xeee}));fang.position.set(s*0.06,2.0,0.3);fang.rotation.x=Math.PI;g.add(fang);}
  for(let s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(0.05,5,4),new THREE.MeshBasicMaterial({color:0xff0000}));eye.position.set(s*0.1,2.2,0.28);g.add(eye);}
  for(let s of [-1,1]){const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.6,5),skin);arm.position.set(s*0.4,1.4,0.1);arm.rotation.z=s*0.4;g.add(arm);}
  for(let s of [-1,1]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.09,0.7,6),mat);leg.position.set(s*0.15,0.35,0);g.add(leg);}
  const bars=hpBar(g,2.7,1.1);g.position.set(x,getH(x,z),z);
  g.userData={type:'vampire',atk:'bite',hp:90,maxHp:90,def:0.1,alive:true,t:0,attackCD:2.2,aggro:false,speed:5.0,animT:0,dmg:18,...bars};
  scene.add(g);monsters.push(g);
}

// Tengu (dog-like with wings)
function makeTengu(x,z){
  const g=new THREE.Group();
  const mat=new THREE.MeshLambertMaterial({color:0x5a3a2a,flatShading:true});
  const red=new THREE.MeshLambertMaterial({color:0x8a2a1a,flatShading:true});
  const body=new THREE.Mesh(new THREE.SphereGeometry(0.55,10,8),mat);body.scale.set(1.1,1.0,1.3);body.position.y=0.9;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.35,9,7),red);head.position.set(0,1.55,0.5);g.add(head);
  // long nose
  const nose=new THREE.Mesh(new THREE.ConeGeometry(0.08,0.4,5),red);nose.position.set(0,1.5,0.85);nose.rotation.x=-Math.PI/2;g.add(nose);
  for(let s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(0.05,5,4),new THREE.MeshBasicMaterial({color:0xffcc00}));eye.position.set(s*0.12,1.65,0.7);g.add(eye);}
  // wings
  const wMat=new THREE.MeshLambertMaterial({color:0x3a2a1a,side:THREE.DoubleSide,flatShading:true});
  const w1=new THREE.Mesh(new THREE.PlaneGeometry(1.4,0.9),wMat);w1.position.set(-0.9,1.3,0);g.add(w1);
  const w2=new THREE.Mesh(new THREE.PlaneGeometry(1.4,0.9),wMat);w2.position.set(0.9,1.3,0);g.add(w2);
  for(let i=0;i<4;i++){const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.1,0.55,6),mat);leg.position.set((i%2?0.25:-0.25),0.28,(i<2?0.3:-0.3));g.add(leg);}
  const bars=hpBar(g,2.3,1.1);g.position.set(x,getH(x,z),z);
  g.userData={type:'tengu',atk:'lift',hp:120,maxHp:120,def:0.15,alive:true,t:0,attackCD:3.0,aggro:false,speed:3.4,animT:0,wings:[w1,w2],dmg:0,canFly:true,...bars};
  scene.add(g);monsters.push(g);
}

function spawnRandomMonster(x,z){
  const r=Math.random();
  if(r<0.25)makeVampire(x,z);
  else if(r<0.45)makeTengu(x,z);
  else if(r<0.65)makeMedusa(x,z);
  else if(r<0.85)makeFenrir(x,z);
  else makeSerpent(x,z);
}

// ===== LEGENDARY KINGS =====
function spawnKing(kind){
  const g=new THREE.Group();
  if(kind==='arthur'){
    // British royal attire — blue/red tunic, gold trim, crown, cape, sword
    const tunic=new THREE.MeshLambertMaterial({color:0x1a3a6a,flatShading:true});
    const gold=new THREE.MeshLambertMaterial({color:0xffd700,flatShading:true});
    const body=new THREE.Mesh(new THREE.SphereGeometry(0.48,12,10),tunic);body.scale.set(1,1.55,0.9);body.position.y=1.45;g.add(body);
    // red cape
    const cape=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.6),new THREE.MeshLambertMaterial({color:0x8a1020,side:THREE.DoubleSide,flatShading:true}));
    cape.position.set(0,1.5,-0.4);g.add(cape);
    // gold belt
    const belt=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.42,0.12,10),gold);belt.position.y=1.05;g.add(belt);
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.28,10,8),new THREE.MeshLambertMaterial({color:0xd0a070}));head.position.y=2.3;g.add(head);
    // ornate crown with points
    const crown=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.3,0.18,8),gold);crown.position.y=2.55;g.add(crown);
    for(let i=0;i<5;i++){const pt=new THREE.Mesh(new THREE.ConeGeometry(0.04,0.15,4),gold);pt.position.set(Math.cos(i*1.25)*0.22,2.7,Math.sin(i*1.25)*0.22);g.add(pt);}
    // longsword
    const blade=new THREE.Mesh(new THREE.BoxGeometry(0.07,1.4,0.04),new THREE.MeshLambertMaterial({color:0xcce0ff,flatShading:true}));blade.position.set(0.55,1.9,0.25);g.add(blade);
    const hilt=new THREE.Mesh(new THREE.BoxGeometry(0.25,0.08,0.08),gold);hilt.position.set(0.55,1.25,0.25);g.add(hilt);
    g.userData={kind,life:72,t:0,atk:18,mode:'sword'};
  } else if(kind==='david'){
    // Distinct King David: white/blue robes, beard, tefillin head+arm, harp, strong gold aura
    const robe=new THREE.MeshLambertMaterial({color:0xe8e0d0,flatShading:true});
    const trim=new THREE.MeshLambertMaterial({color:0x2a4a8a,flatShading:true});
    const skin=new THREE.MeshLambertMaterial({color:0xc4a574,flatShading:true});
    // lower robe
    const skirt=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.7,1.1,12),robe);
    skirt.position.y=0.7;g.add(skirt);
    // torso
    const body=new THREE.Mesh(new THREE.SphereGeometry(0.48,12,10),robe);
    body.scale.set(1,1.35,0.85);body.position.y=1.55;g.add(body);
    // blue sash
    const sash=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,0.15,12),trim);
    sash.position.y=1.15;g.add(sash);
    // head
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.3,11,9),skin);head.position.y=2.35;g.add(head);
    // beard
    const beard=new THREE.Mesh(new THREE.SphereGeometry(0.22,8,6),new THREE.MeshLambertMaterial({color:0x3a2a18,flatShading:true}));
    beard.scale.set(0.9,1.1,0.7);beard.position.set(0,2.1,0.18);g.add(beard);
    // hair
    const hair=new THREE.Mesh(new THREE.SphereGeometry(0.32,9,7),new THREE.MeshLambertMaterial({color:0x2a1a0c,flatShading:true}));
    hair.position.y=2.5;hair.scale.y=0.7;g.add(hair);
    // tefillin box forehead (black, clear)
    const tefHead=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.12,0.1),new THREE.MeshLambertMaterial({color:0x111,flatShading:true}));
    tefHead.position.set(0,2.55,0.32);g.add(tefHead);
    // head strap
    const headStrap=new THREE.Mesh(new THREE.TorusGeometry(0.28,0.025,5,14),new THREE.MeshLambertMaterial({color:0x111}));
    headStrap.position.set(0,2.4,0.05);headStrap.rotation.x=Math.PI/2;g.add(headStrap);
    // left arm + tefillin
    const armL=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.7,7),skin);
    armL.position.set(-0.55,1.55,0.15);armL.rotation.z=0.4;g.add(armL);
    const tefArm=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.12,0.12),new THREE.MeshLambertMaterial({color:0x111,flatShading:true}));
    tefArm.position.set(-0.7,1.35,0.2);g.add(tefArm);
    // arm wraps
    for(let w=0;w<3;w++){
      const wr=new THREE.Mesh(new THREE.TorusGeometry(0.09,0.02,4,10),new THREE.MeshLambertMaterial({color:0x111}));
      wr.position.set(-0.6,1.45-w*0.12,0.15);wr.rotation.z=0.4;g.add(wr);
    }
    // right arm
    const armR=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.7,7),skin);
    armR.position.set(0.55,1.55,0.15);armR.rotation.z=-0.4;g.add(armR);
    // small harp
    const harp=new THREE.Mesh(new THREE.TorusGeometry(0.25,0.04,6,12,Math.PI),new THREE.MeshLambertMaterial({color:0xc8a040,flatShading:true}));
    harp.position.set(0.7,1.6,0.25);harp.rotation.y=Math.PI/2;g.add(harp);
    // strong holy aura (double layer)
    const aura=new THREE.Mesh(new THREE.SphereGeometry(1.5,14,12),new THREE.MeshBasicMaterial({color:0xffe566,transparent:true,opacity:0.28}));
    aura.position.y=1.6;g.add(aura);
    const aura2=new THREE.Mesh(new THREE.SphereGeometry(1.1,12,10),new THREE.MeshBasicMaterial({color:0xfff8aa,transparent:true,opacity:0.2}));
    aura2.position.y=1.6;g.add(aura2);
    g.userData={kind,life:72,t:0,atk:28,mode:'pray',phase:0,aura,aura2};
  } else { // Genghis Khan — Mongol look
    const mat=new THREE.MeshLambertMaterial({color:0x4a3020,flatShading:true});
    const body=new THREE.Mesh(new THREE.SphereGeometry(0.48,12,10),mat);body.scale.set(1.15,1.4,1.0);body.position.y=1.4;g.add(body);
    // fur coat trim
    const fur=new THREE.Mesh(new THREE.TorusGeometry(0.5,0.1,6,12),new THREE.MeshLambertMaterial({color:0x8a6a3a,flatShading:true}));
    fur.position.y=1.9;fur.rotation.x=Math.PI/2;g.add(fur);
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.28,10,8),new THREE.MeshLambertMaterial({color:0xb09060}));head.position.y=2.2;g.add(head);
    // Mongol helmet / hat
    const hat=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.32,0.3,8),new THREE.MeshLambertMaterial({color:0x3a2a15,flatShading:true}));
    hat.position.y=2.45;g.add(hat);
    const spike=new THREE.Mesh(new THREE.ConeGeometry(0.06,0.2,5),new THREE.MeshLambertMaterial({color:0x888}));spike.position.y=2.7;g.add(spike);
    // mustache
    const must=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.04,0.06),new THREE.MeshLambertMaterial({color:0x2a1a0a}));must.position.set(0,2.1,0.28);g.add(must);
    // composite bow
    const bow=new THREE.Mesh(new THREE.TorusGeometry(0.45,0.05,6,14,Math.PI),new THREE.MeshLambertMaterial({color:0x6a4a2a}));
    bow.position.set(0.55,1.65,0.2);bow.rotation.y=Math.PI/2;g.add(bow);
    // quiver
    const quiver=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.5,6),new THREE.MeshLambertMaterial({color:0x5a3a1a}));
    quiver.position.set(-0.5,1.5,-0.2);g.add(quiver);
    g.userData={kind,life:72,t:0,atk:22,mode:'arrow'};
  }
  g.position.set(P.x+8,0,P.z);scene.add(g);kings.push(g);sfx.king();showMsg('KING: '+kind.toUpperCase());
}

// VFX
function spawnFX(type,pos,extra={}){
 sound(type,Math.hypot(pos.x-P.x,pos.z-P.z));
  const g=new THREE.Group();g.position.copy(pos);
  if(type==='claw'){for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(0.08,0.7,5),new THREE.MeshBasicMaterial({color:0xffeeaa,transparent:true,opacity:0.9}));c.position.set((i-1)*0.25,0.6,0.3);c.rotation.x=-0.9;g.add(c);}g.userData={life:0.35,maxLife:0.35};}
  else if(type==='venom'){for(let i=0;i<8;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(0.1,5,4),new THREE.MeshBasicMaterial({color:0x44ff44,transparent:true,opacity:0.8}));p.position.set((Math.random()-0.5)*1.2,0.3+Math.random()*0.8,(Math.random()-0.5)*1.2);g.add(p);}g.userData={life:0.5,maxLife:0.5};}
  else if(type==='freeze'){const ring=new THREE.Mesh(new THREE.RingGeometry(0.5,1.5,16),new THREE.MeshBasicMaterial({color:0x88ddff,side:THREE.DoubleSide,transparent:true,opacity:0.7}));ring.rotation.x=-Math.PI/2;g.add(ring);g.userData={life:0.5,maxLife:0.5};}
  else if(type==='bite'){for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(0.08,5,4),new THREE.MeshBasicMaterial({color:0xaa0000}));p.position.set((Math.random()-0.5)*0.5,0.8+Math.random()*0.4,(Math.random()-0.5)*0.3);g.add(p);}g.userData={life:0.4,maxLife:0.4};}
  else if(type==='lift'){const spiral=new THREE.Mesh(new THREE.TorusGeometry(0.8,0.1,6,12),new THREE.MeshBasicMaterial({color:0xaa6644,transparent:true,opacity:0.7}));spiral.position.y=1.5;g.add(spiral);g.userData={life:0.6,maxLife:0.6};}
  else if(type==='sword'){const arc=new THREE.Mesh(new THREE.TorusGeometry(1.0,0.08,6,12,Math.PI),new THREE.MeshBasicMaterial({color:0xaaccff,transparent:true,opacity:0.85}));arc.rotation.x=0.3;arc.position.y=1;g.add(arc);g.userData={life:0.35,maxLife:0.35};}
  else if(type==='storm'||type==='lightning'||type==='comet'){
    const col=type==='comet'?0xff8844:0x88ccff;
    for(let i=0;i<10;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(0.12,5,4),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.85}));p.position.set((Math.random()-0.5)*3,Math.random()*4,(Math.random()-0.5)*3);g.add(p);}
    g.userData={life:0.7,maxLife:0.7};
  }
  else if(type==='horses'){for(let i=0;i<5;i++){const h=new THREE.Mesh(new THREE.SphereGeometry(0.25,6,5),new THREE.MeshBasicMaterial({color:0x5a3a1a,transparent:true,opacity:0.8}));h.position.set((i-2)*0.6,0.4,(Math.random()-0.5)*0.5);g.add(h);}g.userData={life:0.6,maxLife:0.6};}
  else if(type==='crow'){for(let i=0;i<6;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(0.12,5,4),new THREE.MeshBasicMaterial({color:0x111}));c.position.set((Math.random()-0.5)*1.5,1+Math.random(),(Math.random()-0.5)*1.5);g.add(c);}g.userData={life:0.8,maxLife:0.8};}
  else g.userData={life:0.3,maxLife:0.3};
  scene.add(g);fx.push(g);
}
function updateFX(dt){
  for(let i=fx.length-1;i>=0;i--){
    const f=fx[i];
    // flying crow particles (mesh-based)
    if(f.userData && f.userData.isCrow && f.mesh){
      f.userData.life-=dt;
      const ud=f.userData;
      if(ud.wings){
        ud.wings[0].rotation.z = Math.sin(performance.now()*0.025)*0.8;
        ud.wings[1].rotation.z = -Math.sin(performance.now()*0.025)*0.8;
      }
      // Always prefer live target position; never fall back to 0,0 village center
      let center;
      if(ud.target && ud.target.userData && ud.target.userData.alive){
        center = ud.target.position.clone();
        ud.dest.set(center.x, center.y, center.z); // keep last known good
      } else {
        center = ud.dest.clone();
      }
      // if dest is still invalid (near origin with no target), retire crow
      if(!ud.target && Math.hypot(center.x, center.z)<1){
        scene.remove(f.mesh); fx.splice(i,1); continue;
      }
      const elapsed = ud.maxLife - ud.life;
      if(ud.phase==='fly'){
        const t = Math.min(1, elapsed / 0.9);
        const dest = center.clone(); dest.y += 1.4;
        f.mesh.position.lerpVectors(ud.start, dest, t);
        f.mesh.position.y += Math.sin(t*Math.PI)*2;
        f.mesh.lookAt(dest);
        if(t>=1){ ud.phase='orbit'; ud.orbitT=0;
          if(!ud.dmgApplied && ud.target && ud.target.userData && ud.target.userData.alive){
            ud.dmgApplied=true;
            const dmg=90*(1-(ud.target.userData.def||0));
            ud.target.userData.hp-=dmg; ud.target.userData.aggro=true;
            showMsg('CROW ASSAULT!'); sfx.hit();
            if(ud.target.userData.hp<=0) killMonster(ud.target);
          }
        }
      } else {
        ud.orbitT = (ud.orbitT||0) + dt;
        ud.orbitAng += dt * 3.2;
        const r = ud.orbitR || 2.4;
        f.mesh.position.set(
          center.x + Math.cos(ud.orbitAng)*r,
          center.y + 1.5 + Math.sin(ud.orbitT*4)*0.35,
          center.z + Math.sin(ud.orbitAng)*r
        );
        f.mesh.lookAt(center.x, center.y+1.2, center.z);
      }
      if(ud.life<=0){scene.remove(f.mesh);fx.splice(i,1);}
      continue;
    }
    if(f.userData && f.userData.isComet && f.mesh){
      f.userData.life-=dt;
      const t=1-Math.max(0,f.userData.life/f.userData.maxLife);
      f.mesh.position.lerpVectors(f.userData.start, f.userData.dest, t);
      if(f.userData.life<=0){scene.remove(f.mesh);fx.splice(i,1);}
      continue;
    }
    if(f.userData && f.userData.isStormCloud && f.mesh){
      f.userData.life-=dt;
      f.mesh.position.x += Math.sin(performance.now()*0.003)*0.05;
      f.mesh.material.opacity = Math.max(0, f.userData.life/f.userData.maxLife*0.7);
      if(f.userData.life<=0){scene.remove(f.mesh);fx.splice(i,1);}
      continue;
    }
    f.userData.life-=dt;const t=Math.max(0,f.userData.life/f.userData.maxLife);
    if(f.children) f.children.forEach(c=>{if(c.material&&c.material.opacity!==undefined)c.material.opacity=t*0.9;});
    if(f.userData.life<=0){scene.remove(f);fx.splice(i,1);}
  }
}

// Combat
function shoot(){
  if(P.cd>0||transitioning||P.frozen>0)return;
  if(P.weapon===2){ // crow
    if(P.crows<=0){showMsg('NO CROWS');return;}
    // First crow of the game/round is food-free; later need 5 food
    const needFood = !(P.crowsUsed===0 || P.crowsUsed===undefined);
    if(needFood && P.food<5){showMsg('NEED 5 FOOD FOR CROW');return;}
    P.crows--;
    if(needFood) P.food-=5;
    P.crowsUsed=(P.crowsUsed||0)+1;
    P.cd=1.0;updateAmmo();sfx.shoot();
    // nearest monster + visible crow flock
    let best=null,bd=40;
    monsters.forEach(mo=>{if(!mo.userData.alive)return;const d=mo.position.distanceTo(cam.position);if(d<bd){bd=d;best=mo;}});
    if(best){
      // spawn flying crows from player to target
      // Crows fly to target, CIRCLE for 5s, THEN deal damage
      const crowTarget = best;
      for(let i=0;i<10;i++){
        const cg=new THREE.Group();
        const mat=new THREE.MeshBasicMaterial({color:0x0a0a0a});
        const body=new THREE.Mesh(new THREE.SphereGeometry(0.22,6,5),mat);
        body.scale.set(1.0,0.65,1.6); cg.add(body);
        const head=new THREE.Mesh(new THREE.SphereGeometry(0.12,5,4),mat);
        head.position.set(0,0.05,0.28); cg.add(head);
        const beak=new THREE.Mesh(new THREE.ConeGeometry(0.04,0.16,4),new THREE.MeshBasicMaterial({color:0x444}));
        beak.rotation.x=-Math.PI/2; beak.position.set(0,0.02,0.42); cg.add(beak);
        const wMat=new THREE.MeshBasicMaterial({color:0x111,side:THREE.DoubleSide});
        const w1=new THREE.Mesh(new THREE.PlaneGeometry(0.7,0.28),wMat);
        w1.position.set(-0.4,0.08,0); cg.add(w1);
        const w2=new THREE.Mesh(new THREE.PlaneGeometry(0.7,0.28),wMat);
        w2.position.set(0.4,0.08,0); cg.add(w2);
        const tail=new THREE.Mesh(new THREE.PlaneGeometry(0.15,0.3),wMat);
        tail.position.set(0,0,-0.35); tail.rotation.x=Math.PI/2; cg.add(tail);
        const startP=cam.position.clone();
        startP.y+=1.0; startP.x+=(Math.random()-0.5)*2.5; startP.z+=(Math.random()-0.5)*2.5;
        cg.position.copy(startP);
        scene.add(cg);
        const ang0 = (i/10)*Math.PI*2;
        const destP = crowTarget.position.clone();
        fx.push({mesh:cg, userData:{
          life:6.2, maxLife:6.2, isCrow:true, phase:'fly',
          dest: destP, start:startP.clone(),
          wings:[w1,w2], target:crowTarget, orbitAng:ang0, orbitR:2.2+Math.random()*0.8,
          dmgApplied:false
        }});
      }
      showMsg('CROWS EN ROUTE — 5s ATTACK');
      // Damage applied after circle time inside updateFX
    } else showMsg('NO TARGET UNDER CROSSHAIR');
    return;
  }
  if(P.weapon===1){ // axe melee
    P.cd=0.4;sfx.shoot();
    const origin=cam.position.clone();
    const dir=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion);
    monsters.forEach(mo=>{
      if(!mo.userData.alive)return;
      const to=new THREE.Vector3().subVectors(mo.position,origin);
      if(to.length()>4.5)return;
      if(to.normalize().dot(dir)<0.5)return;
      const dmg=40*(1-(mo.userData.def||0));
      mo.userData.hp-=dmg;mo.userData.aggro=true;
      showMsg('AXE HIT');sfx.hit();
      if(mo.userData.hp<=0)killMonster(mo);
    });
    return;
  }
  // spear
  if(P.spears<=0){showMsg('NO SPEARS');return;}
  P.spears--;P.cd=0.25;updateAmmo();sfx.shoot();
  const origin=cam.position.clone();
  const dir=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.8,5),new THREE.MeshBasicMaterial({color:0xccaa66}));
  mesh.position.copy(origin);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);scene.add(mesh);
  shots.push({mesh,vel:dir.multiplyScalar(70),life:2.2,dmg:55});
}

let crowKillWindow=[], kingKillWindow=[];
function killMonster(mo,credit='player'){if(credit==='player')clashPlayerKills++;
  mo.userData.alive=false;scene.remove(mo);P.kills++;
  const now=performance.now()/1000;
  // Crow: 6 kills under 1 min
  crowKillWindow.push(now); crowKillWindow=crowKillWindow.filter(t=>now-t<60);
  if(crowKillWindow.length>=6){
    P.crows++; crowKillWindow=[]; updateAmmo(); showMsg('CROW +1');
  }
  // King: 12 kills under 1.5 min
  kingKillWindow.push(now); kingKillWindow=kingKillWindow.filter(t=>now-t<90);
  if(kingKillWindow.length>=9 && kingSummonsUsed<maxKings && !kingReady){
    kingReady=true; document.getElementById('kingBtn').style.display='block'; showMsg('LEGENDARY KING READY');
  }
  updateUI();showMsg((mo.userData.type==='godzilla'?'FAZILLA':mo.userData.type.toUpperCase())+' DOWN');sfx.hit();
}

function tryKing(){
  if(!kingReady||kingSummonsUsed>=maxKings)return;
  kingReady=false;kingUsed=true;kingSummonsUsed++;
  document.getElementById('kingBtn').style.display='none';
  const r=Math.random();
  spawnKing(r<0.28?'david':r<0.6?'khan':'arthur');
}
document.getElementById('kingBtn').onclick=tryKing;

let nearNPC=null;
function deliverPotion(){
  if(P.potions<=0||!nearNPC)return;
  if(nearNPC.userData.hp>=100){showMsg('NPC ALREADY FULL');return;}
  P.potions--;nearNPC.userData.hp=Math.min(100,nearNPC.userData.hp+33);updateAmmo();showMsg('POTION +33%');sfx.pick();
}
document.getElementById('deliverBtn').onclick=deliverPotion;
document.getElementById('giftBtn').onclick=()=>{
  if(P.shields<=0||!nearNPC)return;
  P.shields--;nearNPC.userData.defense=Math.min(5,(nearNPC.userData.defense||0)+1);
  nearNPC.userData.shield.visible=true;
  const cols=[0x8a6a3a,0x888888,0xb87333,0xc0c0c0,0xffd700];
  nearNPC.userData.shield.material.color.set(cols[nearNPC.userData.defense-1]||0xffd700);
  updateAmmo();showMsg('SHIELD TIER '+nearNPC.userData.defense);sfx.pick();
};

function showMsg(t){const el=document.getElementById('msg');el.textContent=t;el.style.opacity='1';clearTimeout(showMsg.tm);showMsg.tm=setTimeout(()=>el.style.opacity='0',1200);}
function updateUI(){document.getElementById('hpFill').style.width=P.hp+'%';document.getElementById('kills').textContent=P.kills;}
function updateAmmo(){
  document.getElementById('spears').textContent=P.spears;
  document.getElementById('crows').textContent=P.crows;
  document.getElementById('food').textContent=P.food;
  document.getElementById('herbs').textContent=P.herbs;
  document.getElementById('potions').textContent=P.potions;
  document.getElementById('shields').textContent=P.shields;
}
function updateNPCUI(alive,dead){document.getElementById('npcAlive').textContent=alive;document.getElementById('npcDead').textContent=dead;document.getElementById('npcTotal').textContent=NPC_COUNT;document.getElementById('npcFail').textContent=NPC_FAIL;}

// Minimap
const mm=document.getElementById('mm'),mmCtx=mm.getContext('2d');
const mmBig=document.getElementById('mmBig'),bigCtx=mmBig.getContext('2d');
function drawMap(ctx,S){
  ctx.fillStyle='#1a2a1a';ctx.fillRect(0,0,S,S);
  const half=MAP*0.52,sc=S/(half*2),cx=S/2,cy=S/2;
  ctx.strokeStyle='#ff3333';ctx.lineWidth=2;ctx.beginPath();
  for(let i=0;i<=48;i++){const ang=(i/48)*Math.PI*2;const sampleR=zoneBaseR*(1+Math.sin(ang*2.3+zoneTime*0.15)*0.18+Math.sin(ang*3.7-zoneTime*0.1)*0.12+Math.sin(ang*1.1+zoneTime*0.08)*0.1);const px=cx+(zoneCenter.x+Math.cos(ang)*sampleR)*sc;const py=cy+(zoneCenter.z+Math.sin(ang)*sampleR)*sc;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}
  ctx.closePath();ctx.stroke();
  monsters.forEach(m=>{if(!m.userData.alive)return;ctx.fillStyle='#111';ctx.beginPath();ctx.arc(cx+m.position.x*sc,cy+m.position.z*sc,S>250?5:3.5,0,Math.PI*2);ctx.fill();});
  npcs.forEach(n=>{if(!n.userData.alive)return;ctx.fillStyle=n.userData.underAttack?'#ff2030':'#fff';ctx.beginPath();ctx.arc(cx+n.position.x*sc,cy+n.position.z*sc,S>250?4.5:3,0,Math.PI*2);ctx.fill();});
  ctx.fillStyle='#0ff';ctx.beginPath();ctx.arc(cx+P.x*sc,cy+P.z*sc,S>250?6:4.5,0,Math.PI*2);ctx.fill();
  const ang=-P.yaw;ctx.strokeStyle='#0ff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx+P.x*sc,cy+P.z*sc);ctx.lineTo(cx+P.x*sc+Math.sin(ang)*12,cy+P.z*sc-Math.cos(ang)*12);ctx.stroke();
}
function drawMinimap(){drawMap(mmCtx,240);}
document.getElementById('minimap').onclick=()=>{document.getElementById('mapModal').style.display='flex';drawMap(bigCtx,360);};
document.getElementById('mapClose').onclick=()=>{document.getElementById('mapModal').style.display='none';};
document.getElementById('mapModal').onclick=e=>{if(e.target.id==='mapModal')document.getElementById('mapModal').style.display='none';};

function getCheckpoint(lv){return Math.floor((lv-1)/10)*10+1;}
function calcFailThreshold(count,lv){const pct=Math.max(0.38,0.95-(lv-1)*0.0055);return Math.max(3,Math.ceil(count*pct));}
function clearWorld(){
  monsters.forEach(m=>scene.remove(m));monsters.length=0;npcs.forEach(n=>scene.remove(n));npcs.length=0;
  pickups.forEach(p=>scene.remove(p));pickups.length=0;shots.forEach(s=>scene.remove(s.mesh));shots.length=0;
  beams.forEach(b=>{scene.remove(b.bolt);if(b.flash)scene.remove(b.flash);});beams.length=0;
  fx.forEach(f=>{if(f&&f.mesh)scene.remove(f.mesh);else if(f)scene.remove(f);});fx.length=0;
  beams.forEach(b=>{if(b.bolt)scene.remove(b.bolt);if(b.flash)scene.remove(b.flash);});beams.length=0;
  kings.forEach(k=>scene.remove(k));kings.length=0;
  killWindow=[];crowKillWindow=[];kingKillWindow=[];kingReady=false;document.getElementById('kingBtn').style.display='none';
}
function playerDie(reason){
  if(mode==='vs'){endVsMatch(reason);return;}
  started=false;transitioning=false;
  const cp=getCheckpoint(level);
  document.getElementById('start').style.display='flex';
  document.getElementById('start').innerHTML=`<h1>${reason||'YOU DIED'}</h1><p style="margin:10px 0">Reached Lv.${level} · Checkpoint Lv.${cp}</p><button class="menuBtn" id="reSolo">RESTART Lv.${cp}</button><button class="menuBtn alt" id="reMenu">MAIN MENU</button>`;
  document.getElementById('reSolo').onclick=()=>{document.getElementById('start').style.display='none';started=true;startSoloLevel(cp);};
  document.getElementById('reMenu').onclick=()=>location.reload();
}
function showWinScreen(){started=false;transitioning=false;document.getElementById('winScreen').style.display='flex';}
document.getElementById('winRestart').onclick=()=>{document.getElementById('winScreen').style.display='none';started=true;startSoloLevel(1);};
document.getElementById('winQuit').onclick=()=>location.reload();

function startSoloLevel(lv){
  mode='solo';clearWorld();level=lv;document.getElementById('level').textContent=level;
  document.getElementById('scoreInfo').style.display='none';document.getElementById('levelLabel').style.display='block';
  P.x=5;P.z=15;P.hp=100;P.spears=15;P.crows=1;P.food=0;P.herbs=0;P.potions=0;P.shields=1;
  P.kills=0;P.crowsUsed=0;P.iframes=0;P.vy=0;P.grounded=true;P.lakeHideT=0;P.frozen=0;P.venomStacks=[];P.venomDot=0;
  updateUI();updateAmmo();matchTime=ROUND_TIME;zoneBaseR=95;zoneTime=0;zoneCenter.set(0,0,0);spawnTimer=3;transitioning=false;
  maxKings=1;kingSummonsUsed=0;kingUsed=false;
  if(carriedKing>0){kingReady=true;document.getElementById('kingBtn').style.display='block';showMsg('CARRIED KING READY');}else kingReady=false;
  carriedKing=0;
  NPC_COUNT=15+Math.floor(Math.random()*3);NPC_FAIL=calcFailThreshold(NPC_COUNT,level);
  for(let i=0;i<NPC_COUNT;i++){const a=Math.random()*6.28,r=12+Math.random()*55;spawnNPC(Math.cos(a)*r,Math.sin(a)*r);}
  const mc=6+Math.min(5,Math.floor(level*0.4));for(let i=0;i<mc;i++){const a=Math.random()*6.28,r=50+Math.random()*50;spawnRandomMonster(Math.cos(a)*r,Math.sin(a)*r);}
  for(let i=0;i<8;i++)spawnPickup('herb',(Math.random()-0.5)*90,(Math.random()-0.5)*90);
  for(let i=0;i<7;i++)spawnPickup('potion',(Math.random()-0.5)*85,(Math.random()-0.5)*85);
  for(let i=0;i<8;i++)spawnPickup('spear',(Math.random()-0.5)*90,(Math.random()-0.5)*90);
  for(let i=0;i<10;i++)spawnPickup('food',(Math.random()-0.5)*80,(Math.random()-0.5)*80);
  ['wood','metal','copper','silver','gold'].forEach((t,i)=>spawnPickup('shield_'+t,(Math.random()-0.5)*80,(Math.random()-0.5)*80));
  updateNPCUI(NPC_COUNT,0);rebuildZoneVisual();showMsg('LEVEL '+level+' · Fail at '+NPC_FAIL+' dead');
}
function startVsMode(){
  mode='vs';clearWorld();document.getElementById('levelLabel').style.display='none';document.getElementById('scoreInfo').style.display='block';
  P.x=5;P.z=15;P.hp=100;P.spears=20;P.crows=1;P.food=5;P.herbs=0;P.potions=0;P.shields=2;
  P.kills=0;P.crowsUsed=0;P.outT=0;P.iframes=0;P.vy=0;P.grounded=true;P.lakeHideT=0;P.frozen=0;P.venomStacks=[];P.venomDot=0;
  updateUI();updateAmmo();matchTime=600;zoneBaseR=90;zoneTime=0;zoneCenter.set(0,0,0);spawnTimer=2.5;transitioning=false;
  maxKings=3;kingSummonsUsed=0;kingReady=false;carriedKing=0;NPC_COUNT=50;NPC_FAIL=20;
  for(let i=0;i<50;i++){const a=Math.random()*6.28,r=10+Math.random()*65;spawnNPC(Math.cos(a)*r,Math.sin(a)*r);}
  for(let i=0;i<14;i++){const a=Math.random()*6.28,r=40+Math.random()*50;spawnRandomMonster(Math.cos(a)*r,Math.sin(a)*r);}
  for(let i=0;i<12;i++)spawnPickup('herb',(Math.random()-0.5)*85,(Math.random()-0.5)*85);
  for(let i=0;i<10;i++)spawnPickup('potion',(Math.random()-0.5)*80,(Math.random()-0.5)*80);
  for(let i=0;i<12;i++)spawnPickup('spear',(Math.random()-0.5)*80,(Math.random()-0.5)*80);
  for(let i=0;i<15;i++)spawnPickup('food',(Math.random()-0.5)*75,(Math.random()-0.5)*75);
  AI_PLAYERS.length=0;['Alpha','Beta','Gamma','Delta','Echo','Foxtrot'].forEach((n,i)=>AI_PLAYERS.push({id:i,name:n,kills:0,saved:50,dead:0,alive:true,fail:20}));
  updateNPCUI(50,0);rebuildZoneVisual();showMsg((humanMatch?'MULTIPLAYER':'VS MACHINE')+' · 10 MIN · 50 NPCs');
}
function endVsMatch(reason){
  started=false;transitioning=false;
  const playerSaved=npcs.filter(n=>n.userData.alive).length;
  AI_PLAYERS.forEach(ai=>{const progress=1-Math.max(0,matchTime)/600;ai.kills=Math.floor(10+progress*22+Math.random()*10);ai.dead=Math.floor(progress*16+Math.random()*10);ai.saved=Math.max(0,50-ai.dead);});
  const standings=[{name:'YOU',kills:P.kills,saved:playerSaved,me:true},...AI_PLAYERS.map(a=>({name:a.name,kills:a.kills,saved:a.saved,me:false}))];
  standings.sort((a,b)=>{if(b.saved!==a.saved)return b.saved-a.saved;return b.kills-a.kills;});
  let html='';standings.forEach((s,i)=>{html+=`<div class="row ${s.me?'me':''} ${i===0?'win':''}"><span>#${i+1} ${s.name}${i===0?' 🏆':''}</span><span>Saved ${s.saved} · Kills ${s.kills}</span></div>`;});
  document.getElementById('vsBoard').innerHTML=html;
  document.getElementById('vsTitle').textContent=standings[0].me?'YOU WIN!':(reason||'MATCH OVER');
  document.getElementById('vsResult').style.display='flex';
}
document.getElementById('vsAgain').onclick=()=>{document.getElementById('vsResult').style.display='none';started=true;startVsMode();};
document.getElementById('vsQuit').onclick=()=>location.reload();

let paused=false;
document.getElementById('pauseBtn').onclick=()=>{
  if(!started||transitioning)return;
  paused=true;
  document.getElementById('pauseScreen').style.display='flex';
};
document.getElementById('resumeBtn').onclick=()=>{
  paused=false;
  document.getElementById('pauseScreen').style.display='none';
};
document.getElementById('menuBtn').onclick=()=>{
  paused=false; started=false; transitioning=false;
  document.getElementById('pauseScreen').style.display='none';
  document.getElementById('winScreen').style.display='none';
  document.getElementById('vsResult').style.display='none';
  clearWorld();
  document.getElementById('start').style.display='flex';
  document.getElementById('start').innerHTML=`<h1>MORTAL CLASH DAEMON</h1>
  <p style="opacity:.9;max-width:440px;font-size:12px;line-height:1.55;margin:8px 0;text-align:left">
    Old Norse village · Protect the folk · 3.5 min rounds<br>
    Serpent · Fenrir · Medusa · Vampire · Tengu<br>
    Legendary Kings: Arthur · David · Genghis Khan<br>
    Spear · Axe · Crow pack · Shrinking zone
  </p>
  <button class="menuBtn" id="goSolo">SOLO MODE</button>
  <button class="menuBtn alt" id="goVs">VS MACHINE (10 MIN)</button>`;
  document.getElementById('goSolo').onclick=()=>{try{actx.resume();startBGM();}catch(e){}document.getElementById('start').style.display='none';started=true;startSoloLevel(1);};
  document.getElementById('goVs').onclick=()=>{try{actx.resume();startBGM();}catch(e){}document.getElementById('start').style.display='none';started=true;startVsMode();};
};

document.getElementById('goSolo').onclick=()=>{try{actx.resume();startBGM();}catch(e){}document.getElementById('start').style.display='none';started=true;startSoloLevel(1);};
document.getElementById('goVs').onclick=()=>{try{actx.resume();startBGM();}catch(e){}document.getElementById('start').style.display='none';started=true;startVsMode();};

// Main loop
const clock=new THREE.Clock();
function loop(){
  requestAnimationFrame(loop);
  const dt=Math.min(clock.getDelta(),0.05);
  if(!started){cam.position.set(Math.sin(clock.elapsedTime*0.07)*20,9,22);cam.lookAt(0,1,0);ren.render(scene,cam);return;}
  if(paused){ren.render(scene,cam);return;}
  if(clashPaused){ren.render(scene,cam);return;}
  if(transitioning){ren.render(scene,cam);return;}

  matchTime=humanMatch?humanMatch.time():matchTime-dt;
  if(matchTime<=0){
    if(mode==='vs'){endVsMatch('TIME UP');return;}
clashRoundClear();
    transitioning=true;
    if(kingReady&&!kingUsed)carriedKing=1;else carriedKing=0;
    showMsg('LEVEL '+level+' CLEAR!');
    if(level>=100){setTimeout(()=>{transitioning=false;showWinScreen();},1200);return;}
    setTimeout(()=>{transitioning=false;startSoloLevel(level+1);},1400);return;
  }
  document.getElementById('timer').textContent=Math.floor(matchTime/60)+':'+String(Math.floor(matchTime%60)).padStart(2,'0');

  // Freeze overlay
  document.getElementById('freezeOverlay').style.opacity=P.frozen>0?'1':'0';
  if(P.frozen>0)P.frozen-=dt;

  // Venom DoT
  if(P.venomDot>0){P.venomDot-=dt;P.hp=Math.max(0,P.hp-1*dt);updateUI();if(P.hp<=0)playerDie('VENOM');}

  zoneTime+=dt;
  const maxT=mode==='vs'?600:ROUND_TIME;const progress=1-Math.max(0,matchTime)/maxT;
  zoneBaseR=(mode==='vs'?90:95)-progress*(mode==='vs'?55:65);
  zoneCenter.x=Math.sin(zoneTime*0.07)*16*progress;zoneCenter.z=Math.cos(zoneTime*0.05)*12*progress;
  if(Math.floor(zoneTime*2)%2===0)rebuildZoneVisual();

  // Movement
  if(P.frozen<=0){
    if(!isMobile){let mx=0,my=0;if(keys['KeyW']||keys['ArrowUp'])my=-1;if(keys['KeyS']||keys['ArrowDown'])my=1;if(keys['KeyA']||keys['ArrowLeft'])mx=-1;if(keys['KeyD']||keys['ArrowRight'])mx=1;move.x=mx;move.y=my;}
    let mx=move.x,my=move.y;if(P.autoRun&&Math.hypot(mx,my)<0.1)my=-1;
    let spd=P.inWater?4.5:8.0;if(P.dashT>0.65)spd*=1.9;P.dashT=Math.max(0,P.dashT-dt);
    const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw);
    let nx=P.x+(fx*-my+rx*mx)*spd*dt,nz=P.z+(fz*-my+rz*mx)*spd*dt;
    if(!blocked(nx,P.z,0.85))P.x=nx;if(!blocked(P.x,nz,0.85))P.z=nz;
  }
  P.x=Math.max(-MAP/2+7,Math.min(MAP/2-7,P.x));P.z=Math.max(-MAP/2+7,Math.min(MAP/2-7,P.z));
  if(mode==='vs'){P.x=Math.max(-95,Math.min(95,P.x));P.z=Math.max(-95,Math.min(95,P.z));}
  const groundH=getH(P.x,P.z)+2;
  if(!P.grounded){P.vy-=19*dt;P.y+=P.vy*dt;if(P.y<=groundH){P.y=groundH;P.vy=0;P.grounded=true;}}else P.y=groundH;
  P.inWater=Math.hypot(P.x-lakeC.x,P.z-lakeC.z)<lakeR*0.9;
  if(P.inWater){if(P.grounded)P.y=getH(P.x,P.z)+1.35;P.lakeHideT+=dt;}else P.lakeHideT=0;
  cam.position.set(P.x,P.y,P.z);cam.rotation.order='YXZ';cam.rotation.y=P.yaw;cam.rotation.x=P.pitch;
  P.cd=Math.max(0,P.cd-dt);P.iframes=Math.max(0,P.iframes-dt);

  const warn=document.getElementById('zoneWarn');
  if(!inSafe(P.x,P.z)){warn.style.opacity='1';P.outT+=dt;if(P.outT>=10){P.hp=Math.max(0,P.hp-18);P.outT=0;updateUI();showMsg('-18% ZONE');sfx.hurt();if(P.hp<=0)playerDie('ZONE DEATH');}}
  else{warn.style.opacity='0';P.outT=0;}

  // Pickups
  pickups.forEach(p=>{
    if(!p.userData.alive)return;
    if(Math.hypot(p.position.x-P.x,p.position.z-P.z)<1.8){
      const t=p.userData.type;
      if(t.startsWith('shield')) return; // user cannot pick shields
      p.userData.alive=false;scene.remove(p);
      if(t==='herb'){P.hp=Math.min(100,P.hp+25);P.herbs++;showMsg('+25 HP HERB');}
      if(t==='potion'){P.potions++;showMsg('POTION +1');}
      if(t==='spear'){P.spears+=5;showMsg('+5 SPEARS');}
      if(t==='food'){P.food+=3;showMsg('+3 FOOD');}
      updateUI();updateAmmo();sfx.pick();
    }
    // NPCs auto-pick nearby shields
    if(p.userData.alive && p.userData.type.startsWith('shield')){
      npcs.forEach(n=>{
        if(!n.userData.alive||!p.userData.alive)return;
        if(Math.hypot(p.position.x-n.position.x,p.position.z-n.position.z)<2.2){
          p.userData.alive=false;scene.remove(p);
          n.userData.defense=Math.min(5,(n.userData.defense||0)+1);
          n.userData.shield.visible=true;
          const cols=[0x8a6a3a,0x888888,0xb87333,0xc0c0c0,0xffd700];
          n.userData.shield.material.color.set(cols[n.userData.defense-1]||0xffd700);
        }
      });
    }
  });

  // NPCs
  nearNPC=null;let alive=0,dead=0;
  npcs.forEach(n=>{
    if(!n.userData.alive){dead++;return;}alive++;
    if(n.userData.frozen>0){n.userData.frozen-=dt;n.position.y=getH(n.position.x,n.position.z);return;}
    let nearestMo=null,nd=18;
    monsters.forEach(mo=>{if(!mo.userData.alive)return;const d=n.position.distanceTo(mo.position);if(d<nd){nd=d;nearestMo=mo;}});
    if(!inSafe(n.position.x,n.position.z)){
      const toC=new THREE.Vector3(zoneCenter.x-n.position.x,0,zoneCenter.z-n.position.z).normalize();
      let nx=n.position.x+toC.x*3.5*dt,nz=n.position.z+toC.z*3.5*dt;
      if(!blocked(nx,n.position.z,0.6))n.position.x=nx;if(!blocked(n.position.x,nz,0.6))n.position.z=nz;
      n.position.y=getH(n.position.x,n.position.z);n.rotation.y=Math.atan2(toC.x,toC.z);
      n.userData.outT=(n.userData.outT||0)+dt;
      if(n.userData.outT>=20){n.userData.hp-=5;n.userData.outT=0;if(n.userData.hp<=0){n.userData.alive=false;scene.remove(n);showMsg('NPC ZONE DEATH');}}
    }else{
      n.userData.outT=0;
      if(nearestMo){n.userData.underAttack=true;const away=new THREE.Vector3(n.position.x-nearestMo.position.x,0,n.position.z-nearestMo.position.z).normalize();let nx=n.position.x+away.x*4.0*dt,nz=n.position.z+away.z*4.0*dt;if(!blocked(nx,n.position.z,0.6))n.position.x=nx;if(!blocked(n.position.x,nz,0.6))n.position.z=nz;n.position.y=getH(n.position.x,n.position.z);n.rotation.y=Math.atan2(away.x,away.z);}
      else{n.userData.underAttack=false;n.userData.dir+=(Math.random()-0.5)*0.05;let nx=n.position.x+Math.sin(n.userData.dir)*1.3*dt,nz=n.position.z+Math.cos(n.userData.dir)*1.3*dt;if(!blocked(nx,n.position.z,0.6))n.position.x=nx;if(!blocked(n.position.x,nz,0.6))n.position.z=nz;n.position.y=getH(n.position.x,n.position.z);n.rotation.y=n.userData.dir;}
    }
    const close=Math.hypot(n.position.x-P.x,n.position.z-P.z)<8;
    n.userData.barFill.visible=close;n.userData.barBg.visible=close;
    if(close){const pct=n.userData.hp/100;n.userData.barFill.scale.x=Math.max(0.05,pct);n.userData.barFill.position.x=-(1-pct)*0.25;n.userData.barFill.material.color.set(pct>0.5?0x33cc55:pct>0.25?0xcccc33:0xcc3333);n.userData.barFill.lookAt(cam.position);n.userData.barBg.lookAt(cam.position);}
    if(Math.hypot(n.position.x-P.x,n.position.z-P.z)<3.4)nearNPC=n;
    // NPCs actively seek nearby shields
    if(n.userData.defense < 5){
      pickups.forEach(p=>{
        if(!p.userData.alive || !p.userData.type.startsWith('shield')) return;
        if(Math.hypot(p.position.x-n.position.x,p.position.z-n.position.z)<3.5){
          p.userData.alive=false; scene.remove(p);
          n.userData.defense=Math.min(5,(n.userData.defense||0)+1);
          n.userData.shield.visible=true;
          const cols=[0x8a6a3a,0x888888,0xb87333,0xc0c0c0,0xffd700];
          n.userData.shield.material.color.set(cols[n.userData.defense-1]||0xffd700);
        }
      });
    }

  });
  dead=NPC_COUNT-alive;updateNPCUI(alive,dead);
  if(mode==='vs')document.getElementById('saved').textContent=alive;
  document.getElementById('deliverBtn').style.display=(nearNPC&&P.potions>0)?'block':'none';
  document.getElementById('giftBtn').style.display=(nearNPC&&P.shields>0)?'block':'none';
  if(dead>=NPC_FAIL)playerDie('TOO MANY NPC DEAD');

  // Spawn
  spawnTimer-=dt;
  const am=monsters.filter(m=>m.userData.alive).length;
  const maxM=mode==='vs'?14:6+Math.min(5,Math.floor(level*0.4));
  if(spawnTimer<=0&&am<maxM){spawnTimer=(mode==='vs'?3.5:4.5)+Math.random()*3;const a=Math.random()*6.28,r=zoneBaseR*0.55+25;spawnRandomMonster(zoneCenter.x+Math.cos(a)*r,zoneCenter.z+Math.sin(a)*r);}

  // Monsters
  monsters.forEach(mo=>{
    if(!mo.userData.alive)return;
    const ud=mo.userData;ud.t+=dt;ud.isAttacking=false;if(ud.animT>0)ud.animT-=dt;
    if(ud.freezeCD!==undefined && ud.freezeCD>0){ud.freezeCD-=dt; if(ud.freezeCD<=0) ud.freezeTarget=null;}
    // clear freezeTarget if target no longer frozen
    if(ud.freezeTarget==='player' && P.frozen<=0) ud.freezeTarget=null;
    if(ud.freezeTarget && ud.freezeTarget!=='player' && ud.freezeTarget.userData && ud.freezeTarget.userData.frozen<=0) ud.freezeTarget=null;
    if(ud.barFill){const pct=Math.max(0.05,ud.hp/ud.maxHp);ud.barFill.scale.x=pct;ud.barFill.position.x=-(1-pct)*0.5;ud.barFill.lookAt(cam.position);if(ud.barBg)ud.barBg.lookAt(cam.position);}
    if(ud.wings){ud.wings[0].rotation.z=Math.sin(ud.t*3)*0.3;ud.wings[1].rotation.z=-Math.sin(ud.t*3)*0.3;}
    if(ud.canFly)mo.position.y=getH(mo.position.x,mo.position.z)+1.1+Math.sin(ud.t*2)*0.2;
    else mo.position.y=getH(mo.position.x,mo.position.z);
    if(ud.claws&&ud.animT>0){ud.claws[0].rotation.x=-0.6-Math.sin(ud.animT*8)*0.9;ud.claws[1].rotation.x=-0.6-Math.sin(ud.animT*8)*0.9;}

    // Always acquire a target — never idle
    // ALWAYS pick a living target — never idle, never "attack" rocks/trees
    let tx=P.x,tz=P.z,tip=true;
    const pDist=Math.hypot(mo.position.x-P.x,mo.position.z-P.z);
    let bestOut=null,bdOut=999,bestAny=null,bdAny=999;
    npcs.forEach(n=>{
      if(!n.userData.alive||n.userData.frozen>0)return;
      const d=n.position.distanceTo(mo.position);
      if(!inSafe(n.position.x,n.position.z)&&d<bdOut){bdOut=d;bestOut=n;}
      if(d<bdAny){bdAny=d;bestAny=n;}
    });
    // If current memory target is dead, clear it
    if(ud.huntTarget && (!ud.huntTarget.userData || !ud.huntTarget.userData.alive)) ud.huntTarget=null;
    if(ud.aggro && pDist<36){
      tx=P.x; tz=P.z; tip=true; ud.huntTarget=null;
    } else if(bestOut){
      tx=bestOut.position.x; tz=bestOut.position.z; tip=false; ud.huntTarget=bestOut;
    } else if(bestAny){
      tx=bestAny.position.x; tz=bestAny.position.z; tip=false; ud.huntTarget=bestAny;
    } else {
      // no NPC left nearby → pressure player
      tx=P.x; tz=P.z; tip=true;
    }
    let dx=tx-mo.position.x,dz=tz-mo.position.z,dist=Math.hypot(dx,dz)||0.001;
    const minD=tip?2.6:1.4;
    const lm=0.9+Math.min(0.45,(mode==='vs'?6:level)*0.04);
    const spdMul=ud.type==='tengu'?0.78:1;
    const sp=ud.speed*lm*spdMul*(ud.aggro?1.3:1.1);
    // Desired step
    let stepX=(dx/dist)*sp*dt, stepZ=(dz/dist)*sp*dt;
    if(dist<=minD){
      // press / strafe around living target only
      const side=Math.sin(ud.t*3.5)*sp*0.35*dt;
      stepX = (-dz/dist)*side; stepZ = (dx/dist)*side;
    }
    // Obstacle avoidance: if blocked, slide along and steer around trees/rocks
    let nx=mo.position.x+stepX, nz=mo.position.z+stepZ;
    const rad=0.9;
    if(blocked(nx,nz,rad)){
      // try axis slides
      const tryX=mo.position.x+stepX, tryZ=mo.position.z+stepZ;
      if(!blocked(tryX,mo.position.z,rad)){ mo.position.x=tryX; }
      else if(!blocked(mo.position.x,tryZ,rad)){ mo.position.z=tryZ; }
      else {
        // steer perpendicular to get unstuck — never stand still
        const ang=Math.atan2(dz,dx)+ (ud.steerSign||1)*1.1;
        ud.steerT=(ud.steerT||0)+dt;
        if(ud.steerT>0.6){ud.steerSign=-(ud.steerSign||1);ud.steerT=0;}
        const ux=Math.cos(ang)*sp*dt, uz=Math.sin(ang)*sp*dt;
        if(!blocked(mo.position.x+ux,mo.position.z+uz,rad)){
          mo.position.x+=ux; mo.position.z+=uz;
        } else {
          // last resort: small random push away from obstacle
          mo.position.x+=Math.sin(ud.t*5)*sp*dt;
          mo.position.z+=Math.cos(ud.t*5)*sp*dt;
        }
      }
    } else {
      mo.position.x=nx; mo.position.z=nz;
    }
    // face movement / target (living targets only)
    mo.rotation.y=Math.atan2(tx-mo.position.x, tz-mo.position.z);

    ud.attackCD-=dt;
    // Per-type attack range (world units ~ px feel at typical zoom)
    const atkRange = ud.type==='serpent'?22 : ud.type==='fenrir'?11 : ud.type==='medusa'?11 : ud.type==='tengu'?5.5 : ud.type==='vampire'?2.8 : 8;
    // always face current target when in range
    if(dist>0.1) mo.rotation.y = Math.atan2(dx, dz);
    if(ud.attackCD<=0&&dist<atkRange){
      ud.attackCD=(mode==='vs'?2.2:2.8+Math.max(0,3-level)*0.25)+Math.random()*1.1;ud.isAttacking=true;sound(ud.type,Math.hypot(mo.position.x-P.x,mo.position.z-P.z));ud.animT=0.7;
      const atkPos=mo.position.clone();atkPos.y+=1.2;

      if(ud.type==='fenrir'){spawnFX('claw',atkPos);}
      else if(ud.type==='serpent'){spawnFX('venom',atkPos);}
      else if(ud.type==='vampire'){spawnFX('bite',atkPos);}
      else if(ud.type==='tengu'){spawnFX('lift',atkPos); ud.lifting=true; ud.liftT=1.2;}

      if(tip){
        // Frozen targets ARE attackable (only movement locked)
        if(P.iframes<=0){
          if(ud.type==='medusa'){
            // Only freeze if Medusa is facing the avatar (eye contact)
            const forward = new THREE.Vector3(Math.sin(mo.rotation.y),0,Math.cos(mo.rotation.y));
            const toP = new THREE.Vector3(P.x-mo.position.x,0,P.z-mo.position.z).normalize();
            // TRUE eye-to-eye: Medusa looks at player AND player looks at Medusa
            const faceDot = forward.dot(toP); // Medusa → player
            const playerForward = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
            const toM = new THREE.Vector3(mo.position.x-P.x, 0, mo.position.z-P.z).normalize();
            const playerLooksAtMedusa = playerForward.dot(toM) > 0.35;
            const medusaLooksAtPlayer = faceDot > 0.65;
            const inFreezeRange = dist < 11;
            // freezeTarget busy only if still actively freezing someone
            const busy = ud.freezeTarget && (
              (ud.freezeTarget==='player' && P.frozen>0) ||
              (ud.freezeTarget!=='player' && ud.freezeTarget.userData && ud.freezeTarget.userData.alive && ud.freezeTarget.userData.frozen>0)
            );
            const canFreeze = medusaLooksAtPlayer && playerLooksAtMedusa && inFreezeRange && !busy && (!ud.freezeCD || ud.freezeCD<=0);
            if(canFreeze){
              P.frozen=10; ud.freezeTarget='player'; ud.freezeCD=20; // 10s freeze + 10s after unfreeze
              spawnFX('freeze',atkPos); showMsg('FROZEN 10s'); sfx.hurt();
            }
            // Tail attack always possible (including while target is already frozen)
            {
              const dmg=Math.floor((ud.dmg||14)*(0.25+Math.min(0.5,level*0.028)));
              P.hp=Math.max(0,P.hp-dmg);P.iframes=0.55;updateUI();showMsg('MEDUSA TAIL');sfx.hurt();
              if(P.hp<=0)playerDie('MEDUSA');
            }
          } else if(ud.type==='tengu'){
            // Visual lift then drop
            P.y += 8; P.grounded=false; P.vy=-2;
            setTimeout(()=>{
              if(!started)return;
              const tdmg=level<=2?8:level<=5?12:15;
              P.hp=Math.max(0,P.hp-tdmg);P.iframes=0.9;updateUI();
              showMsg('TENGU DROP -'+tdmg+'%');sfx.hurt();
              if(P.hp<=0)playerDie('TENGU');
            }, 900);
          } else if(ud.type==='vampire'){
            const vdmg=Math.floor(ud.dmg*(0.22+Math.min(0.6,(mode==='vs'?4:level)*0.028)));P.hp=Math.max(0,P.hp-vdmg);P.iframes=0.8;updateUI();showMsg('VAMPIRE BITE');sfx.hurt();
            if(P.hp<=0)playerDie('VAMPIRE');
          } else if(ud.type==='serpent'){
            const dmg=Math.floor(ud.dmg*(0.22+Math.min(0.6,(mode==='vs'?4:level)*0.028)));
            P.hp=Math.max(0,P.hp-dmg);P.iframes=0.7;
            // venom stacks
            const now=performance.now()/1000;
            P.venomStacks.push(now);P.venomStacks=P.venomStacks.filter(t=>now-t<10);
            if(P.venomStacks.length>=3){P.venomDot=5;P.venomStacks=[];showMsg('VENOM DOOM 5s');}
            updateUI();showMsg('VENOM');sfx.hurt();
            if(P.hp<=0)playerDie('SERPENT');
          } else {
            const dmg=Math.floor(ud.dmg*(0.22+Math.min(0.6,(mode==='vs'?4:level)*0.028)));
            P.hp=Math.max(0,P.hp-dmg);P.iframes=0.7;updateUI();showMsg(ud.type.toUpperCase()+' '+ud.atk.toUpperCase());sfx.hurt();
            if(P.hp<=0)playerDie('YOU DIED');
          }
        }
      } else {
        npcs.forEach(n=>{
          if(!n.userData.alive||n.position.distanceTo(mo.position)>5.5)return;
          if(ud.type==='medusa'){
            const forward = new THREE.Vector3(Math.sin(mo.rotation.y),0,Math.cos(mo.rotation.y));
            const toN = new THREE.Vector3(n.position.x-mo.position.x,0,n.position.z-mo.position.z).normalize();
            const faceDot = forward.dot(toN);
            const facing = faceDot > 0.6;
            const nd = n.position.distanceTo(mo.position);
            const busy = ud.freezeTarget && (
              (ud.freezeTarget==='player' && P.frozen>0) ||
              (ud.freezeTarget!=='player' && ud.freezeTarget.userData && ud.freezeTarget.userData.alive && ud.freezeTarget.userData.frozen>0)
            );
            const canFreeze = facing && nd < 11 && !busy && (!ud.freezeCD || ud.freezeCD<=0);
            if(canFreeze){
              n.userData.frozen=5; ud.freezeTarget=n; ud.freezeCD=15; // 5s freeze + 10s after unfreeze
              n.userData.underAttack=true; spawnFX('freeze',n.position.clone());
            }
            // tail always
            const def=1-0.15*(n.userData.defense||0); n.userData.hp-=Math.floor((ud.dmg||14)*0.7*def);
            n.userData.underAttack=true;
            if(n.userData.hp<=0){n.userData.alive=false;scene.remove(n);showMsg('NPC DIED');}
          }
          else if(ud.type==='tengu'){
            n.position.y += 7;
            n.userData.underAttack=true;
            const nn=n;
            setTimeout(()=>{
              if(!nn.userData.alive)return;
              nn.userData.hp-=25;
              nn.position.y=getH(nn.position.x,nn.position.z);
              if(nn.userData.hp<=0){nn.userData.alive=false;scene.remove(nn);showMsg('NPC DIED');}
            },900);
          }
          else if(ud.type==='vampire'){n.userData.hp-=ud.dmg;n.userData.underAttack=true;if(n.userData.hp<=0){n.userData.alive=false;scene.remove(n);showMsg('NPC DIED');}}
          else{const def=1-0.15*(n.userData.defense||0);n.userData.hp-=Math.floor(ud.dmg*def);n.userData.underAttack=true;if(n.userData.hp<=0){n.userData.alive=false;scene.remove(n);showMsg('NPC DIED');}}
        });
      }
    }
  });

  // Kings AI
  kings.forEach((k,i)=>{
    k.userData.life-=dt;k.userData.t+=dt;
    if(k.userData.life<=0){scene.remove(k);kings.splice(i,1);return;}
    // ALWAYS retarget current closest living monster
    let best=null,bd=999;
    monsters.forEach(mo=>{if(mo.userData.alive){const d=k.position.distanceTo(mo.position);if(d<bd){bd=d;best=mo;}}});
    k.userData.immune=true; // kings never freeze / never take monster damage
    if(best){
      const dx=best.position.x-k.position.x,dz=best.position.z-k.position.z,d=Math.hypot(dx,dz)||1;
      // keep chasing whatever is closest right now
      k.position.x+=(dx/d)*8.5*dt;k.position.z+=(dz/d)*8.5*dt;
      k.position.y=getH(k.position.x,k.position.z);
      k.rotation.y=Math.atan2(dx,dz);
      if(d<5&&(!k.userData.lastFx||k.userData.t-k.userData.lastFx>0.9)){
        k.userData.lastFx=k.userData.t;
        if(k.userData.aura){k.userData.aura.scale.setScalar(1+Math.sin(k.userData.t*3)*0.08);}
        if(k.userData.aura2){k.userData.aura2.scale.setScalar(1+Math.sin(k.userData.t*4)*0.1);}
        if(k.userData.kind==='arthur')spawnFX('sword',best.position.clone());
        else if(k.userData.kind==='david'){
          const r=Math.random();
          const tp=best.position.clone();
          if(r<0.34){
            // LIGHTNING - bolt from sky
            const top=new THREE.Vector3(tp.x, tp.y+28, tp.z);
            const mid=new THREE.Vector3(tp.x+(Math.random()-0.5)*3, tp.y+14, tp.z+(Math.random()-0.5)*3);
            const pts=[top, mid, tp.clone()];
            const bolt=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color:0xaaddff, transparent:true, opacity:1}));
            scene.add(bolt);
            const flash=new THREE.PointLight(0xccffff, 12, 30); flash.position.copy(tp); flash.position.y=3; scene.add(flash);
            beams.push({bolt, flash, life:0.4});
            // ground ring
            spawnFX('lightning', tp);
            showMsg('HASH EM · LIGHTNING');
          } else if(r<0.67){
            // STORM - swirling dark clouds + rain bolts
            for(let i=0;i<6;i++){
              const cloud=new THREE.Mesh(new THREE.SphereGeometry(1.2+Math.random(),8,6), new THREE.MeshBasicMaterial({color:0x334455, transparent:true, opacity:0.7}));
              cloud.position.set(tp.x+(Math.random()-0.5)*5, tp.y+8+Math.random()*3, tp.z+(Math.random()-0.5)*5);
              scene.add(cloud);
              fx.push({mesh:cloud, userData:{life:1.2, maxLife:1.2, isCrow:false, isStormCloud:true}});
            }
            for(let i=0;i<5;i++){
              const rx=tp.x+(Math.random()-0.5)*4, rz=tp.z+(Math.random()-0.5)*4;
              const bpts=[new THREE.Vector3(rx,18,rz), new THREE.Vector3(rx,0,rz)];
              const bolt=new THREE.Line(new THREE.BufferGeometry().setFromPoints(bpts), new THREE.LineBasicMaterial({color:0x88bbff, transparent:true, opacity:1}));
              scene.add(bolt); beams.push({bolt, flash:null, life:0.35+Math.random()*0.2});
            }
            spawnFX('storm', tp);
            showMsg('HASH EM · STORM');
          } else {
            // COMET - fiery ball falling from sky
            const start=new THREE.Vector3(tp.x+8, 30, tp.z-6);
            const comet=new THREE.Group();
            const core=new THREE.Mesh(new THREE.SphereGeometry(0.5,8,6), new THREE.MeshBasicMaterial({color:0xffaa33}));
            comet.add(core);
            const glow=new THREE.Mesh(new THREE.SphereGeometry(0.9,8,6), new THREE.MeshBasicMaterial({color:0xff4400, transparent:true, opacity:0.5}));
            comet.add(glow);
            // trail
            for(let t=0;t<4;t++){
              const tr=new THREE.Mesh(new THREE.SphereGeometry(0.25-t*0.04,6,5), new THREE.MeshBasicMaterial({color:0xff6600, transparent:true, opacity:0.6-t*0.1}));
              tr.position.set(0.3+t*0.4, 0.2+t*0.3, -0.2-t*0.3); comet.add(tr);
            }
            comet.position.copy(start);
            scene.add(comet);
            fx.push({mesh:comet, userData:{life:1.0, maxLife:1.0, isComet:true, dest:tp.clone(), start:start.clone()}});
            showMsg('HASH EM · COMET');
          }
        } else if(k.userData.kind==='khan'){
          const tp=best.position.clone();
          if(Math.random()<0.5){
            // HORSE PACK STAMPEDE — line of horses charge through target
            const dir=new THREE.Vector3(dx,0,dz).normalize();
            const side=new THREE.Vector3(-dir.z,0,dir.x);
            for(let i=0;i<7;i++){
              const hg=new THREE.Group();
              const hide=new THREE.MeshLambertMaterial({color:0x5a3a22,flatShading:true});
              const dark=new THREE.MeshLambertMaterial({color:0x2a1a10,flatShading:true});
              // torso
              const body=new THREE.Mesh(new THREE.SphereGeometry(0.4,10,8),hide);
              body.scale.set(0.9,0.85,1.7); body.position.y=0.55; hg.add(body);
              // neck
              const neck=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,0.55,7),hide);
              neck.position.set(0,0.95,0.55); neck.rotation.x=-0.7; hg.add(neck);
              // head
              const head=new THREE.Mesh(new THREE.SphereGeometry(0.2,8,6),hide);
              head.scale.set(0.85,0.75,1.3); head.position.set(0,1.2,0.85); hg.add(head);
              // ears
              for(let s of [-1,1]){const ear=new THREE.Mesh(new THREE.ConeGeometry(0.05,0.14,4),hide);ear.position.set(s*0.08,1.38,0.8);hg.add(ear);}
              // mane
              const mane=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.35,0.4),dark);
              mane.position.set(0,1.15,0.55); hg.add(mane);
              // legs
              for(let li=0;li<4;li++){
                const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.06,0.55,5),dark);
                leg.position.set((li%2?0.18:-0.18),0.25,(li<2?0.35:-0.35)); hg.add(leg);
              }
              // tail
              const tail=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.07,0.5,5),dark);
              tail.position.set(0,0.7,-0.85); tail.rotation.x=0.5; hg.add(tail);
              const start=tp.clone().addScaledVector(dir,-9).addScaledVector(side,(i-3)*0.85);
              start.y=getH(start.x,start.z)+0.15;
              const dest=tp.clone().addScaledVector(dir,7).addScaledVector(side,(i-3)*0.6);
              dest.y=getH(dest.x,dest.z)+0.15;
              hg.position.copy(start);
              hg.lookAt(dest);
              scene.add(hg);
              fx.push({mesh:hg, userData:{life:1.15, maxLife:1.15, isComet:true, start:start.clone(), dest:dest.clone()}});
            }
            showMsg('KHAN · HORSE STAMPEDE');
          } else {
            // ARROW VOLLEY — several arrows from Khan to target
            for(let i=0;i<5;i++){
              const mesh=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.7,5),new THREE.MeshBasicMaterial({color:0x8a6a3a}));
              const tip=new THREE.Mesh(new THREE.ConeGeometry(0.06,0.15,5),new THREE.MeshBasicMaterial({color:0xaaa}));
              tip.position.y=0.4; mesh.add(tip);
              const from=k.position.clone(); from.y+=1.5; from.x+=(i-2)*0.15;
              mesh.position.copy(from);
              const vel=new THREE.Vector3(tp.x-from.x, tp.y+1-from.y, tp.z-from.z).normalize().multiplyScalar(45);
              mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), vel.clone().normalize());
              scene.add(mesh);
              shots.push({mesh, vel, life:1.4, dmg:k.userData.atk*0.45,credit:'helper'});
            }
            showMsg('KHAN · ARROW VOLLEY');
          }
        }
        best.userData.hp-=k.userData.atk*1.2;
        if(best.userData.hp<=0)killMonster(best,'helper');
      }
    }
  });

  // Threat icon
  {let near=false,atk=false;monsters.forEach(mo=>{if(!mo.userData.alive)return;const d=Math.hypot(mo.position.x-P.x,mo.position.z-P.z);if(d<19){near=true;if(mo.userData.isAttacking)atk=true;}});const icon=document.getElementById('threatIcon');if(near){icon.style.opacity='1';icon.textContent=atk?'⚔':'👣';}else icon.style.opacity='0';}

  // Projectiles
  for(let i=shots.length-1;i>=0;i--){
    const s=shots[i];s.life-=dt;s.mesh.position.addScaledVector(s.vel,dt);s.vel.y-=6*dt;
    for(const mo of monsters){
      if(!mo.userData.alive)continue;
      if(s.mesh.position.distanceTo(mo.position)<2.8){
        const finalDmg=s.dmg*(1-(mo.userData.def||0));
        mo.userData.hp-=finalDmg;mo.userData.aggro=true;
        showMsg('HIT '+Math.max(0,Math.floor(mo.userData.hp)));sfx.hit();
        if(mo.userData.hp<=0)killMonster(mo);
        scene.remove(s.mesh);shots.splice(i,1);break;
      }
    }
    if(s.life<=0){scene.remove(s.mesh);shots.splice(i,1);}
  }
  // cleanup lightning / beam effects so they do not linger
  for(let i=beams.length-1;i>=0;i--){
    const b=beams[i];
    b.life-=dt;
    if(b.flash){ b.flash.intensity = Math.max(0, b.life*20); }
    if(b.bolt && b.bolt.material){ b.bolt.material.opacity = Math.max(0, b.life*2); b.bolt.material.transparent = true; }
    if(b.life<=0){
      if(b.bolt) scene.remove(b.bolt);
      if(b.flash) scene.remove(b.flash);
      beams.splice(i,1);
    }
  }
  updateFX(dt);
  drawMinimap();ren.render(scene,cam);
}
loop();
window.addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setSize(innerWidth,innerHeight);});

const CLASH_SETTING="fertile-crescent";
import {createAccountSession} from '/session.mjs';
let soloStartLevel=1,clashPlayerKills=0,clashRun=null,clashNext=null,clashQueue=Promise.resolve(),clashUser=null,clashVisit=null;
const status=document.createElement('span');status.id='clash-status';status.textContent='Guest play · sign in for ranking and tokens';
const nav=document.createElement('nav');nav.id='clash-nav';nav.innerHTML='<a href="/">← Settings</a><a href="/rankings/">Solo ranking</a><a href="https://balagan.live/">Balagan ↗</a><a id="clash-signin">Sign in</a>';document.body.append(nav,status);document.querySelector('#clash-signin').href='/auth/start?next='+encodeURIComponent(location.pathname);audioControls();if(CLASH_SETTING==='fertile-crescent')startBGM=()=>startMusic();
const clashAccount=createAccountSession({mayRestore:()=>!started,onUser(user){clashUser=user;const link=document.querySelector('#clash-signin');link.textContent=user?user.username:'Sign in';link.href=user?'https://balagan.live/account':'/auth/start?next='+encodeURIComponent(location.pathname+location.search);if(!started)status.textContent=user?'Signed in · Solo ranking and rewards enabled':'Guest play · sign in for ranking and tokens';}});
const clashIdentity=clashAccount.start();
async function clashRequest(action,body){let error;for(let i=0;i<3;i++){try{const r=await fetch('/api/runs/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});const d=await r.json();if(!r.ok){const e=new Error(d.error||'Run could not be recorded');e.status=r.status;throw e}return d}catch(e){error=e;if(e.status&&e.status<500)throw e;if(i<2)await new Promise(r=>setTimeout(r,1500*(i+1)))}}throw error}
function clashRoundClear(){const id=clashRun;if(!id)return;const data={id,level,spawned:NPC_COUNT,survived:npcs.filter(n=>n.userData.alive).length,kills:clashPlayerKills};clashNext=level+1;clashQueue=clashQueue.then(async()=>{try{const d=await clashRequest('clear',data);status.textContent=d.reward?`${d.cleared} consecutive clears · ${d.reward} tokens ${d.pending?'pending; retry from ranking page':'credited'}`:`${d.cleared} consecutive rounds recorded · Solo ranking updated`}catch(e){status.textContent='Ranking/reward not recorded: '+e.message;clashRun=null}})}
function clashClose(reason='quit'){const id=clashRun||clashVisit;clashVisit=null;clashRun=null;clashNext=null;if(id)clashQueue=clashQueue.then(()=>clashRequest('end',{id,reason})).catch(()=>{});}
const originalSolo=startSoloLevel;
startSoloLevel=function(lv){startMusic();if(clashRun&&clashNext===lv){clashPlayerKills=0;originalSolo(lv);return}clashClose();started=false;status.textContent='Opening free solo game…';clashQueue=clashQueue.then(async()=>{try{await clashIdentity;if(!clashUser){const e=new Error('Guest play');e.status=401;throw e}const d=await clashRequest('start',{setting:CLASH_SETTING,level:lv});clashRun=d.id;status.textContent='Ranked solo · 5 tokens per 50 consecutive clears'}catch(e){status.textContent=e.status===401?'Guest solo · sign in before starting to earn and rank':'Guest solo · '+e.message}clashPlayerKills=0;clashNext=lv;soloStartLevel=lv;originalSolo(lv);started=true;});};
const originalDeath=playerDie;playerDie=function(reason){if(mode==='solo')clashClose('death');return originalDeath(reason)};
const originalVersus=startVsMode;startVsMode=function(){clashClose();startMusic();status.textContent='Free HVM · original simulated opponent standings · no solo ranking';clashQueue=clashQueue.then(async()=>{await clashIdentity;if(clashUser){try{const d=await clashRequest('visit',{setting:CLASH_SETTING});clashVisit=d.id}catch{}}});return originalVersus()};
const originalShoot=shoot;shoot=function(){const before=P.cd;originalShoot();if(P.cd>before)sound((CLASH_SETTING==='greece'?['gun','arrow','lightning']:['spear','axe','crow'])[P.weapon]);};
// Selecting a mode on the landing page opens the corresponding original menu action.
const desiredMode=new URLSearchParams(location.search).get('mode');if(desiredMode==='solo'||desiredMode==='hvm')requestAnimationFrame(()=>document.getElementById(desiredMode==='solo'?'goSolo':'goVs')?.click());

const clashOriginalVsEnd=endVsMatch;endVsMatch=function(reason){clashQueue=clashQueue.then(()=>clashClose('completed'));return clashOriginalVsEnd(reason)};
async function clashQuit(){clashSetPaused(true);const button=document.getElementById('clash-quit');button.disabled=true;button.textContent='Quitting…';await clashQueue.catch(()=>{});const id=clashRun||clashVisit;if(id){try{await clashRequest('end',{id,reason:'quit'})}catch{button.disabled=false;button.textContent='Retry quit · connection interrupted';return}}clashRun=clashVisit=null;started=false;location.assign('/');}

import '/live.js'
let humanMatch
if(new URLSearchParams(location.search).get('mode')==='hvh'){
 document.getElementById('start').style.display='none'
 clashIdentity.finally(()=>{
  humanMatch=window.joinLive({
   world:CLASH_SETTING,bot:location.pathname+'?mode=hvm',
   start({seed}){
    started=true;transitioning=false;clashPaused=false;startMusic()
    // Identical opening spawn rolls, then each player's own decisions drive the arena.
    const original=Math.random
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    try{originalVersus();AI_PLAYERS.length=0}finally{Math.random=original}
    started=true
   },
   snapshot:()=>({saved:npcs.filter(n=>n.userData.alive).length,kills:clashPlayerKills,hp:P.hp}),
   stop(){started=false;document.exitPointerLock?.()}
  })
 })
 endVsMatch=function(){humanMatch?.finish()}
}

// One keyboard map for both original engines; capture prevents legacy key conflicts.
let clashPaused=false,clashFireTimer=null,clashHeldWeapon=null;
const clashPausePanel=document.createElement('section');clashPausePanel.id='clash-pause';clashPausePanel.hidden=true;clashPausePanel.innerHTML='<div><h2>Paused</h2><p>J · Gun / Spear &nbsp; K · Arrow / Axe &nbsp; L · Lightning / Crow<br>M · Myth / King &nbsp; WASD · Move<br>P · Potion &nbsp; I · Shield &nbsp; F · Fall back &nbsp; Q · Quick turn<br>R · Dash &nbsp; T · Jump &nbsp; G · Auto-run on/off</p><button id="clash-resume">Resume · Esc</button><button id="clash-quit">Back to Clash Daemon main page</button></div>';document.body.append(clashPausePanel);
function clashStopFire(){clearInterval(clashFireTimer);clashFireTimer=null;clashHeldWeapon=null;}
function clashResetInput(){clashStopFire();for(const key of Object.keys(keys))keys[key]=false;move.x=move.y=0;}
function clashSetPaused(value){if(humanMatch){if(value&&confirm("Leave this live match? The clock keeps running."))location.assign("/");return}if(!started)return;clashPaused=value;if(typeof paused!=='undefined')paused=value;clashPausePanel.hidden=!value;clashResetInput();if(value)document.exitPointerLock?.();}
document.querySelector('#clash-quit').onclick=clashQuit;
document.querySelector('#clash-resume').onclick=()=>clashSetPaused(false);
let clashPauseButton=document.getElementById('pauseBtn');if(!clashPauseButton){clashPauseButton=document.createElement('button');clashPauseButton.id='pauseBtn';clashPauseButton.textContent='Pause · Esc';document.body.append(clashPauseButton)}clashPauseButton.onclick=()=>clashSetPaused(!clashPaused);
const clashHints='Click scene to aim · WASD move · J gun/spear · K arrow/axe · L lightning/crow · M summon · P potion · I shield · F fall back · Q turn · R dash · T jump · G auto-run · Esc pause';
const desktopHint=document.getElementById('desktopHint');if(desktopHint)desktopHint.textContent=clashHints;
function clashShootWeapon(weapon){if(!started||transitioning||clashPaused)return;setWeapon(weapon);shoot();}
function clashHoldWeapon(weapon){clashStopFire();clashHeldWeapon=weapon;clashShootWeapon(weapon);clashFireTimer=setInterval(()=>clashShootWeapon(weapon),35);}
const mapped=new Set(['KeyW','KeyA','KeyS','KeyD','KeyJ','KeyK','KeyL','KeyM','KeyP','KeyI','KeyF','KeyQ','KeyR','KeyT','KeyG','Escape','KeyB','KeyC','Digit1','Digit2','Digit3','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
window.addEventListener('keydown',e=>{if(e.target instanceof HTMLElement&&e.target.matches('input,textarea,select'))return;if(!mapped.has(e.code))return;e.preventDefault();e.stopImmediatePropagation();if(e.code==='Escape'){if(!e.repeat)clashSetPaused(!clashPaused);return}if(!started||transitioning||clashPaused)return;keys[e.code]=true;if(['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){move.x=(keys.KeyD?1:0)-(keys.KeyA?1:0);move.y=(keys.KeyS?1:0)-(keys.KeyW?1:0);return}if(e.repeat)return;const weapon={KeyJ:0,KeyK:1,KeyL:2}[e.code];if(weapon!==undefined){clashHoldWeapon(weapon);return}if(e.code==='KeyM'){if(CLASH_SETTING==='greece')tryMyth();else tryKing()}if(e.code==='KeyP')deliverPotion();if(e.code==='KeyI')document.getElementById('giftBtn')?.onclick?.();if(e.code==='KeyF')fallback();if(e.code==='KeyQ')quickTurn();if(e.code==='KeyR')doDash();if(e.code==='KeyT')doJump();if(e.code==='KeyG')document.getElementById('autoBtn')?.onclick?.();},true);
window.addEventListener('keyup',e=>{if(!mapped.has(e.code))return;e.preventDefault();e.stopImmediatePropagation();keys[e.code]=false;move.x=(keys.KeyD?1:0)-(keys.KeyA?1:0);move.y=(keys.KeyS?1:0)-(keys.KeyW?1:0);const weapon={KeyJ:0,KeyK:1,KeyL:2}[e.code];if(weapon!==undefined&&weapon===clashHeldWeapon)clashStopFire();},true);
window.addEventListener('blur',clashResetInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clashResetInput()});
ren.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0&&!clashPaused)clashHoldWeapon(P.weapon)});window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')clashStopFire()});
// Accessible pause navigation replaces the HUD-obscuring bottom overlay during play.
setInterval(()=>{document.body.classList.toggle('clash-playing',started&&!clashPaused);if(!started){clashPaused=false;clashPausePanel.hidden=true;clashStopFire()}},100);


// World dressing uses existing footprints. Do not consume match RNG.
function dressWorld(){
 const city=CLASH_SETTING==='city',desert=!city&&CLASH_SETTING!=='greece'
 const box=new THREE.BoxGeometry(),leaf=new THREE.IcosahedronGeometry(.5,1),round=new THREE.CylinderGeometry(.5,.5,1,16)
 const items=new Map(),tmp=new THREE.Object3D()
 function add(x,y,z,w,h,d,c,geo=box,angle=0){
  if(!items.has(geo))items.set(geo,[])
  tmp.position.set(x,y,z);tmp.rotation.set(0,0,angle);tmp.scale.set(w,h,d);tmp.updateMatrix()
  items.get(geo).push([tmp.matrix.clone(),new THREE.Color(c)])
 }
 const cream=0xf5dfb8,slate=0x304352,amber=0xf6b759,glass=0x477387
 scene.background=new THREE.Color(city?0xffe6c1:desert?0xffdaa4:0xaad7e7)
 scene.fog=new THREE.Fog(city?0xe7bfaa:desert?0xe9bc85:0xb8dae2,52,city?184:225)
 const sun=new THREE.DirectionalLight(0xffdfaa,.7);sun.position.set(-65,48,-38);scene.add(sun)
 if(city){
  scene.children.filter(g=>g.isGroup&&g.children[0]?.geometry?.parameters?.height>6).forEach((g,i)=>{
   const {x,z}=g.position,{width:w,height:h,depth:d}=g.children[0].geometry.parameters
   if(!w||!d)return
   const trim=[0xaf5340,0x21736c,0x345884,0x995237][i%4]
   add(x,.12,z,w+2,.24,d+2,0xb6afa3)
   add(x,h+1,z,w*.38,1.8,d*.4,slate)
   for(let j=0;j<4;j++)add(x-w*.15+j*.9,h+2,z,.65,.4,.65,0xa0afb2,round)
   for(const s of [-1,1]){
    const front=z+s*d/2
    for(let k=-2;k<=2;k++){
     add(x+k*w*.18,1.32,front, w*.17,2.4,.15,glass)
     for(let j=0;j<4;j++)add(x+k*w*.18+j*w*.04-w*.06,2.7,front+s*.52,w*.04,.22,1.3,j%2?cream:trim)
     for(let y=4;y<h-1;y+=3){
      add(x+s*w/2,y,z+k*d*.17,.12,1.78,d*.11,glass)
      add(x+s*w/2,y-.92,z+k*d*.17,.42,.12,d*.13,cream)
     }
    }
    for(let y=3;y<h;y+=3)add(x,y,z,w+.32,.16,d+.32,cream)
    add(x+w*.39,2.5,front+s*.8,.15,5,.15,slate,round)
    add(x+w*.39,5,front+s*.8,.56,.67,.56,amber,leaf)
   }
  })
  for(let p=-150;p<=150;p+=48)for(let k=-150;k<=150;k+=6){
   add(p,.052,k,.14,.02,3,cream);add(k,.052,p,3,.02,.14,cream)
   if(k%48===0)for(let t=-4;t<5;t++){add(p+t,.06,k+6,.53,.03,2,cream);add(k+6,.06,p+t,2,.03,.53,cream)}
  }
 }else{
  if(desert){
   for(const g of scene.children){
    const params=g.children[0]?.geometry?.parameters
    if(!g.isGroup||!params||![6,10].includes(params.width))continue
    const {width:w,depth:d,height:h}=params
    g.children[0].material.color.setHex(0xe4b67d)
    for(const roof of g.children.filter(m=>m.geometry?.type==='CylinderGeometry'&&m.geometry.parameters.radiusTop>1)){
     roof.rotation.order='ZXY';roof.rotation.x=-Math.PI/2;roof.position.y=h
     roof.material.color.setHex(0xb76747)
    }
    function panel(x,y,z,a,b,c,color){
     const m=new THREE.Mesh(box,new THREE.MeshLambertMaterial({color}))
     m.scale.set(a,b,c);m.position.set(x,y,z);g.add(m)
    }
    for(const sign of [-1,1]){
     panel(0,h,sign*d/2,w+.32,.22,.35,cream)
     panel(0,.84,sign*(d/2+.03),1,1.66,.08,0x453132)
     for(const side of [-1,1]){
      panel(side*w*.31,1.22,sign*(d/2+.06),.95,.87,.13,0x225465)
      panel(side*w*.31,1.22,sign*(d/2+.14),.07,.91,.08,amber)
      panel(side*w*.31,1.76,sign*(d/2+.2),1.35,.13,.61,cream)
     }
    }
   }
  }
  trees.forEach(({x,z,r},i)=>{
   const y=getH(x,z)
   if(r<1.3){
    add(x,y+2,z,.44,4,.44,0x785337,round)
    for(let j=0;j<7;j++){
     const a=j*2.4
     add(x+Math.sin(a),y+4+j*.17,z+Math.cos(a),desert?3.5:2.6,desert?.55:2,2,[0x417652,0x7d994d,0x265d4c][j%3],leaf,Math.sin(a)*.5)
    }
   }else if(r>2){
    add(x,y+4,z,4.7,.32,4.7,cream)
    for(const s of [-1,1])add(x+s*2,y+2,z+2,.4,4,.4,0xd18c52,round)
    add(x,y+4.4,z,3.8,.7,3.8,0xb56d42)
   }
  })
  for(let i=0;i<2000;i++){
   const x=125*Math.sin(i*125.1),z=125*Math.cos(i*13.7)
   add(x,getH(x,z)+.04,z,.2,.3,.16,desert?0xbb914e:0x619354,leaf,Math.sin(i))
  }
  for(let i=0;i<56;i++){
   const x=150*Math.sin(i*2.4),z=150*Math.cos(i*2.4)
   add(x,0,z,62,35+i%8*9,55,desert?0xb57254:0x657a80,leaf)
   if(i%4===0)for(let j=-2;j<=2;j++){
    add(x+j*3,6,z,1.6,12,1.6,cream,round)
    add(x+j*3,12,z,3.1,1.4,2.4,amber)
   }
  }
 }
 // Break up broad flat surfaces with an original repeatable stippled ground.
 const floor=scene.children.find(m=>m.geometry?.type==='PlaneGeometry'&&m.geometry.parameters.width>=180)
 if(floor){
  const c=document.createElement('canvas');c.width=c.height=256
  const b=c.getContext('2d')
  b.fillStyle='#eeeae2';b.fillRect(0,0,256,256)
  for(let i=0;i<3800;i++){
   b.fillStyle=i%2?'#ffffff66':'#34241125'
   b.fillRect((Math.sin(i*53)+1)*128,(Math.sin(i*7.57)+1)*128,1+i%4,2)
  }
  if(city){b.strokeStyle='#594d4033';b.lineWidth=2;for(let i=0;i<256;i+=64)b.strokeRect(i,0,64,256)}
  const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping
  tex.repeat.set(42,42);floor.material.map=tex;floor.material.needsUpdate=true
  if(desert)floor.material.color.setHex(0xe4b574)
 }
 if(city){
  for(const [i,t] of trees.entries()){
   if(!t.w)continue
   const {x,z,w,d}=t
   for(const side of [-1,1]){
    const f=z+side*(d*.5+.35)
    for(let j=0;j<3;j++){
     const a=x+w*(j-1)*.28
     add(a,3.8,f,2.4,.15,1.05,slate)
     for(let q=-3;q<=3;q++)add(a+q*.34,4.27,f+side*.46,.055,.9,.055,slate)
     add(a,4.75,f+side*.46,2.4,.08,.08,slate)
    }
    const tx=x+side*(w*.5+.54)
    add(tx,2,z,.33,4,.34,0x684338,round)
    for(let j=0;j<6;j++)add(tx+Math.cos(j)*.85,3.6+j*.29,z+Math.sin(j)*.82,2.7,2.4,2.55,[0x417469,0x79a655,0x56834b][j%3],leaf)
   }
  }
  // Pavement lamps, benches and planters border the centre square.
  for(const s of [-1,1])for(let i=-2;i<=2;i++){
   const x=i*6,z=s*15
   add(x,.29,z,2.9,.55,1.2,0xa28268)
   for(let j=-2;j<=2;j++)add(x+j*.55,.76,z,.94,.85,1.1,j%2?0x618f43:0x36684b,leaf)
   add(x-2,1.85,z,.1,3.6,.1,slate,round)
   add(x-2,3.75,z,.44,.55,.44,0xffdb94)
   add(x-2,4.1,z,.66,.15,.66,slate)
  }
 }else{
  for(const [i,t] of trees.entries()){
   const {x,z,r}=t,y=getH(x,z)
   if(r<1.1)continue
   if(desert&&r<1.3){
    for(let j=0;j<9;j++){
     const a=j*.698
     for(let k=1;k<5;k++)add(x+Math.cos(a)*k*.48,y+5.25-.09*(k-2)**2,z+Math.sin(a)*k*.48,1,.32,.88,j%2?0x507039:0x799a43,leaf)
    }
   }else if(r>1.3){
    const w=desert?2.45:1.55,h=desert?3.5:2.7
    add(x,y+h,z,w*2,.24,w*2,cream)
    for(const s of [-1,1]){
     for(const a of [-1,1]){
      add(x+w*a*.83,y+h/2,z+w*s*.84,.25,h,.25,cream,round)
      add(x+w*a*.83,y+h,z+w*s*.84,.42,.3,.42,amber)
     }
     for(let j=-3;j<=3;j++)add(x+j*w*.25,y+h-.38,z+w*s,w*.25,.16,.84,j%2?cream:desert?0xaf4432:0x34799b)
    }
   }
  }
  for(let i=0;i<180;i++){
   const x=Math.sin(38*i)*90,z=Math.cos(5.2*i)*90
   for(let j=0;j<6;j++){
    const a=x+.23*j,b=z+Math.sin(j)*.5
    add(a,getH(a,b)+.16,b,.08,.36,.065,desert?0xd4a048:0x427b44,leaf,j*.18-.42)
    if(i%3===0)add(a,getH(a,b)+.34,b,.15,.11,.15,i%2?cream:0xe79560,leaf)
   }
  }
 }
 for(const [geo,list] of items){
  const mesh=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial(),list.length)
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  scene.add(mesh)
 }
 const kit=new THREE.Group();cam.add(kit)
 const tools=[0,1,2].map(()=>{const g=new THREE.Group();kit.add(g);return g})
 function part(g,x,y,z,w,h,d,c,geo=box){
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:c,roughness:.48}))
  m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m
 }
 const [gun,alt,spell]=tools
 part(kit,.035,-.065,.13,.105,.115,.31,0x314251,round).rotation.x=1.28
 part(kit,0,0,0,.117,.13,.16,0xba805c,leaf)
 if(desert){
  part(gun,0,.02,-.35,.037,1.65,.037,0x91623a,round).rotation.x=1.55
  part(gun,0,.036,-1.23,.14,.31,.14,cream,new THREE.ConeGeometry(.5,1,8)).rotation.x=-1.57
  part(alt,0,.09,0,.045,.58,.045,0x805034,round)
  part(alt,-.04,.31,0,.22,.17,.055,0xadc4cf,leaf)
 }else{
  part(gun,0,.087,-.085,.095,.081,.36,slate)
  for(const z of [-.29,-.23,-.17])part(gun,0,.09,z,.065,.09,.065,0x142434,round).rotation.x=1.57
  part(gun,0,0,0,.069,.19,.085,0x2a2221).rotation.x=.24
  part(gun,0,.14,-.2,.018,.029,.018,amber)
  for(let k=0;k<6;k++)part(gun,0,.086,.01*k,.1,.066,.005,0x718493)
  if(city){
   for(let k=0;k<5;k++)part(alt,0,.103,-.015*k,.24,.25,.012,cream).rotation.z=k*.04
   for(let k=0;k<9;k++)part(alt,0,.2-k*.013,.008,.18,k?.004:.021,.003,slate)
  }else{
   const arc=new THREE.Mesh(new THREE.TorusGeometry(.44,.017,10,40,2.35),new THREE.MeshStandardMaterial({color:0x8c542d}))
   arc.rotation.order='YXZ';arc.rotation.y=Math.PI/2;arc.rotation.z=-1.175;arc.position.z=.44;alt.add(arc)
   part(alt,0,.07,-.15,.011,.85,.011,amber,round).rotation.x=1.57
  }
 }
 part(spell,0,.135,0,.09,.09,.09,desert?0x292039:0x7eeaff,leaf)
 for(let k=0;k<2;k++)part(spell,0,.135,0,1,1,1,amber,new THREE.TorusGeometry(.08+k*.025,.004,6,32))
 for(let j=0;j<4;j++){
  part(kit,-.04,.04-.021*j,-.032,.049,.026,.076,0xc49068,leaf)
  if(!desert)part(gun,0,.128,-.09+j*.03,.082,.01,.016,0x91a3ae)
 }
 const flash=new THREE.Mesh(new THREE.OctahedronGeometry(.048),new THREE.MeshBasicMaterial({color:0xffe786}))
 flash.position.set(0,.089,-.37);gun.add(flash)
 let fired=0,previous=0
 const original=ren.render.bind(ren)
 ren.render=(world,eye)=>{
  if(P.cd>previous&&P.weapon===0)fired=performance.now()
  previous=P.cd
  flash.visible=!desert&&performance.now()-fired<72
  kit.rotation.x=Math.max(0,1-(performance.now()-fired)/180)*.14
  kit.visible=started
  kit.position.set(Math.min(.22,.19*cam.aspect),-.24,-.47+Math.min(.08,P.cd*.25))
  tools.forEach((g,i)=>g.visible=i===P.weapon)
  spell.rotation.y=performance.now()*.003
  for(const n of npcs){
   if(!n.visible||!n.userData.alive)continue
   if(!n.userData.costume){
    const i=npcs.indexOf(n),robe=[0x418497,0xbd5f41,0x765286,0x9b773f,0x215e57][i%5]
    n.children[2].material.color.setHex(robe)
    part(n,0,1.36,0,.355,.2,.355,i%2?0x473025:0x2d2320,leaf)
    part(n,0,1.02,0,.41,.095,.41,cream,round)
    for(const side of [-1,1]){
     part(n,side*.11,.08,.04,.18,.13,.28,0x302a2b,leaf)
     part(n,side*.22,.98,0,.15,.23,.22,robe,leaf)
    }
    const pack=part(n,0,.78,-.16,.33,.41,.19,0x6a462f,leaf)
    n.userData.bag=pack
    n.userData.costume=n.children.filter(m=>m.geometry===undefined?false:m.geometry.type==='CylinderGeometry'&&Math.abs(m.position.x)>.05)
   }
   n.userData.bag.material.color.setHex(n.userData.hp<60?0xce3030:0x6a462f)
   for(const limb of n.userData.costume)limb.rotation.x=Math.sin(performance.now()*.01+n.id)*.48*Math.sign(limb.position.x)*(limb.position.y>.5?-1:1)
  }
  original(world,eye)
 }
}
dressWorld()


function deviceRecord(key,value){
 try{
  const k='runs:'+key
  const list=JSON.parse(localStorage.getItem(k)||'[]').slice(-9)
  list.push(value)
  localStorage.setItem(k,JSON.stringify(list))
  const best=Math.max(Number(localStorage.getItem(k+':best'))||0,value)
  localStorage.setItem(k+':best',String(best))
  return 'Device best '+best+' · Recent '+list.slice(-4).join(' / ')
 }catch{return ''}
}
function setupQuality(renderer,parent){
 const select=document.createElement('select')
 select.setAttribute('aria-label','Graphics quality')
 select.style.cssText='padding:5px 10px;border-radius:8px;color:#15454b;background:#fffcf2;font:600 13px system-ui;margin:6px;max-width:90%'
 for(const name of ['Auto','Low','Medium','High'])select.add(new Option('Graphics · '+name,name))
 try{select.value=localStorage.visualQuality||'Auto'}catch{}
 function apply(){
  const limit={Low:.85,Medium:1.25,High:2}[select.value]|| (matchMedia('(pointer:coarse)').matches?1.15:1.65)
  renderer.setPixelRatio(Math.min(devicePixelRatio,limit))
 }
 select.onchange=()=>{try{localStorage.visualQuality=select.value}catch{}apply()}
 apply()
 parent?.append(select)
}

setupQuality(ren,document.getElementById('start'))
function reportRun(){
 const panel=document.getElementById('start')
 const line=document.createElement('div')
 line.style.cssText='font:14px system-ui;color:#fff;padding:6px'
 line.textContent='Level · '+deviceRecord(CLASH_SETTING+'-levels',level)
 panel.querySelector('[data-run-summary]')?.remove()
 line.dataset.runSummary='1'
 if(!clashUser){
  const link=document.createElement('a')
  link.href='/auth/start?next='+encodeURIComponent(location.pathname+location.search)
  link.style.cssText='display:block;color:#a6f4db;padding:6px'
  link.textContent='Guest result · Sign in before your next solo run to rank and earn'
  line.append(link)
 }
 if(clashUser&&level===soloStartLevel)line.append(document.createElement('br'),'No rounds cleared this run. Clear one solo round to enter the ranking.')
 panel.append(line)
}
if(!humanMatch){const finishSolo=playerDie;playerDie=function(reason){finishSolo(reason);if(mode!=='vs')reportRun()}}
