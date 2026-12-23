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
