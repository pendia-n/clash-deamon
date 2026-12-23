import {sound,startMusic,audioControls} from '/audio.js';

import * as THREE from 'three';

const isMobile = (matchMedia('(pointer:coarse)').matches && matchMedia('(hover:none)').matches) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);

// Audio
const actx = new (window.AudioContext||window.webkitAudioContext)();
function beep(f=440,d=0.08,t='square',v=0.07){try{const o=actx.createOscillator(),g=actx.createGain();o.type=t;o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(actx.destination);o.start();g.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+d);o.stop(actx.currentTime+d);}catch(e){}}
const sfx={shoot:()=>beep(880,0.05),hit:()=>beep(200,0.1,'sawtooth',0.09),thunder:()=>{beep(120,0.25,'sawtooth',0.11);setTimeout(()=>beep(80,0.3,'sawtooth',0.09),80);},pick:()=>{beep(660,0.07,'sine');setTimeout(()=>beep(880,0.07,'sine'),50);},hurt:()=>beep(140,0.14,'sawtooth',0.1),myth:()=>{beep(300,0.14,'sine');setTimeout(()=>beep(420,0.18,'sine'),90);}};

// Scene
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x6a9cc8);
scene.fog=new THREE.Fog(0x8aaa78,100,280);
const cam=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,0.1,500);
const ren=new THREE.WebGLRenderer({antialias:true});
ren.setSize(innerWidth,innerHeight);ren.setPixelRatio(Math.min(devicePixelRatio,1.6));
document.body.appendChild(ren.domElement);
scene.add(new THREE.HemisphereLight(0xd0e8ff,0x4a6a38,0.95));
const sun=new THREE.DirectionalLight(0xfff5e0,1.2);sun.position.set(80,100,50);scene.add(sun);
scene.add(new THREE.Mesh(new THREE.SphereGeometry(350,16,12),new THREE.MeshBasicMaterial({color:0x6a9cc8,side:THREE.BackSide})));

// Map
const MAP=420;
const lakeC=new THREE.Vector3(55,0,-40), lakeR=18;
const trees=[], heightMap=new Map();
function key(x,z){return Math.round(x/2)+','+Math.round(z/2);}
function getH(x,z){
  const k=key(x,z); if(heightMap.has(k)) return heightMap.get(k);
  let h=Math.sin(x*0.015)*Math.cos(z*0.015)*3.8+Math.sin(x*0.03)*0.9;
  const edge=Math.max(0,Math.hypot(x,z)/170-0.5); h+=edge*edge*15;
  const ld=Math.hypot(x-lakeC.x,z-lakeC.z); if(ld<lakeR) h=-1.1+(ld/lakeR)*0.85;
  heightMap.set(k,h); return h;
}
const gGeo=new THREE.PlaneGeometry(MAP,MAP,80,80);gGeo.rotateX(-Math.PI/2);
const gp=gGeo.attributes.position, gc=new Float32Array(gp.count*3);
for(let i=0;i<gp.count;i++){
  const x=gp.getX(i),z=gp.getZ(i); const h=getH(x,z); gp.setY(i,h);
  const ld=Math.hypot(x-lakeC.x,z-lakeC.z);
  if(ld<lakeR*0.9){gc[i*3]=0.17;gc[i*3+1]=0.47;gc[i*3+2]=0.7;}
  else{const v=0.5+h*0.014;gc[i*3]=0.27+v*0.1;gc[i*3+1]=0.47+v*0.2;gc[i*3+2]=0.19+v*0.07;}
}
gGeo.setAttribute('color',new THREE.BufferAttribute(gc,3));gGeo.computeVertexNormals();
scene.add(new THREE.Mesh(gGeo,new THREE.MeshLambertMaterial({vertexColors:true})));
const water=new THREE.Mesh(new THREE.CircleGeometry(lakeR*0.9,40),new THREE.MeshLambertMaterial({color:0x3a9ad0,transparent:true,opacity:0.82}));
water.rotation.x=-Math.PI/2;water.position.set(lakeC.x,-0.1,lakeC.z);scene.add(water);

function addTree(x,z){
  if(Math.hypot(x-lakeC.x,z-lakeC.z)<lakeR+6)return;
  const g=new THREE.Group(); const h=3.2+Math.random()*2.4;
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.22,h,8),new THREE.MeshLambertMaterial({color:0x5c3a1a}));
  trunk.position.y=h/2;g.add(trunk);
  const col=new THREE.Color().setHSL(0.28+Math.random()*0.05,0.55,0.3);
  for(let k=0;k<5;k++){const s=new THREE.Mesh(new THREE.IcosahedronGeometry(1.1-k*0.12,0),new THREE.MeshLambertMaterial({color:col,flatShading:true}));s.position.set((Math.random()-0.5)*0.4,h*0.4+k*0.42,(Math.random()-0.5)*0.4);g.add(s);}
  const yh=getH(x,z);g.position.set(x,yh,z);scene.add(g);trees.push({x,z,r:1.15});
}
for(let i=0;i<120;i++){const a=Math.random()*6.28,r=30+Math.random()*160;addTree(Math.cos(a)*r,Math.sin(a)*r);}
function house(x,z){
  const g=new THREE.Group();const yh=getH(x,z);
  const body=new THREE.Mesh(new THREE.BoxGeometry(2.5,1.8,2.3),new THREE.MeshLambertMaterial({color:0x8a6a4a,flatShading:true}));body.position.y=0.9;g.add(body);
  const roof=new THREE.Mesh(new THREE.ConeGeometry(1.9,1.3,4),new THREE.MeshLambertMaterial({color:0x5a3a22,flatShading:true}));roof.position.y=2.25;roof.rotation.y=Math.PI/4;g.add(roof);
  g.position.set(x,yh,z);scene.add(g);trees.push({x,z,r:1.6});
}
[[40,30],[-45,22],[15,-42],[-28,-35],[55,-20],[-60,48],[25,55]].forEach(p=>house(p[0],p[1]));
for(let i=0;i<10;i++){const a=(i/10)*6.28,r=175;const m=new THREE.Mesh(new THREE.ConeGeometry(18+Math.random()*14,26+Math.random()*16,7),new THREE.MeshLambertMaterial({color:0x5a6a5a,flatShading:true}));m.position.set(Math.cos(a)*r,10,Math.sin(a)*r);scene.add(m);}

// Irregular zone - visual matches collision
let zoneCenter=new THREE.Vector3(0,0,0), zoneBaseR=100, zoneTime=0;
const zoneGroup=new THREE.Group(); scene.add(zoneGroup);
function rebuildZoneVisual(){
  while(zoneGroup.children.length){const c=zoneGroup.children[0];zoneGroup.remove(c);if(c.geometry)c.geometry.dispose();}
  const pts=[], steps=64;
  for(let i=0;i<=steps;i++){
    const ang=(i/steps)*Math.PI*2;
    const r=zoneBaseR*(1+Math.sin(ang*2.3+zoneTime*0.15)*0.18+Math.sin(ang*3.7-zoneTime*0.1)*0.12+Math.sin(ang*1.1+zoneTime*0.08)*0.1);
    pts.push(new THREE.Vector3(zoneCenter.x+Math.cos(ang)*r, 0.5, zoneCenter.z+Math.sin(ang)*r));
  }
  const geo=new THREE.BufferGeometry().setFromPoints(pts);
  const line=new THREE.LineLoop(geo, new THREE.LineBasicMaterial({color:0x44ff88}));
  zoneGroup.add(line);
  // danger outer
  const pts2=[];
  for(let i=0;i<=steps;i++){
    const ang=(i/steps)*Math.PI*2;
    const r=(zoneBaseR+3.5)*(1+Math.sin(ang*2.3+zoneTime*0.15)*0.18+Math.sin(ang*3.7-zoneTime*0.1)*0.12+Math.sin(ang*1.1+zoneTime*0.08)*0.1);
    pts2.push(new THREE.Vector3(zoneCenter.x+Math.cos(ang)*r, 0.45, zoneCenter.z+Math.sin(ang)*r));
  }
  const geo2=new THREE.BufferGeometry().setFromPoints(pts2);
  zoneGroup.add(new THREE.LineLoop(geo2, new THREE.LineBasicMaterial({color:0xff3333, transparent:true, opacity:0.7})));
}
rebuildZoneVisual();

function zoneRAt(wx,wz){
  const dx=wx-zoneCenter.x,dz=wz-zoneCenter.z,ang=Math.atan2(dz,dx);
  const lobe=Math.sin(ang*2.3+zoneTime*0.15)*0.18+Math.sin(ang*3.7-zoneTime*0.1)*0.12+Math.sin(ang*1.1+zoneTime*0.08)*0.1;
  return zoneBaseR*(1+lobe);
}
function inSafe(x,z){return Math.hypot(x-zoneCenter.x,z-zoneCenter.z)<=zoneRAt(x,z);}
function blocked(x,z,rad=0.7){
  for(const t of trees){if(Math.hypot(x-t.x,z-t.z)<t.r+rad)return true;}
  if(Math.abs(x)>MAP/2-6||Math.abs(z)>MAP/2-6)return true;
  const h0=getH(x,z),h1=getH(x+1.5,z),h2=getH(x-1.5,z),h3=getH(x,z+1.5),h4=getH(x,z-1.5);
  if(Math.max(h1,h2,h3,h4)-h0>2.8)return true;
  return false;
}

// Player
const P={x:0,y:2,z:20,yaw:0,pitch:0,hp:100,cd:0,kills:0,bullets:0,arrows:0,magic:0,potions:0,shields:0,weapon:0,autoRun:false,outT:0,inWater:false,iframes:0,vy:0,grounded:true,dashT:0,lakeHideT:0};
const move={x:0,y:0}; const keys={};
scene.add(cam);

// Mode state
let mode='solo'; // 'solo' | 'vs'
let started=false, transitioning=false;
let level=1, matchTime=180, spawnTimer=3;
let NPC_COUNT=15, NPC_FAIL=14;

// Vs mode AI opponents
const AI_PLAYERS=[]; // {id, name, kills, saved, dead, alive, fail, timeToTop}
const REGION_CENTERS=[
  {x:0,z:0}, {x:120,z:40}, {x:-110,z:50}, {x:80,z:-100},
  {x:-90,z:-90}, {x:30,z:130}, {x:-40,z:-140}
];

// Controls
if(isMobile){
  document.getElementById('jl').style.display='block';
  let swipe=false,sx=0,sy=0; const SENS=0.0075;
  ren.domElement.addEventListener('touchstart',e=>{if(e.touches.length!==1)return;const t=e.touches[0];if(t.clientY>innerHeight-190&&t.clientX<160)return;if(t.clientY>innerHeight-230&&t.clientX>innerWidth-90)return;swipe=true;sx=t.clientX;sy=t.clientY;},{passive:true});
  ren.domElement.addEventListener('touchmove',e=>{if(!swipe||!e.touches[0])return;const t=e.touches[0];P.yaw-=(t.clientX-sx)*SENS;P.pitch-=(t.clientY-sy)*SENS*0.8;P.pitch=Math.max(-1.2,Math.min(1.2,P.pitch));sx=t.clientX;sy=t.clientY;},{passive:true});
  ren.domElement.addEventListener('touchend',()=>{swipe=false;});
  const jl=document.getElementById('jl'),sl=document.getElementById('sl');
  let joyOn=false,ox,oy,R=38;
  function js(e){e.preventDefault();joyOn=true;const r=jl.getBoundingClientRect();ox=r.left+r.width/2;oy=r.top+r.height/2;jm(e);}
  function jm(e){if(!joyOn)return;const t=e.touches?e.touches[0]:e;let dx=t.clientX-ox,dy=t.clientY-oy;const l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l;}sl.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;move.x=(dx/R)*1.2;move.y=(dy/R)*1.2;}
  function je(){joyOn=false;sl.style.transform='translate(-50%,-50%)';move.x=0;move.y=0;}
  jl.addEventListener('touchstart',js,{passive:false});window.addEventListener('touchmove',jm,{passive:false});window.addEventListener('touchend',je);
}else{
  document.getElementById('jl').style.display='none';
  document.getElementById('desktopHint').style.display='block';
  ren.domElement.addEventListener('click',()=>{if(!document.pointerLockElement)ren.domElement.requestPointerLock();});
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement!==ren.domElement)return;P.yaw-=e.movementX*0.0022;P.pitch-=e.movementY*0.002;P.pitch=Math.max(-1.25,Math.min(1.25,P.pitch));});
  window.addEventListener('keydown',e=>{keys[e.code]=true;handleKey(e.code);});
  window.addEventListener('keyup',e=>{keys[e.code]=false;});
}
function handleKey(code){
  if(code==='KeyG'){setWeapon(0);shoot();}
  if(code==='KeyB'){setWeapon(1);shoot();}
  if(code==='KeyL'){setWeapon(2);shoot();}
  if(code==='KeyQ')quickTurn();
  if(code==='KeyF')fallback();
  if(code==='KeyJ')doJump();
  if(code==='KeyR')doDash();
  if(code==='KeyP')deliverPotion();
  if(code==='KeyM')tryMyth();
}
function setWeapon(i){P.weapon=i;}
['btnGun','btnBow','btnThunder'].forEach((id,i)=>{const el=document.getElementById(id);el.onclick=()=>{setWeapon(i);shoot();};el.addEventListener('touchstart',e=>{e.preventDefault();setWeapon(i);shoot();},{passive:false});});
document.getElementById('autoBtn').onclick=()=>{P.autoRun=!P.autoRun;document.getElementById('autoBtn').textContent=P.autoRun?'AUTO:ON':'AUTO RUN';};
document.getElementById('dashBtn').onclick=()=>doDash();
document.getElementById('dashBtn').addEventListener('touchstart',e=>{e.preventDefault();doDash();},{passive:false});
document.getElementById('jumpBtn').onclick=()=>doJump();
document.getElementById('jumpBtn').addEventListener('touchstart',e=>{e.preventDefault();doJump();},{passive:false});
document.getElementById('quickBtn').onclick=()=>quickTurn();
document.getElementById('quickBtn').addEventListener('touchstart',e=>{e.preventDefault();quickTurn();},{passive:false});
document.getElementById('fallBtn').onclick=()=>fallback();
document.getElementById('fallBtn').addEventListener('touchstart',e=>{e.preventDefault();fallback();},{passive:false});

function doDash(){if(P.dashT>0)return;P.dashT=0.9;const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);P.x+=fx*5.5;P.z+=fz*5.5;showMsg('DASH');}
function doJump(){if(!P.grounded)return;P.vy=7.8;P.grounded=false;showMsg('JUMP');}
function fallback(){const fx=Math.sin(P.yaw),fz=Math.cos(P.yaw);for(let i=0;i<4;i++){const tx=P.x+fx*(3+i*3),tz=P.z+fz*(3+i*3);if(!blocked(tx,P.z,0.8))P.x=tx;if(!blocked(P.x,tz,0.8))P.z=tz;}showMsg('FALLBACK');}
function quickTurn(){
  const POWER={godzilla:5,hydra:4,cyclops:3,chimera:2,lion:1};
  let best=null,bestScore=-1;
  monsters.forEach(mo=>{if(!mo.userData.alive)return;const d=Math.hypot(mo.position.x-P.x,mo.position.z-P.z);if(d>22)return;const score=(POWER[mo.userData.type]||1)*1000-d;if(score>bestScore){bestScore=score;best=mo;}});
  if(best){const dx=best.position.x-P.x,dz=best.position.z-P.z;P.yaw=Math.atan2(-dx,-dz);showMsg('TURN → '+best.userData.type.toUpperCase());}
  else showMsg('NO TARGET');
}

// Entities
const pickups=[],npcs=[],monsters=[],myths=[],shots=[],beams=[],projectiles=[],fx=[];
let killWindow=[],mythReady=false,mythUsed=false;
let mythQuota=0, carriedQuota=0, mythSummonsUsed=0, maxMythSummons=1;

function spawnPickup(type,x,z){
  const g=new THREE.Group();let col=0x33aa55;
  if(type==='potion')col=0x2266dd;if(type==='bullets')col=0xccaa22;if(type==='arrows')col=0x8a6a3a;
  if(type==='shield_gold')col=0xffd700;if(type==='shield_silver')col=0xc0c0c0;if(type==='shield_copper')col=0xb87333;
  const m=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.28,0.4),new THREE.MeshLambertMaterial({color:col}));m.position.y=0.25;g.add(m);
  g.position.set(x,getH(x,z),z);g.userData={type,alive:true};scene.add(g);pickups.push(g);
}

function spawnNPC(x,z){
  const g=new THREE.Group();
  const legM=new THREE.MeshLambertMaterial({color:0x3a4a35});
  const l1=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.09,0.48,6),legM);l1.position.set(-0.11,0.24,0);g.add(l1);
  const l2=l1.clone();l2.position.x=0.11;g.add(l2);
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.15,0.58,8),new THREE.MeshLambertMaterial({color:0x4a6a50}));torso.position.y=0.78;g.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.16,8,6),new THREE.MeshLambertMaterial({color:0xd0a070}));head.position.y=1.25;g.add(head);
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.42,5),legM);
  const a1=arm.clone();a1.position.set(-0.24,0.85,0);a1.rotation.z=0.3;g.add(a1);
  const a2=arm.clone();a2.position.set(0.24,0.85,0);a2.rotation.z=-0.3;g.add(a2);
  const barBg=new THREE.Mesh(new THREE.PlaneGeometry(0.6,0.08),new THREE.MeshBasicMaterial({color:0x330000,side:THREE.DoubleSide}));barBg.position.y=1.6;barBg.visible=false;g.add(barBg);
  const barFill=new THREE.Mesh(new THREE.PlaneGeometry(0.55,0.06),new THREE.MeshBasicMaterial({color:0x33cc55,side:THREE.DoubleSide}));barFill.position.set(0,1.6,0.01);barFill.visible=false;g.add(barFill);
  const shield=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.055,6,14),new THREE.MeshLambertMaterial({color:0xffd700,transparent:true,opacity:0.85}));shield.position.y=0.95;shield.rotation.x=Math.PI/2;shield.visible=false;g.add(shield);
  g.position.set(x,getH(x,z),z);
  g.userData={alive:true,hp:100,dir:Math.random()*6.28,barFill,barBg,underAttack:false,outT:0,defense:0,shield,lakeHideT:0};
  scene.add(g);npcs.push(g);
}

function hpBar(g,y,w=1.2){
  const barBg=new THREE.Mesh(new THREE.PlaneGeometry(w,0.1),new THREE.MeshBasicMaterial({color:0x330000,side:THREE.DoubleSide}));barBg.position.y=y;g.add(barBg);
  const barFill=new THREE.Mesh(new THREE.PlaneGeometry(w*0.94,0.07),new THREE.MeshBasicMaterial({color:0xee3333,side:THREE.DoubleSide}));barFill.position.set(0,y,0.01);g.add(barFill);
  return {barFill,barBg};
}

function makeHydra(x,z){
  const g=new THREE.Group();const mat=new THREE.MeshLambertMaterial({color:0x1c5c32,flatShading:true});const dark=new THREE.MeshLambertMaterial({color:0x0f3a20,flatShading:true});
  for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(0.48-i*0.03,8,6),i%2?mat:dark);m.scale.set(1.3,0.8,1.15);m.position.set(Math.sin(i*0.7)*0.2,0.35+i*0.22,Math.cos(i*0.5)*0.15);g.add(m);}
  const heads=[];
  for(let i=0;i<8;i++){const hg=new THREE.Group();const neck=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.13,1.15,6),mat);neck.position.y=0.55;hg.add(neck);const hd=new THREE.Mesh(new THREE.SphereGeometry(0.2,8,6),mat);hd.scale.set(1.35,0.7,1.5);hd.position.y=1.2;hg.add(hd);const jaw=new THREE.Mesh(new THREE.SphereGeometry(0.1,6,4),dark);jaw.scale.set(1.1,0.5,1.3);jaw.position.set(0,1.05,0.18);hg.add(jaw);const eye=new THREE.Mesh(new THREE.SphereGeometry(0.04,5,4),new THREE.MeshBasicMaterial({color:0xff1a00}));eye.position.set(0.07,1.22,0.2);hg.add(eye);const eye2=eye.clone();eye2.position.x=-0.07;hg.add(eye2);hg.userData={ang:(i/8)*Math.PI*2,phase:Math.random()*6};g.add(hg);heads.push(hg);}
  const bars=hpBar(g,4.5,1.45);g.position.set(x,getH(x,z)+0.15,z);
  g.userData={type:'hydra',atk:'bite',heads,hp:170,maxHp:170,def:0.25,alive:true,t:0,attackCD:2.3,aggro:false,canSwim:true,speed:4.0,animT:0,dmg:17,...bars};
  scene.add(g);monsters.push(g);
}
function makeLion(x,z){
  const g=new THREE.Group();const mat=new THREE.MeshLambertMaterial({color:0xc9a03c,flatShading:true});const maneM=new THREE.MeshLambertMaterial({color:0x8a5a18,flatShading:true});
  const body=new THREE.Mesh(new THREE.SphereGeometry(0.62,9,6),mat);body.scale.set(1.05,0.75,1.5);body.position.y=0.68;g.add(body);
  [[0,1.0,0.98],[-0.38,0.95,0.78],[0.38,0.95,0.78]].forEach(pos=>{const head=new THREE.Mesh(new THREE.SphereGeometry(0.27,8,6),mat);head.position.set(...pos);g.add(head);const mane=new THREE.Mesh(new THREE.SphereGeometry(0.36,7,5),maneM);mane.position.set(pos[0],pos[1]+0.02,pos[2]-0.2);g.add(mane);});
  for(let i=0;i<4;i++){const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.1,0.55,6),mat);leg.position.set((i%2?0.28:-0.28),0.28,(i<2?0.42:-0.42));g.add(leg);}
  const clawL=new THREE.Mesh(new THREE.ConeGeometry(0.11,0.32,5),new THREE.MeshLambertMaterial({color:0xe8e0d0}));clawL.position.set(-0.42,0.72,0.75);clawL.rotation.x=-0.5;g.add(clawL);
  const clawR=clawL.clone();clawR.position.x=0.42;g.add(clawR);
  const bars=hpBar(g,1.9,1.05);g.position.set(x,getH(x,z),z);
  g.userData={type:'lion',atk:'claw',hp:75,maxHp:75,def:0.05,alive:true,t:0,attackCD:1.9,aggro:false,canSwim:false,speed:5.5,animT:0,claws:[clawL,clawR],dmg:12,...bars};
  scene.add(g);monsters.push(g);
}
function makeGodzilla(x,z){
  const g=new THREE.Group();const skin=new THREE.MeshLambertMaterial({color:0x2a6a58,flatShading:true});const belly=new THREE.MeshLambertMaterial({color:0x3a8a70,flatShading:true});
  const body=new THREE.Mesh(new THREE.SphereGeometry(1.1,10,8),skin);body.scale.set(1,1.45,0.88);body.position.y=1.65;g.add(body);
  const bel=new THREE.Mesh(new THREE.SphereGeometry(0.7,8,6),belly);bel.scale.set(0.7,1.1,0.5);bel.position.set(0,1.5,0.45);g.add(bel);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.5,9,7),skin);head.scale.set(1.15,0.85,1.35);head.position.set(0,2.95,0.65);g.add(head);
  const snout=new THREE.Mesh(new THREE.SphereGeometry(0.28,7,5),skin);snout.scale.set(0.85,0.55,1.4);snout.position.set(0,2.85,1.25);g.add(snout);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(0.07,6,5),new THREE.MeshBasicMaterial({color:0xffcc00}));eye.position.set(0.18,3.05,1.05);g.add(eye);const eye2=eye.clone();eye2.position.x=-0.18;g.add(eye2);
  const tail=new THREE.Mesh(new THREE.SphereGeometry(0.35,7,5),skin);tail.scale.set(0.6,0.5,1.8);tail.position.set(0,1.15,-1.35);g.add(tail);
  for(let i=0;i<7;i++){const sp=new THREE.Mesh(new THREE.ConeGeometry(0.13,0.5,6),new THREE.MeshLambertMaterial({color:0x1a4a38,flatShading:true}));sp.position.set(0,2.3+i*0.22,-0.4-i*0.16);g.add(sp);}
  const laserPoint=new THREE.Mesh(new THREE.SphereGeometry(0.1,6,5),new THREE.MeshBasicMaterial({color:0xff2200}));laserPoint.position.set(0,2.9,1.4);laserPoint.visible=false;g.add(laserPoint);
  const bars=hpBar(g,4.1,1.55);g.position.set(x,getH(x,z),z);
  g.userData={type:'godzilla',atk:'laser',hp:250,maxHp:250,def:0.35,alive:true,t:0,attackCD:3.1,aggro:false,canSwim:true,speed:3.3,animT:0,laserPoint,tail,dmg:24,...bars};
  scene.add(g);monsters.push(g);
}
function makeChimera(x,z){
  const g=new THREE.Group();const mat=new THREE.MeshLambertMaterial({color:0x7a4a20,flatShading:true});
  const body=new THREE.Mesh(new THREE.SphereGeometry(0.68,9,6),mat);body.scale.set(1.2,0.8,1.5);body.position.y=0.75;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.32,8,6),mat);head.position.set(0,1.15,1.05);g.add(head);
  const goat=new THREE.Mesh(new THREE.SphereGeometry(0.22,7,5),new THREE.MeshLambertMaterial({color:0xbbaa88,flatShading:true}));goat.position.set(0.45,1.25,0.6);g.add(goat);
  const wMat=new THREE.MeshLambertMaterial({color:0x5a3515,side:THREE.DoubleSide,flatShading:true});
  const w1=new THREE.Mesh(new THREE.PlaneGeometry(1.4,0.75),wMat);w1.position.set(-0.9,1.35,0);g.add(w1);
  const w2=w1.clone();w2.position.x=0.9;g.add(w2);
  const mouth=new THREE.Mesh(new THREE.SphereGeometry(0.1,5,4),new THREE.MeshBasicMaterial({color:0xff5500}));mouth.position.set(0,1.1,1.3);mouth.visible=false;g.add(mouth);
  const bars=hpBar(g,2.3,1.25);g.position.set(x,getH(x,z),z);
  g.userData={type:'chimera',atk:'fire',hp:120,maxHp:120,def:0.12,alive:true,t:0,attackCD:2.6,aggro:false,canSwim:false,canFly:true,speed:4.8,animT:0,wings:[w1,w2],mouth,dmg:15,...bars};
  scene.add(g);monsters.push(g);
}
function makeCyclops(x,z){
  const g=new THREE.Group();const mat=new THREE.MeshLambertMaterial({color:0x6a6a58,flatShading:true});
  const body=new THREE.Mesh(new THREE.SphereGeometry(0.85,9,7),mat);body.scale.set(1,1.35,0.92);body.position.y=1.45;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.48,9,7),mat);head.position.set(0,2.6,0.28);g.add(head);
  const eyeWhite=new THREE.Mesh(new THREE.SphereGeometry(0.2,8,6),new THREE.MeshBasicMaterial({color:0xeee}));eyeWhite.position.set(0,2.7,0.65);g.add(eyeWhite);
  const pupil=new THREE.Mesh(new THREE.SphereGeometry(0.1,7,5),new THREE.MeshBasicMaterial({color:0xff1111}));pupil.position.set(0,2.7,0.8);g.add(pupil);
  const handle=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,1.1,6),new THREE.MeshLambertMaterial({color:0x5a3a18}));handle.position.set(0.75,1.85,0.3);handle.rotation.z=-0.45;g.add(handle);
  const headH=new THREE.Mesh(new THREE.BoxGeometry(0.48,0.45,0.65),new THREE.MeshLambertMaterial({color:0x555,flatShading:true}));headH.position.set(1.05,2.25,0.3);g.add(headH);
  const bars=hpBar(g,3.4,1.35);g.position.set(x,getH(x,z),z);
  g.userData={type:'cyclops',atk:'hammer',hp:150,maxHp:150,def:0.2,alive:true,t:0,attackCD:2.8,aggro:false,canSwim:false,speed:3.7,animT:0,hammer:headH,handle,dmg:19,...bars};
  scene.add(g);monsters.push(g);
}
function spawnRandomMonster(x,z){
  const r=Math.random();
  if(r<0.28)makeLion(x,z);else if(r<0.5)makeChimera(x,z);else if(r<0.7)makeCyclops(x,z);else if(r<0.88)makeHydra(x,z);else makeGodzilla(x,z);
}

function spawnMyth(kind){
  const g=new THREE.Group();
  if(kind==='dragon'){
    const mat=new THREE.MeshLambertMaterial({color:0x1a6a8a,flatShading:true});const dark=new THREE.MeshLambertMaterial({color:0x0a4a6a,flatShading:true});
    for(let i=0;i<7;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(0.45-i*0.03,8,6),i%2?mat:dark);s.scale.set(1.1,0.7,0.9);s.position.set(-i*0.7,3.8-Math.sin(i*0.4)*0.15,0);g.add(s);}
    const neck=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.26,1.2,7),mat);neck.position.set(1.4,4.2,0);neck.rotation.z=-0.7;g.add(neck);
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.38,9,7),mat);head.scale.set(1.4,0.85,1.15);head.position.set(2.2,4.7,0);g.add(head);
    const jaw=new THREE.Mesh(new THREE.SphereGeometry(0.2,6,5),dark);jaw.scale.set(1.3,0.5,1.3);jaw.position.set(2.55,4.5,0);g.add(jaw);
    for(let s of [-1,1]){const h=new THREE.Mesh(new THREE.ConeGeometry(0.07,0.4,5),new THREE.MeshLambertMaterial({color:0xdde}));h.position.set(2.15,5.1,s*0.15);g.add(h);}
    const wMat=new THREE.MeshLambertMaterial({color:0x0a3a5a,side:THREE.DoubleSide,flatShading:true,transparent:true,opacity:0.9});
    const w1=new THREE.Mesh(new THREE.PlaneGeometry(2.8,1.6),wMat);w1.position.set(0,4.5,1.3);w1.rotation.y=0.35;g.add(w1);
    const w2=new THREE.Mesh(new THREE.PlaneGeometry(2.8,1.6),wMat);w2.position.set(0,4.5,-1.3);w2.rotation.y=-0.35;g.add(w2);
    g.userData={kind,life:90,t:0,atk:30,wings:[w1,w2]};
  }else if(kind==='sphinx'){
    const mat=new THREE.MeshLambertMaterial({color:0xc8a048,flatShading:true});
    const body=new THREE.Mesh(new THREE.SphereGeometry(0.85,9,7),mat);body.scale.set(1.35,0.95,1.65);body.position.y=1.5;g.add(body);
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.48,8,7),mat);head.position.set(0,2.25,1.2);g.add(head);
    const hat=new THREE.Mesh(new THREE.ConeGeometry(0.42,0.55,7),new THREE.MeshLambertMaterial({color:0xdaa520,flatShading:true}));hat.position.set(0,2.75,1.2);g.add(hat);
    g.userData={kind,life:90,t:0,atk:22};
  }else{
    const mat=new THREE.MeshLambertMaterial({color:0xcc4422,flatShading:true,emissive:0x441100,emissiveIntensity:0.55});
    const body=new THREE.Mesh(new THREE.SphereGeometry(1.2,10,8),mat);body.scale.set(1,1.55,0.95);body.position.y=1.9;g.add(body);
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.45,8,6),mat);head.position.set(0,3.25,0.35);g.add(head);
    const aura=new THREE.Mesh(new THREE.SphereGeometry(1.5,9,7),new THREE.MeshBasicMaterial({color:0xff5500,transparent:true,opacity:0.22}));aura.position.y=1.9;g.add(aura);
    g.userData={kind,life:90,t:0,atk:17};
  }
  g.position.set(P.x+9,0,P.z);scene.add(g);myths.push(g);sfx.myth();showMsg('MYTH: '+kind.toUpperCase());
}


// ===== Attack Visual Effects =====
function spawnFX(type, pos, extra={}){
 sound(type,Math.hypot(pos.x-P.x,pos.z-P.z));
  const g = new THREE.Group();
  g.position.copy(pos);
  if(type==='claw'){
    for(let i=0;i<3;i++){
      const c=new THREE.Mesh(new THREE.ConeGeometry(0.08,0.7,5), new THREE.MeshBasicMaterial({color:0xffeeaa, transparent:true, opacity:0.9}));
      c.position.set((i-1)*0.25, 0.6, 0.3); c.rotation.x=-0.9; g.add(c);
    }
    g.userData={life:0.35, maxLife:0.35};
  } else if(type==='hammerImpact'){
    const ring=new THREE.Mesh(new THREE.RingGeometry(0.3,1.4,16), new THREE.MeshBasicMaterial({color:0xffaa33, side:THREE.DoubleSide, transparent:true, opacity:0.85}));
    ring.rotation.x=-Math.PI/2; g.add(ring);
    const dust=new THREE.Mesh(new THREE.SphereGeometry(0.6,8,6), new THREE.MeshBasicMaterial({color:0x886633, transparent:true, opacity:0.5}));
    dust.position.y=0.3; g.add(dust);
    g.userData={life:0.45, maxLife:0.45, ring};
  } else if(type==='bite'){
    for(let i=0;i<6;i++){
      const p=new THREE.Mesh(new THREE.SphereGeometry(0.08,5,4), new THREE.MeshBasicMaterial({color:0xaa2222}));
      p.position.set((Math.random()-0.5)*0.8, 0.5+Math.random()*0.6, (Math.random()-0.5)*0.5);
      g.add(p);
    }
    g.userData={life:0.4, maxLife:0.4};
  } else if(type==='fireSpit'){
    const ball=new THREE.Mesh(new THREE.SphereGeometry(0.28,8,6), new THREE.MeshBasicMaterial({color:0xff5500}));
    g.add(ball);
    const glow=new THREE.Mesh(new THREE.SphereGeometry(0.4,8,6), new THREE.MeshBasicMaterial({color:0xffaa00, transparent:true, opacity:0.4}));
    g.add(glow);
    g.userData={life:1.2, maxLife:1.2, vel: extra.dir ? extra.dir.clone().multiplyScalar(26) : new THREE.Vector3(0,0,-20), isProj:true};
  } else if(type==='laserBeam'){
    const dir = extra.dir || new THREE.Vector3(0,0,-1);
    const end = pos.clone().add(dir.clone().multiplyScalar(35));
    const pts=[pos.clone(), end];
    const bolt=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color:0xff2200}));
    scene.add(bolt);
    const flash=new THREE.PointLight(0xff3300, 8, 20); flash.position.copy(pos); scene.add(flash);
    beams.push({bolt, flash, life:0.4});
    return; // handled by beams
  } else if(type==='tailSwipe'){
    const arc=new THREE.Mesh(new THREE.TorusGeometry(1.2,0.12,6,12, Math.PI), new THREE.MeshBasicMaterial({color:0x2a8a68, transparent:true, opacity:0.8}));
    arc.rotation.x=0.3; arc.position.y=0.8; g.add(arc);
    g.userData={life:0.4, maxLife:0.4};
  } else if(type==='storm'){
    for(let i=0;i<8;i++){
      const p=new THREE.Mesh(new THREE.SphereGeometry(0.15,5,4), new THREE.MeshBasicMaterial({color:0x44aaff, transparent:true, opacity:0.8}));
      p.position.set((Math.random()-0.5)*3, Math.random()*4, (Math.random()-0.5)*3);
      g.add(p);
    }
    const cloud=new THREE.Mesh(new THREE.SphereGeometry(1.5,8,6), new THREE.MeshBasicMaterial({color:0x3366aa, transparent:true, opacity:0.35}));
    cloud.position.y=3; g.add(cloud);
    g.userData={life:0.8, maxLife:0.8};
  } else if(type==='slap'){
    const hand=new THREE.Mesh(new THREE.SphereGeometry(0.5,8,6), new THREE.MeshBasicMaterial({color:0xc8a048, transparent:true, opacity:0.85}));
    hand.scale.set(1.3,0.5,1.1); hand.position.y=1.2; g.add(hand);
    g.userData={life:0.35, maxLife:0.35};
  } else if(type==='burn'){
    const fire=new THREE.Mesh(new THREE.SphereGeometry(1.3,10,8), new THREE.MeshBasicMaterial({color:0xff4400, transparent:true, opacity:0.55}));
    fire.position.y=1; g.add(fire);
    const core=new THREE.Mesh(new THREE.SphereGeometry(0.7,8,6), new THREE.MeshBasicMaterial({color:0xffcc00, transparent:true, opacity:0.7}));
    core.position.y=1; g.add(core);
    g.userData={life:0.6, maxLife:0.6};
  } else {
    g.userData={life:0.3, maxLife:0.3};
  }
  scene.add(g);
  fx.push(g);
}

function updateFX(dt){
  for(let i=fx.length-1;i>=0;i--){
    const f=fx[i];
    f.userData.life-=dt;
    const t=Math.max(0,f.userData.life/f.userData.maxLife);
    f.children.forEach(c=>{if(c.material && c.material.opacity!==undefined){c.material.opacity=t*0.9;}});
    if(f.userData.isProj && f.userData.vel){
      f.position.addScaledVector(f.userData.vel, dt);
      f.userData.vel.y-=8*dt;
      // hit player?
      if(f.position.distanceTo(cam.position)<1.6){
        if(P.iframes<=0){P.hp=Math.max(0,P.hp-14);P.iframes=0.55;updateUI();showMsg('FIRE HIT');sfx.hurt();if(P.hp<=0)playerDie('FIRE');}
        scene.remove(f);fx.splice(i,1);continue;
      }
    }
    if(f.userData.life<=0){scene.remove(f);fx.splice(i,1);}
  }
}

// Combat with real projectiles for laser / fire
function shoot(){
  if(P.cd>0||transitioning)return;
  if(P.weapon===2){
    if(P.magic<=0){showMsg('NO MAGIC');return;}
    P.magic--;P.cd=0.85;updateAmmo();sfx.thunder();
    const dir=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion);
    const origin=cam.position.clone();
    let best=null,bestD=16;
    monsters.forEach(mo=>{if(!mo.userData.alive)return;const to=new THREE.Vector3().subVectors(mo.position,origin);const proj=to.dot(dir);if(proj<1.5||proj>55)return;const closest=origin.clone().add(dir.clone().multiplyScalar(proj));const dist=closest.distanceTo(mo.position);if(dist<bestD){bestD=dist;best=mo;}});
    const target=best?best.position.clone():origin.clone().add(dir.multiplyScalar(30));target.y=0;
    const pts=[];let cur=new THREE.Vector3(target.x,30,target.z);
    for(let i=0;i<8;i++){pts.push(cur.clone());cur.x+=(Math.random()-0.5)*2.2;cur.z+=(Math.random()-0.5)*2.2;cur.y-=3.8;}
    pts.push(target.clone());
    const bolt=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xaaddff}));scene.add(bolt);
    const flash=new THREE.PointLight(0xaaccff,9,28);flash.position.copy(target);flash.position.y=2;scene.add(flash);
    beams.push({bolt,flash,life:0.4});
    if(best&&bestD<6.5){const dmg=140*(1-(best.userData.def||0));best.userData.hp-=dmg;best.userData.aggro=true;showMsg('LIGHTNING HIT!');sfx.hit();if(best.userData.hp<=0)killMonster(best);}
    else showMsg('THUNDER MISSED');
    return;
  }
  let ok=false;
  if(P.weapon===0&&P.bullets>0){P.bullets--;ok=true;P.cd=0.15;}
  else if(P.weapon===1&&P.arrows>0){P.arrows--;ok=true;P.cd=0.28;}
  if(!ok){showMsg('NO AMMO');return;}
  updateAmmo();sfx.shoot();
  const origin=cam.position.clone();const dir=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion);
  const col=P.weapon===1?0xdddddd:0xffee55,spd=P.weapon===1?62:75,dmg=P.weapon===1?68:50,sz=P.weapon===1?0.1:0.14;
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(sz,6,4),new THREE.MeshBasicMaterial({color:col}));mesh.position.copy(origin);scene.add(mesh);
  shots.push({mesh,vel:dir.multiplyScalar(spd),life:2.3,dmg});
}
function fireMonsterProjectile(mo, type){
  const origin=mo.position.clone();origin.y+=2.5;
  const target=new THREE.Vector3(P.x,P.y,P.z);
  const dir=target.clone().sub(origin).normalize();
  if(type==='laser'){
    // visible beam
    const end=origin.clone().add(dir.clone().multiplyScalar(40));
    const pts=[origin.clone(), end];
    const bolt=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xff2200}));
    scene.add(bolt);
    beams.push({bolt,flash:null,life:0.35});
    // damage if player roughly in line
    const toP=new THREE.Vector3(P.x-mo.position.x,0,P.z-mo.position.z);
    const proj=toP.dot(new THREE.Vector3(dir.x,0,dir.z).normalize());
    const closest=mo.position.clone().add(new THREE.Vector3(dir.x,0,dir.z).normalize().multiplyScalar(proj));
    if(closest.distanceTo(new THREE.Vector3(P.x,0,P.z))<3.5 && proj>0 && proj<35){
      if(P.iframes<=0){const dmg=Math.floor(P.hp*0.42);P.hp=Math.max(0,P.hp-dmg);P.iframes=0.8;updateUI();showMsg('LASER HIT');sfx.hurt();if(P.hp<=0)playerDie('LASER');}
    }
  } else if(type==='fire'){
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(0.25,6,5),new THREE.MeshBasicMaterial({color:0xff6600}));
    mesh.position.copy(origin);scene.add(mesh);
    projectiles.push({mesh,vel:dir.multiplyScalar(28),life:1.8,dmg:16,owner:'monster'});
  }
}
function killMonster(mo,credit='player'){if(credit==='player')clashPlayerKills++;
  mo.userData.alive=false;scene.remove(mo);P.kills++;
  const now=performance.now()/1000;
  killWindow.push(now);killWindow=killWindow.filter(t=>now-t<60);
  if(killWindow.length>=7){
    // earn a quota if under max and not already holding unused earned this window
    if(mythSummonsUsed + (mythReady?1:0) < maxMythSummons){
      if(!mythReady){mythReady=true;document.getElementById('mythBtn').style.display='block';showMsg('MYTH READY');}
    }
  }
  if(P.kills%5===0){P.magic++;updateAmmo();}
  updateUI();showMsg((mo.userData.type==='godzilla'?'FAZILLA':mo.userData.type.toUpperCase())+' DOWN');sfx.hit();
}
function tryMyth(){
  if(!mythReady) return;
  if(mythSummonsUsed >= maxMythSummons) {showMsg('NO MYTH LEFT');return;}
  mythReady=false;
  mythSummonsUsed++;
  document.getElementById('mythBtn').style.display='none';
  // RANDOM myth
  const r=Math.random();
  const kind = r<0.28 ? 'dragon' : r<0.6 ? 'sphinx' : 'firegiant';
  spawnMyth(kind);
  // can earn another if still under max (vs mode)
  if(mythSummonsUsed < maxMythSummons){
    // allow earning again after next 7 kills window resets conceptually
    killWindow = [];
  }
}
document.getElementById('mythBtn').onclick=tryMyth;

let nearNPC=null;
function deliverPotion(){
  if(P.potions<=0||!nearNPC)return;
  if(nearNPC.userData.hp>=100){showMsg('NPC ALREADY FULL HP');return;}
  P.potions--;nearNPC.userData.hp=Math.min(100,nearNPC.userData.hp+50);updateAmmo();showMsg('POTION +50');sfx.pick();
}
document.getElementById('deliverBtn').onclick=deliverPotion;
document.getElementById('giftBtn').onclick=()=>{
  if(P.shields<=0||!nearNPC)return;
  P.shields--;nearNPC.userData.defense=Math.min(3,(nearNPC.userData.defense||0)+1);
  nearNPC.userData.shield.visible=true;
  nearNPC.userData.shield.material.color.set([0xb87333,0xc0c0c0,0xffd700][nearNPC.userData.defense-1]);
  updateAmmo();showMsg('SHIELD DEF '+nearNPC.userData.defense);sfx.pick();
};

function showMsg(t){const el=document.getElementById('msg');el.textContent=t;el.style.opacity='1';clearTimeout(showMsg.tm);showMsg.tm=setTimeout(()=>el.style.opacity='0',1200);}
function updateUI(){document.getElementById('hpFill').style.width=P.hp+'%';document.getElementById('kills').textContent=P.kills;}
function updateAmmo(){document.getElementById('bullets').textContent=P.bullets;document.getElementById('arrows').textContent=P.arrows;document.getElementById('magic').textContent=P.magic;document.getElementById('potions').textContent=P.potions;document.getElementById('shields').textContent=P.shields;}
function updateNPCUI(alive,dead){document.getElementById('npcAlive').textContent=alive;document.getElementById('npcDead').textContent=dead;document.getElementById('npcTotal').textContent=NPC_COUNT;document.getElementById('npcFail').textContent=NPC_FAIL;}

// Minimap
const mm=document.getElementById('mm'),mmCtx=mm.getContext('2d');
const mmBig=document.getElementById('mmBig'),bigCtx=mmBig.getContext('2d');
function drawMap(ctx,S){
  ctx.fillStyle='#1a3a1a';ctx.fillRect(0,0,S,S);
  const half=MAP*0.52,sc=S/(half*2),cx=S/2,cy=S/2;
  ctx.strokeStyle='#ff3333';ctx.lineWidth=2;ctx.beginPath();
  for(let i=0;i<=48;i++){const ang=(i/48)*Math.PI*2;const sampleR=zoneBaseR*(1+Math.sin(ang*2.3+zoneTime*0.15)*0.18+Math.sin(ang*3.7-zoneTime*0.1)*0.12+Math.sin(ang*1.1+zoneTime*0.08)*0.1);const px=cx+(zoneCenter.x+Math.cos(ang)*sampleR)*sc;const py=cy+(zoneCenter.z+Math.sin(ang)*sampleR)*sc;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}
  ctx.closePath();ctx.stroke();
  ctx.fillStyle='rgba(40,130,200,0.4)';ctx.beginPath();ctx.arc(cx+lakeC.x*sc,cy+lakeC.z*sc,lakeR*sc,0,Math.PI*2);ctx.fill();
  monsters.forEach(m=>{if(!m.userData.alive)return;ctx.fillStyle='#111';ctx.beginPath();ctx.arc(cx+m.position.x*sc,cy+m.position.z*sc,S>250?5:3.5,0,Math.PI*2);ctx.fill();});
  npcs.forEach(n=>{if(!n.userData.alive)return;ctx.fillStyle=n.userData.underAttack?'#ff2030':'#fff';ctx.beginPath();ctx.arc(cx+n.position.x*sc,cy+n.position.z*sc,S>250?4.5:3,0,Math.PI*2);ctx.fill();});
  ctx.fillStyle='#0ff';ctx.beginPath();ctx.arc(cx+P.x*sc,cy+P.z*sc,S>250?6:4.5,0,Math.PI*2);ctx.fill();
  const ang=-P.yaw;ctx.strokeStyle='#0ff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx+P.x*sc,cy+P.z*sc);ctx.lineTo(cx+P.x*sc+Math.sin(ang)*12,cy+P.z*sc-Math.cos(ang)*12);ctx.stroke();
}
function drawMinimap(){drawMap(mmCtx,240);}
document.getElementById('minimap').onclick=()=>{document.getElementById('mapModal').style.display='flex';drawMap(bigCtx,360);};
document.getElementById('mapClose').onclick=()=>{document.getElementById('mapModal').style.display='none';};
document.getElementById('mapModal').onclick=e=>{if(e.target.id==='mapModal')document.getElementById('mapModal').style.display='none';};

// Level / mode management
function getCheckpoint(lv){return Math.floor((lv-1)/10)*10+1;}
function calcFailThreshold(count,lv){const pct=Math.max(0.38,0.95-(lv-1)*0.0055);return Math.max(3,Math.ceil(count*pct));}

function clearWorld(){
  monsters.forEach(m=>scene.remove(m));monsters.length=0;
  npcs.forEach(n=>scene.remove(n));npcs.length=0;
  pickups.forEach(p=>scene.remove(p));pickups.length=0;
  shots.forEach(s=>scene.remove(s.mesh));shots.length=0;
  beams.forEach(b=>{scene.remove(b.bolt);if(b.flash)scene.remove(b.flash);});beams.length=0;
  projectiles.forEach(p=>scene.remove(p.mesh));projectiles.length=0;
  fx.forEach(f=>scene.remove(f));fx.length=0;
  myths.forEach(m=>scene.remove(m));myths.length=0;
  killWindow=[];mythReady=false;mythUsed=false;
  document.getElementById('mythBtn').style.display='none';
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

function showWinScreen(){
  started=false;transitioning=false;
  document.getElementById('winScreen').style.display='flex';
}
document.getElementById('winRestart').onclick=()=>{document.getElementById('winScreen').style.display='none';started=true;startSoloLevel(1);};
document.getElementById('winQuit').onclick=()=>location.reload();

function startSoloLevel(lv){
  mode='solo'; clearWorld();
  level=lv;document.getElementById('level').textContent=level;
  document.getElementById('scoreInfo').style.display='none';
  document.getElementById('levelLabel').style.display='block';
  P.x=0;P.z=20;P.hp=100;P.bullets=22+level;P.arrows=6+Math.floor(level/2);P.magic=1+Math.floor(level/3);
  P.potions=0;P.shields=1;P.kills=0;P.outT=0;P.iframes=0;P.vy=0;P.grounded=true;P.lakeHideT=0;
  updateUI();updateAmmo();matchTime=180;zoneBaseR=100;zoneTime=0;zoneCenter.set(0,0,0);spawnTimer=3;transitioning=false;
  maxMythSummons=1; mythSummonsUsed=0;
  // carried quota from previous adjacent round only
  if(carriedQuota>0){mythReady=true;document.getElementById('mythBtn').style.display='block';showMsg('CARRIED MYTH READY');}
  else {mythReady=false;}
  carriedQuota=0; // only adjacent — consumed as pre-assign this round
  NPC_COUNT=15+Math.floor(Math.random()*3);NPC_FAIL=calcFailThreshold(NPC_COUNT,level);
  for(let i=0;i<NPC_COUNT;i++){const a=Math.random()*6.28,r=10+Math.random()*60;spawnNPC(Math.cos(a)*r,Math.sin(a)*r);}
  const mc=6+Math.min(6,Math.floor(level*0.5));
  for(let i=0;i<mc;i++){const a=Math.random()*6.28,r=55+Math.random()*50;spawnRandomMonster(Math.cos(a)*r,Math.sin(a)*r);}
  for(let i=0;i<9;i++)spawnPickup('bandage',(Math.random()-0.5)*100,(Math.random()-0.5)*100);
  for(let i=0;i<7;i++)spawnPickup('potion',(Math.random()-0.5)*90,(Math.random()-0.5)*90);
  for(let i=0;i<7;i++)spawnPickup('bullets',(Math.random()-0.5)*90,(Math.random()-0.5)*90);
  for(let i=0;i<6;i++)spawnPickup('arrows',(Math.random()-0.5)*80,(Math.random()-0.5)*80);
  for(let i=0;i<4;i++)spawnPickup(['shield_copper','shield_silver','shield_gold'][i%3],(Math.random()-0.5)*80,(Math.random()-0.5)*80);
  updateNPCUI(NPC_COUNT,0);rebuildZoneVisual();
  showMsg('LEVEL '+level+' · Fail at '+NPC_FAIL+' dead');
}

function startVsMode(){
  mode='vs'; clearWorld();
  document.getElementById('levelLabel').style.display='none';
  document.getElementById('scoreInfo').style.display='block';
  P.x=0;P.z=20;P.hp=100;P.bullets=30;P.arrows=10;P.magic=2;P.potions=0;P.shields=2;P.kills=0;
  P.outT=0;P.iframes=0;P.vy=0;P.grounded=true;P.lakeHideT=0;
  updateUI();updateAmmo();matchTime=600;zoneBaseR=90;zoneTime=0;zoneCenter.set(0,0,0);spawnTimer=2.5;transitioning=false;
  maxMythSummons=3; mythSummonsUsed=0; mythReady=false; carriedQuota=0;
  NPC_COUNT=50;NPC_FAIL=20;
  // Player terrain around origin
  for(let i=0;i<50;i++){const a=Math.random()*6.28,r=8+Math.random()*70;spawnNPC(Math.cos(a)*r,Math.sin(a)*r);}
  for(let i=0;i<14;i++){const a=Math.random()*6.28,r=40+Math.random()*55;spawnRandomMonster(Math.cos(a)*r,Math.sin(a)*r);}
  for(let i=0;i<12;i++)spawnPickup('bandage',(Math.random()-0.5)*90,(Math.random()-0.5)*90);
  for(let i=0;i<10;i++)spawnPickup('potion',(Math.random()-0.5)*80,(Math.random()-0.5)*80);
  for(let i=0;i<10;i++)spawnPickup('bullets',(Math.random()-0.5)*80,(Math.random()-0.5)*80);
  for(let i=0;i<8;i++)spawnPickup('arrows',(Math.random()-0.5)*70,(Math.random()-0.5)*70);
  for(let i=0;i<5;i++)spawnPickup(['shield_copper','shield_silver','shield_gold'][i%3],(Math.random()-0.5)*70,(Math.random()-0.5)*70);
  // AI opponents (simulated)
  AI_PLAYERS.length=0;
  const names=['Alpha','Beta','Gamma','Delta','Echo','Foxtrot'];
  for(let i=0;i<6;i++){
    AI_PLAYERS.push({id:i,name:names[i],kills:0,saved:50,dead:0,alive:true,fail:20,timeToTop:9999});
  }
  updateNPCUI(50,0);rebuildZoneVisual();
  showMsg((humanMatch?'MULTIPLAYER':'VS MACHINE')+' · 10 MIN · 50 NPCs · Fail at 20');
}

function endVsMatch(reason){
  started=false;transitioning=false;
  const playerSaved=npcs.filter(n=>n.userData.alive).length;
  const playerDead=NPC_COUNT-playerSaved;
  // Fair AI simulation (no intentional bias)
  AI_PLAYERS.forEach(ai=>{
    const progress=1-Math.max(0,matchTime)/600;
    ai.kills=Math.floor(10+progress*22+Math.random()*10);
    ai.dead=Math.floor(progress*16+Math.random()*10);
    ai.saved=Math.max(0,50-ai.dead);
    if(ai.dead>=ai.fail)ai.alive=false;
  });
  const standings=[{name:'YOU',kills:P.kills,saved:playerSaved,dead:playerDead,me:true},...AI_PLAYERS.map(a=>({name:a.name,kills:a.kills,saved:a.saved,dead:a.dead,me:false}))];
  standings.sort((a,b)=>{
    if(b.saved!==a.saved)return b.saved-a.saved;
    if(b.kills!==a.kills)return b.kills-a.kills;
    return 0;
  });
  // Full leaderboard — all 7 players shown
  let html='';
  standings.forEach((s,i)=>{
    html+=`<div class="row ${s.me?'me':''} ${i===0?'win':''}"><span>#${i+1} ${s.name}${i===0?' 🏆':''}</span><span>Saved ${s.saved} · Kills ${s.kills}</span></div>`;
  });
  document.getElementById('vsBoard').innerHTML=html;
  document.getElementById('vsTitle').textContent = standings[0].me ? 'YOU WIN!' : (reason||'MATCH OVER');
  document.getElementById('vsResult').style.display='flex';
}
document.getElementById('vsAgain').onclick=()=>{document.getElementById('vsResult').style.display='none';started=true;startVsMode();};
document.getElementById('vsQuit').onclick=()=>location.reload();

document.getElementById('goSolo').onclick=()=>{try{actx.resume();}catch(e){}document.getElementById('start').style.display='none';started=true;startSoloLevel(1);};
document.getElementById('goVs').onclick=()=>{try{actx.resume();}catch(e){}document.getElementById('start').style.display='none';started=true;startVsMode();};

// Main loop
const clock=new THREE.Clock();
function loop(){
  requestAnimationFrame(loop);
  const dt=Math.min(clock.getDelta(),0.05);
  if(!started){cam.position.set(Math.sin(clock.elapsedTime*0.07)*22,10,26);cam.lookAt(0,1,0);ren.render(scene,cam);return;}
  if(clashPaused){ren.render(scene,cam);return;}
  if(transitioning){ren.render(scene,cam);return;}

  matchTime=humanMatch?humanMatch.time():matchTime-dt;
  if(matchTime<=0){
    if(mode==='vs'){endVsMatch('TIME UP');return;}
clashRoundClear();
    // Solo level clear — pause everything
    transitioning=true;
    // carry unused myth to the NEXT adjacent round only
    if(mythReady && mythSummonsUsed===0){carriedQuota=1;}
    else {carriedQuota=0;}
    showMsg('LEVEL '+level+' CLEAR!');
    if(level>=100){setTimeout(()=>{transitioning=false;showWinScreen();},1200);return;}
    setTimeout(()=>{transitioning=false;startSoloLevel(level+1);},1400);
    return;
  }
  document.getElementById('timer').textContent=Math.floor(matchTime/60)+':'+String(Math.floor(matchTime%60)).padStart(2,'0');

  // Zone
  zoneTime+=dt;
  const maxT=mode==='vs'?600:180;
  const progress=1-Math.max(0,matchTime)/maxT;
  zoneBaseR=(mode==='vs'?90:100)-progress*(mode==='vs'?55:68);
  zoneCenter.x=Math.sin(zoneTime*0.07)*18*progress;
  zoneCenter.z=Math.cos(zoneTime*0.05)*14*progress;
  if(Math.floor(zoneTime*2)%2===0)rebuildZoneVisual();

  // Movement
  if(!isMobile){let mx=0,my=0;if(keys['KeyW']||keys['ArrowUp'])my=-1;if(keys['KeyS']||keys['ArrowDown'])my=1;if(keys['KeyA']||keys['ArrowLeft'])mx=-1;if(keys['KeyD']||keys['ArrowRight'])mx=1;move.x=mx;move.y=my;}
  let mx=move.x,my=move.y;
  if(P.autoRun&&Math.hypot(mx,my)<0.1)my=-1;
  let spd=P.inWater?4.5:8.2;if(P.dashT>0.65)spd*=1.9;P.dashT=Math.max(0,P.dashT-dt);
  const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw);
  let nx=P.x+(fx*-my+rx*mx)*spd*dt,nz=P.z+(fz*-my+rz*mx)*spd*dt;
  if(!blocked(nx,P.z,0.85))P.x=nx;if(!blocked(P.x,nz,0.85))P.z=nz;
  P.x=Math.max(-MAP/2+7,Math.min(MAP/2-7,P.x));P.z=Math.max(-MAP/2+7,Math.min(MAP/2-7,P.z));
  // In vs mode lock player near origin region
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
  pickups.forEach(p=>{if(!p.userData.alive)return;if(Math.hypot(p.position.x-P.x,p.position.z-P.z)<1.8){p.userData.alive=false;scene.remove(p);const t=p.userData.type;if(t==='bandage'){P.hp=Math.min(100,P.hp+30);showMsg('+30 HP');}if(t==='potion'){P.potions++;showMsg('POTION +1');}if(t==='bullets'){P.bullets+=8;showMsg('+8 BULLETS');}if(t==='arrows'){P.arrows+=3;showMsg('+3 ARROWS');}if(t.startsWith('shield')){P.shields++;showMsg('SHIELD +1');}updateUI();updateAmmo();sfx.pick();}});

  // NPCs
  nearNPC=null;let alive=0,dead=0;
  npcs.forEach(n=>{
    if(!n.userData.alive){dead++;return;}alive++;
    const nInLake=Math.hypot(n.position.x-lakeC.x,n.position.z-lakeC.z)<lakeR*0.9;
    if(nInLake)n.userData.lakeHideT=(n.userData.lakeHideT||0)+dt;else n.userData.lakeHideT=0;
    let nearestMo=null,nd=18;
    monsters.forEach(mo=>{if(!mo.userData.alive)return;if(nInLake&&n.userData.lakeHideT>2.5&&(mo.userData.type==='hydra'||mo.userData.type==='godzilla'))return;const d=n.position.distanceTo(mo.position);if(d<nd){nd=d;nearestMo=mo;}});
    if(!inSafe(n.position.x,n.position.z)){
      const toC=new THREE.Vector3(zoneCenter.x-n.position.x,0,zoneCenter.z-n.position.z).normalize();
      let nx=n.position.x+toC.x*3.6*dt,nz=n.position.z+toC.z*3.6*dt;
      if(!blocked(nx,n.position.z,0.6))n.position.x=nx;if(!blocked(n.position.x,nz,0.6))n.position.z=nz;
      n.position.y=getH(n.position.x,n.position.z);n.rotation.y=Math.atan2(toC.x,toC.z);
      n.userData.outT=(n.userData.outT||0)+dt;
      if(n.userData.outT>=20){n.userData.hp-=5;n.userData.outT=0;if(n.userData.hp<=0){n.userData.alive=false;scene.remove(n);showMsg('NPC ZONE DEATH');}}
    }else{
      n.userData.outT=0;
      if(nearestMo){n.userData.underAttack=true;const away=new THREE.Vector3(n.position.x-nearestMo.position.x,0,n.position.z-nearestMo.position.z).normalize();let nx=n.position.x+away.x*4.2*dt,nz=n.position.z+away.z*4.2*dt;if(!blocked(nx,n.position.z,0.6))n.position.x=nx;if(!blocked(n.position.x,nz,0.6))n.position.z=nz;n.position.y=getH(n.position.x,n.position.z);n.rotation.y=Math.atan2(away.x,away.z);}
      else{n.userData.underAttack=false;n.userData.dir+=(Math.random()-0.5)*0.05;let nx=n.position.x+Math.sin(n.userData.dir)*1.4*dt,nz=n.position.z+Math.cos(n.userData.dir)*1.4*dt;if(!blocked(nx,n.position.z,0.6))n.position.x=nx;if(!blocked(n.position.x,nz,0.6))n.position.z=nz;n.position.y=getH(n.position.x,n.position.z);n.rotation.y=n.userData.dir;}
    }
    // HP bars only when close
    const close=Math.hypot(n.position.x-P.x,n.position.z-P.z)<8;
    n.userData.barFill.visible=close;n.userData.barBg.visible=close;
    if(close){const pct=n.userData.hp/100;n.userData.barFill.scale.x=Math.max(0.05,pct);n.userData.barFill.position.x=-(1-pct)*0.27;n.userData.barFill.material.color.set(pct>0.5?0x33cc55:pct>0.25?0xcccc33:0xcc3333);n.userData.barFill.lookAt(cam.position);n.userData.barBg.lookAt(cam.position);}
    if(Math.hypot(n.position.x-P.x,n.position.z-P.z)<3.4)nearNPC=n;
  });
  dead=NPC_COUNT-alive;updateNPCUI(alive,dead);
  if(mode==='vs'){document.getElementById('saved').textContent=alive;if(!humanMatch)document.getElementById('rank').textContent='—';}
  document.getElementById('deliverBtn').style.display=(nearNPC&&P.potions>0)?'block':'none';
  document.getElementById('giftBtn').style.display=(nearNPC&&P.shields>0)?'block':'none';
  if(dead>=NPC_FAIL)playerDie('TOO MANY NPC DEAD');

  // Spawn
  spawnTimer-=dt;
  const am=monsters.filter(m=>m.userData.alive).length;
  const maxM=mode==='vs'?16:7+Math.min(6,Math.floor(level*0.5));
  if(spawnTimer<=0&&am<maxM){spawnTimer=(mode==='vs'?3.5:4.5)+Math.random()*3;const a=Math.random()*6.28,r=zoneBaseR*0.55+25;spawnRandomMonster(zoneCenter.x+Math.cos(a)*r,zoneCenter.z+Math.sin(a)*r);}

  // Monsters
  monsters.forEach(mo=>{
    if(!mo.userData.alive)return;
    const ud=mo.userData;ud.t+=dt;ud.isAttacking=false;if(ud.animT>0)ud.animT-=dt;
    if(ud.barFill){const pct=Math.max(0.05,ud.hp/ud.maxHp);ud.barFill.scale.x=pct;ud.barFill.position.x=-(1-pct)*0.52;ud.barFill.lookAt(cam.position);if(ud.barBg)ud.barBg.lookAt(cam.position);}
    if(ud.heads){ud.heads.forEach((hg,i)=>{const ang=hg.userData.ang+Math.sin(ud.t*0.3+i)*0.1;const lunge=ud.animT>0?Math.sin((1-ud.animT)*Math.PI)*1.05:0;hg.position.set(Math.cos(ang)*1.05,3.1+Math.sin(ud.t+hg.userData.phase)*0.12+lunge*0.4,Math.sin(ang)*1.05+lunge*0.75);hg.lookAt(P.x,P.y,P.z);});}
    if(ud.wings){ud.wings[0].rotation.z=Math.sin(ud.t*3.3)*0.3;ud.wings[1].rotation.z=-Math.sin(ud.t*3.3)*0.3;}
    if(ud.canFly)mo.position.y=getH(mo.position.x,mo.position.z)+1.25+Math.sin(ud.t*2.3)*0.2;else mo.position.y=getH(mo.position.x,mo.position.z);
    if(ud.claws&&ud.animT>0){ud.claws[0].rotation.x=-0.5-Math.sin(ud.animT*8)*0.9;ud.claws[1].rotation.x=-0.5-Math.sin(ud.animT*8)*0.9;}
    if(ud.hammer&&ud.animT>0){ud.hammer.position.y=2.25+Math.sin(ud.animT*10)*0.6;ud.handle.rotation.z=-0.45-Math.sin(ud.animT*10)*0.7;}
    if(ud.laserPoint)ud.laserPoint.visible=ud.animT>0.15;
    if(ud.mouth)ud.mouth.visible=ud.animT>0.05;
    if(ud.tail&&ud.animT>0)ud.tail.rotation.y=Math.sin(ud.animT*9)*0.7;

    let tx=P.x,tz=P.z,tip=true;
    const pDist=Math.hypot(mo.position.x-P.x,mo.position.z-P.z);
    const playerHidden=P.inWater&&P.lakeHideT>2.5&&(ud.type==='hydra'||ud.type==='godzilla');
    let bestOut=null,bdOut=40,bestAny=null,bdAny=28;
    npcs.forEach(n=>{if(!n.userData.alive)return;const nInLake=Math.hypot(n.position.x-lakeC.x,n.position.z-lakeC.z)<lakeR*0.9;if(nInLake&&n.userData.lakeHideT>2.5&&(ud.type==='hydra'||ud.type==='godzilla'))return;const d=n.position.distanceTo(mo.position);if(!inSafe(n.position.x,n.position.z)&&d<bdOut){bdOut=d;bestOut=n;}if(d<bdAny){bdAny=d;bestAny=n;}});
    if(bestOut){tx=bestOut.position.x;tz=bestOut.position.z;tip=false;}
    else if(playerHidden||(!ud.aggro&&pDist>22)){if(bestAny){tx=bestAny.position.x;tz=bestAny.position.z;tip=false;}else if(playerHidden){tx=mo.position.x+Math.sin(ud.t)*2;tz=mo.position.z+Math.cos(ud.t)*2;tip=false;}}
    const dx=tx-mo.position.x,dz=tz-mo.position.z,dist=Math.hypot(dx,dz);
    const minD=tip?3.2:1.7;const lm=0.78+Math.min(0.4,(mode==='vs'?8:level)*0.03);
    if(dist>minD){const sp=ud.speed*lm*(ud.aggro?1.2:0.95);let nx=mo.position.x+(dx/dist)*sp*dt,nz=mo.position.z+(dz/dist)*sp*dt;if(!blocked(nx,mo.position.z,0.95))mo.position.x=nx;if(!blocked(mo.position.x,nz,0.95))mo.position.z=nz;mo.rotation.y=Math.atan2(dx,dz);}
    monsters.forEach(o=>{if(o===mo||!o.userData.alive)return;const d=mo.position.distanceTo(o.position);if(d<2.6&&d>0.01){const push=new THREE.Vector3().subVectors(mo.position,o.position).normalize();mo.position.x+=push.x*1.8*dt;mo.position.z+=push.z*1.8*dt;}});

    ud.attackCD-=dt;
    if(ud.attackCD<=0&&dist<5.5){
      ud.attackCD=2.1+Math.random()*0.9;
      ud.isAttacking=true;sound(ud.type,Math.hypot(mo.position.x-P.x,mo.position.z-P.z));
      ud.animT=0.65;
      const atkPos = mo.position.clone(); atkPos.y += 1.2;
      const toTarget = new THREE.Vector3(tx - mo.position.x, 0, tz - mo.position.z).normalize();

      // ===== VISUAL ATTACK BY TYPE =====
      if(ud.type==='lion'){
        // Claw swipe
        spawnFX('claw', atkPos);
        if(ud.claws){ud.claws.forEach(c=>{c.rotation.x=-1.4;});}
      } else if(ud.type==='cyclops'){
        // Hammer slam
        spawnFX('hammerImpact', mo.position.clone());
        if(ud.hammer){ud.hammer.position.y=3.2;}
      } else if(ud.type==='chimera'){
        // Fire spit
        const dir = tip ? new THREE.Vector3(P.x-mo.position.x, P.y-mo.position.y, P.z-mo.position.z).normalize()
                        : toTarget.clone();
        spawnFX('fireSpit', atkPos.clone().add(new THREE.Vector3(0,0.5,0)), {dir});
        if(ud.mouth) ud.mouth.visible=true;
      } else if(ud.type==='godzilla'){
        // Alternate laser / tail
        if(Math.random()<0.55){
          const dir = tip ? new THREE.Vector3(P.x-mo.position.x, 0.2, P.z-mo.position.z).normalize()
                          : toTarget.clone();
          spawnFX('laserBeam', atkPos.clone().add(new THREE.Vector3(0,1.5,0.8)), {dir});
          if(ud.laserPoint) ud.laserPoint.visible=true;
        } else {
          spawnFX('tailSwipe', mo.position.clone());
          if(ud.tail) ud.tail.rotation.y = 1.2;
        }
      } else if(ud.type==='hydra'){
        // Bite lunge — heads already animate via animT
        spawnFX('bite', atkPos.clone().add(toTarget.clone().multiplyScalar(1.2)));
      }

      // Damage application
      if(tip && !playerHidden){
        if(P.iframes<=0){
          let dmg = ud.dmg || 12;
          if(ud.atk==='laser' && ud.type==='godzilla') dmg = Math.floor(P.hp * 0.38);
          dmg = Math.floor(dmg * (0.7 + Math.min(0.35, (mode==='vs'?6:level)*0.025)));
          P.hp = Math.max(0, P.hp - dmg);
          P.iframes = 0.7;
          updateUI();
          showMsg((ud.type==='godzilla'?'FAZILLA':ud.type.toUpperCase()) + ' ' + ud.atk.toUpperCase());
          sfx.hurt();
          if(P.hp<=0) playerDie('YOU DIED');
        }
      } else if(!tip){
        npcs.forEach(n=>{
          if(!n.userData.alive || n.position.distanceTo(mo.position)>5.8) return;
          let dmg = (ud.dmg||14) * 1.1;
          if(ud.atk==='laser') dmg = Math.floor(n.userData.hp * 0.38);
          const def = 1 - 0.18*(n.userData.defense||0);
          n.userData.hp -= Math.floor(dmg * def);
          n.userData.underAttack = true;
          if(n.userData.hp<=0){n.userData.alive=false;scene.remove(n);showMsg('NPC DIED');}
        });
      }
    }
  });

  // Myths
  myths.forEach((my,i)=>{my.userData.life-=dt;my.userData.t+=dt;if(my.userData.life<=0){scene.remove(my);myths.splice(i,1);return;}if(my.userData.wings){my.userData.wings[0].rotation.z=Math.sin(my.userData.t*4)*0.35;my.userData.wings[1].rotation.z=-Math.sin(my.userData.t*4)*0.35;}let best=null,bd=55;monsters.forEach(mo=>{if(mo.userData.alive){const d=my.position.distanceTo(mo.position);if(d<bd){bd=d;best=mo;}}});if(best){
      const dx=best.position.x-my.position.x,dz=best.position.z-my.position.z,d=Math.hypot(dx,dz)||1;
      my.position.x+=(dx/d)*9.5*dt; my.position.z+=(dz/d)*9.5*dt;
      if(my.userData.kind==='dragon') my.position.y=3.8+Math.sin(my.userData.t*2.5)*0.55;
      else my.position.y=getH(my.position.x,my.position.z);
      // Attack visuals every ~0.8s when close
      if(d<5.5 && (!my.userData.lastFx || my.userData.t - my.userData.lastFx > 0.75)){
        my.userData.lastFx = my.userData.t;
        const fp = my.position.clone();
        if(my.userData.kind==='dragon') spawnFX('storm', fp);
        else if(my.userData.kind==='sphinx') spawnFX('slap', best.position.clone());
        else spawnFX('burn', best.position.clone());
      }
      if(d<4.2){best.userData.hp-=my.userData.atk*dt;if(best.userData.hp<=0)killMonster(best,'helper');}
    }});

  // Threat
  {let near=false,atk=false;monsters.forEach(mo=>{if(!mo.userData.alive)return;const d=Math.hypot(mo.position.x-P.x,mo.position.z-P.z);if(d<19){near=true;if(mo.userData.isAttacking)atk=true;}});const icon=document.getElementById('threatIcon');if(near){icon.style.opacity='1';icon.textContent=atk?'⚔':'👣';}else icon.style.opacity='0';}

  // Projectiles
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.life-=dt;s.mesh.position.addScaledVector(s.vel,dt);s.vel.y-=8*dt;for(const mo of monsters){if(!mo.userData.alive)continue;const hr=mo.userData.type==='godzilla'?3.7:2.8;if(s.mesh.position.distanceTo(mo.position)<hr){const finalDmg=s.dmg*(1-(mo.userData.def||0));mo.userData.hp-=finalDmg;mo.userData.aggro=true;showMsg('HIT '+Math.max(0,Math.floor(mo.userData.hp)));sfx.hit();if(mo.userData.hp<=0)killMonster(mo,s.credit||'player');scene.remove(s.mesh);shots.splice(i,1);break;}}if(s.life<=0){scene.remove(s.mesh);shots.splice(i,1);}}
  for(let i=beams.length-1;i>=0;i--){const l=beams[i];l.life-=dt;if(l.flash)l.flash.intensity=Math.max(0,l.life*16);if(l.life<=0){scene.remove(l.bolt);if(l.flash)scene.remove(l.flash);beams.splice(i,1);}}
  for(let i=projectiles.length-1;i>=0;i--){
    const p=projectiles[i];p.life-=dt;p.mesh.position.addScaledVector(p.vel,dt);p.vel.y-=6*dt;
    if(p.owner==='monster'&&p.mesh.position.distanceTo(cam.position)<1.8){if(P.iframes<=0){P.hp=Math.max(0,P.hp-p.dmg);P.iframes=0.6;updateUI();showMsg('FIRE HIT');sfx.hurt();if(P.hp<=0)playerDie('FIRE');}scene.remove(p.mesh);projectiles.splice(i,1);continue;}
    if(p.life<=0){scene.remove(p.mesh);projectiles.splice(i,1);}
  }

  // Vs AI tick (background scores)
  if(mode==='vs'&&Math.floor(clock.elapsedTime*2)%5===0){
    AI_PLAYERS.forEach(ai=>{if(!ai.alive)return;if(Math.random()<0.3)ai.kills++;if(Math.random()<0.15){ai.dead++;ai.saved=Math.max(0,50-ai.dead);if(ai.dead>=ai.fail)ai.alive=false;}});
  }

  updateFX(dt);
drawMinimap();ren.render(scene,cam);
}
loop();
window.addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setSize(innerWidth,innerHeight);});

const CLASH_SETTING="greece";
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
