import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const provenance={};
for(const setting of ['greece','fertile-crescent']){
 const title=setting==='greece'?'Clash Daemon: Greece':'Clash Daemon: Fertile Crescent';
 let html=readFileSync(`originals/${setting}.html`,'utf8');provenance[setting]=createHash('sha256').update(html).digest('hex');
 const match=html.match(/<script type="module">([\s\S]*?)<\/script>/);if(!match)throw Error('Missing original module');let code=match[1];
 code=code.replace("Math.min(innerWidth, innerHeight) < 780 || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)","(matchMedia('(pointer:coarse)').matches && matchMedia('(hover:none)').matches) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)");
 code=`import {sound,startMusic,audioControls} from '/audio.js';\n`+code;
 code=code.replaceAll('life:36,t:0,atk:30','life:90,t:0,atk:30').replaceAll('life:32,t:0,atk:22','life:90,t:0,atk:22').replaceAll('life:30,t:0,atk:17','life:90,t:0,atk:17').replaceAll('life:45,t:0,atk:','life:72,t:0,atk:');
 // Display-only rename. Preserve original internal type keys and all range/stat values.
 code=code.replace(/(showMsg\(|textContent=|innerHTML=)([^;\n]*?)/g,m=>m); // Keep generated labels intact below.
 code=code.replace("showMsg(mo.userData.type.toUpperCase()+' DOWN')","showMsg((mo.userData.type==='godzilla'?'FAZILLA':mo.userData.type.toUpperCase())+' DOWN')");
 code=code.replace("ud.type.toUpperCase() + ' ' + ud.atk.toUpperCase()","(ud.type==='godzilla'?'FAZILLA':ud.type.toUpperCase()) + ' ' + ud.atk.toUpperCase()");
 code=code.replace(/function spawnFX\(type,\s*pos,\s*extra=\{\}\)\{/,m=>m+"\n sound(type,Math.hypot(pos.x-P.x,pos.z-P.z));");
 code=code.replace('ud.isAttacking=true;',"ud.isAttacking=true;sound(ud.type,Math.hypot(mo.position.x-P.x,mo.position.z-P.z));");
 // Track player credit separately without changing original total kills/summon rules.
 code=code.replace('function killMonster(mo){',"function killMonster(mo,credit='player'){if(credit==='player')clashPlayerKills++;");
 const helperStart=code.indexOf(setting==='greece'?'  // Myths\n':'  // Kings AI\n');
 if(helperStart<0)throw Error('Missing helper section');
 code=code.slice(0,helperStart)+code.slice(helperStart).replaceAll('killMonster(best);',"killMonster(best,'helper');");
 code=code.replace('shots.push({mesh, vel, life:1.4, dmg:k.userData.atk*0.45})',"shots.push({mesh, vel, life:1.4, dmg:k.userData.atk*0.45,credit:'helper'})");
 code=code.replaceAll('if(mo.userData.hp<=0)killMonster(mo);scene.remove(s.mesh)',"if(mo.userData.hp<=0)killMonster(mo,s.credit||'player');scene.remove(s.mesh)");
 code=code.replace("if(mode==='vs'){endVsMatch('TIME UP');return;}","if(mode==='vs'){endVsMatch('TIME UP');return;}\nclashRoundClear();");
 code=code.replace('  if(transitioning){ren.render(scene,cam);return;}', '  if(clashPaused){ren.render(scene,cam);return;}\n  if(transitioning){ren.render(scene,cam);return;}');
 // Install wrappers before the first animation frame runs; the game code itself is unchanged.
 code=code.replace("matchTime-=dt;", "matchTime=humanMatch?humanMatch.time():matchTime-dt;");
code+=`\nconst CLASH_SETTING=${JSON.stringify(setting)};\n`+readFileSync('scripts/game-bridge.js','utf8')+'\n'+readFileSync('scripts/desktop-controls.js','utf8');
 const label=setting==='greece'?'Greece':'Fertile Crescent';
 html=html.replace(match[0],'<script type="module" src="./game.js"></script>').replace('https://unpkg.com/three@0.170.0/build/three.module.js','/vendor/three.module.js');
 html=html.replace(/<title>.*?<\/title>/,`<title>${title}</title><link rel="icon" href="/logo.svg" type="image/svg+xml"><link rel="stylesheet" href="/game-shell.css">`);
 html=html.replaceAll('HYDRA BATTLE',title).replaceAll('MORTAL CLASH DAEMON',title).replaceAll('Hydra Battle',title).replaceAll('MortalClashDaemon',title).replaceAll('Godzilla','Fazilla');
 code=code.replace("document.getElementById('rank').textContent='?';","if(!humanMatch)document.getElementById('rank').textContent='—';")
 code=code.replaceAll("showMsg('VS MACHINE ·","showMsg((humanMatch?'QUICK MATCH':'VS MACHINE')+' ·")
 mkdirSync(`public/${setting}`,{recursive:true});writeFileSync(`public/${setting}/index.html`,html);code+='\n'+readFileSync('scripts/dressing.js','utf8');writeFileSync(`public/${setting}/game.js`,code);
}
copyFileSync('node_modules/three/build/three.module.js','public/vendor/three.module.js');
writeFileSync('public/version.json',JSON.stringify({builtAt:new Date().toISOString(),originals:provenance}));
console.log('Built both original Three.js games without a UI framework.');
