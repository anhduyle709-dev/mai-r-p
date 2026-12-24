import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
const SUPABASE_URL='https://wimlevyfzekncfanvyry.supabase.co',SUPABASE_ANON_KEY='sb_publishable_ImF4RDIz7bDL8UD9rkJ1PQ_8avzSfaH';
const $=s=>document.querySelector(s);
let mode='1v1',room='FPS01',myId=crypto.randomUUID(),channel=null,ready=false,players={},team=0,started=false;
let hp=100,ammo=12,reserve=48,kills=0,reloading=false,fireAt=0,move={w:false,a:false,s:false,d:false},yaw=0,pitch=0,bot={pos:new THREE.Vector3(0,1,0),hp:100,alive:true,nextShot:0,respawn:0};
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bb5c2);scene.fog=new THREE.Fog(0x9bb5c2,28,95);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.08,180);camera.position.set(0,1.7,10);
const renderer=new THREE.WebGLRenderer({canvas:$('#arenaCanvas'),antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);
scene.add(new THREE.HemisphereLight(0xd8edff,0x46505b,2));const sun=new THREE.DirectionalLight(0xffe3bd,2.1);sun.position.set(-12,24,10);scene.add(sun);
const mat=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const obstacles=[];
function box(w,h,d,c,x,y,z,metal=0,collide=true){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,.62,metal));o.position.set(x,y,z);scene.add(o);if(collide)obstacles.push({x,z,w,d,h,mesh:o});return o;}
const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),mat(0x596b65));floor.rotation.x=-Math.PI/2;floor.position.y=0;scene.add(floor);
// Grid-marked urban training yard, matching the supplied FPS arena reference.
const grid=new THREE.GridHelper(96,48,0x9aa69f,0x7a8882);grid.position.y=.012;scene.add(grid);
const wallMat=mat(0x45565b);
for(let x of [-44,44])box(2,8,88,0x35434a,x,4,0);
for(let z of [-44,44])box(88,8,2,0x35434a,0,4,z);
function cover(x,z,w=4,d=2,h=2.2,color=0x6f7772){box(w,h,d,color,x,h/2,z);box(w+.12,.12,d+.12,0x8c9690,x,h+.06,z);}
function building(x,z,w,d,h=7,color=0xc3c5bd){box(w,h,d,color,x,h/2,z);box(w+.12,.22,d+.12,0x858d88,x,h,z);}
// Large outer buildings and smaller structures frame the combat lanes.
building(-30,-29,20,13,8,0xbbbeb6);building(28,-30,22,14,9,0xd0d0c7);
building(-31,29,18,12,7,0xaaaFA8);building(31,29,20,12,8,0xc4c6bf);
// Concrete barricades, stacked crates, containers and a central low wall.
cover(-17,-16,5,3,2.8,0x3d4848);cover(-17,-10,5,2,2.2,0x59645e);
cover(17,-16,5,3,2.8,0x66716b);cover(17,-10,5,2,2.2,0x46534f);
cover(-18,15,7,3,2.5,0x737a72);cover(18,15,7,3,2.5,0x777e77);
cover(-6,-23,4,3,2.4,0x596b58);cover(7,-23,4,3,2.4,0x596b58);
cover(-7,23,4,3,2.3,0x777b72);cover(7,23,4,3,2.3,0x777b72);
cover(0,-8,8,2,1.4,0x777f79);cover(0,9,8,2,1.4,0x777f79);
for(let x of [-27,27])for(let z of [-5,5]){cover(x,z,3,3,2.6,0x68736c);}
for(let x of [-10,10])for(let z of [-2,2]){const crate=box(1.7,1.7,1.7,0x8b7658,x,.85,z);crate.material=mat(0x8b7658,.9,0);}
const laneLine=mat(0xc5c8b5,.9,0);for(let x of [-36,36]){const line=new THREE.Mesh(new THREE.BoxGeometry(.12,.018,62),laneLine);line.position.set(x,.025,0);scene.add(line);}
const weapon=new THREE.Group();camera.add(weapon);scene.add(camera);
const gunMat=mat(0x222b30,.3,.72),poly=mat(0x252c2f,.72,.05),tan=mat(0xc6a45f,.72,.08),rubber=mat(0x171d20,.9),metal=mat(0x78838a,.28,.78),skin=mat(0xb98260,.82),sleeve=mat(0x263a43,.9);
function part(parent,w,h,d,material,x,y,z,rx=0,ry=0,rz=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);parent.add(o);return o;}
function cyl(parent,rt,rb,len,material,x,y,z){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,len,12),material);o.rotation.x=Math.PI/2;o.position.set(x,y,z);parent.add(o);return o;}
// Fictional compact carbine silhouette with receiver, handguard, stock and optic.
part(weapon,.24,.24,.64,gunMat,.34,-.25,-.61);
part(weapon,.29,.19,.48,tan,.34,-.25,-.91);
part(weapon,.18,.17,.55,poly,.34,-.24,-1.27);
part(weapon,.16,.13,.28,metal,.34,-.24,-1.56);
part(weapon,.28,.1,.34,poly,.34,-.16,-.46);
part(weapon,.22,.22,.38,poly,.34,-.26,-.26);
part(weapon,.2,.38,.23,rubber,.34,-.52,-.43,-.2);
part(weapon,.18,.38,.14,poly,.34,-.57,-.78,-.12);
part(weapon,.13,.2,.12,metal,.34,-.1,-.62);
part(weapon,.1,.055,.16,poly,.34,-.08,-.98);
part(weapon,.07,.08,.14,metal,.34,-.08,-1.45);
part(weapon,.12,.11,.12,gunMat,.34,-.25,-1.73);
const optic=new THREE.Group();optic.position.set(.34,-.07,-.72);weapon.add(optic);
part(optic,.22,.12,.23,rubber,0,.04,0);
const lens=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.025,20),new THREE.MeshBasicMaterial({color:0x68c6d4,transparent:true,opacity:.7}));lens.rotation.x=Math.PI/2;lens.position.set(0,.06,-.01);optic.add(lens);
part(weapon,.2,.16,.52,sleeve,.28,-.53,-.14,.18,0,.06);
const forearm=part(weapon,.24,.24,.54,skin,.29,-.55,.08,.45,0,.1);
const palm=part(weapon,.22,.15,.27,skin,.34,-.43,-.36,-.22);
for(let i=0;i<4;i++)part(weapon,.045,.07,.22,skin,.255+i*.055,-.47,-.48,-.18);
part(weapon,.07,.07,.19,skin,.45,-.39,-.43,-.35,0,.35);
// Support hand under the front handguard.
const supportSleeve=part(weapon,.22,.2,.4,sleeve,.02,-.61,-.88,-.5,0,-.18);
const supportPalm=part(weapon,.2,.13,.24,skin,.04,-.5,-1.05,-.2);
for(let i=0;i<4;i++)part(weapon,.04,.055,.18,skin,-.04+i*.05,-.52,-1.12,-.2);
const mag=part(weapon,.16,.38,.22,gunMat,.34,-.52,-.79,-.18);
const magBase=part(weapon,.17,.045,.23,metal,.34,-.71,-.82,-.18);
const flash=new THREE.PointLight(0xffb65c,0,7);flash.position.set(.34,-.22,-1.8);weapon.add(flash);
weapon.position.set(0,0,0);weapon.rotation.set(0,0,0);
let recoil=0,reloadProgress=0,reloadTimer=0,flashTimer=0;
const casings=[];
function ejectCasing(){const m=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.09,8),metal);m.rotation.z=Math.PI/2;m.position.copy(camera.position).add(new THREE.Vector3(.48,-.34,-.72).applyEuler(camera.rotation));scene.add(m);casings.push({m,v:new THREE.Vector3(1.8+Math.random(),1.8+Math.random(),-.4+Math.random()).applyEuler(camera.rotation),life:1.25});}
const enemies=new Map(),remote=new Map(),raycaster=new THREE.Raycaster(),clock=new THREE.Clock(),particles=[];const coverMeshes=obstacles.map(o=>o.mesh);
function makeEnemy(color=0xd85b52){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.75,4,8),mat(color));body.position.y=1.05;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,10),mat(0xd5ad8d));head.position.y=1.78;g.add(head);const visor=new THREE.Mesh(new THREE.BoxGeometry(.34,.1,.08),mat(0x263d4b,.2,.4));visor.position.set(0,1.82,.24);g.add(visor);scene.add(g);return g;}
function addParticle(pos,color=0xffb55d){const m=new THREE.Mesh(new THREE.SphereGeometry(.045,6,5),new THREE.MeshBasicMaterial({color,transparent:true}));m.position.copy(pos);scene.add(m);particles.push({m,t:.28,v:new THREE.Vector3((Math.random()-.5)*3,Math.random()*2,(Math.random()-.5)*3)});}
function audio(kind){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio.ctx=audio.ctx||new AC();const c=audio.ctx;if(c.state==='suspended')c.resume();let now=c.currentTime;const osc=c.createOscillator(),gain=c.createGain(),filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=kind==='shot'?1200:650;osc.type=kind==='shot'?'sawtooth':'triangle';osc.frequency.setValueAtTime(kind==='shot'?155:kind==='reload'?430:100,now);osc.frequency.exponentialRampToValueAtTime(kind==='shot'?48:kind==='reload'?210:55,now+.13);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(kind==='shot'?.2:.09,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+(kind==='shot'?.18:.24));osc.connect(filter);filter.connect(gain);gain.connect(c.destination);osc.start(now);osc.stop(now+.25);}catch(e){}}
addEventListener('pointerdown',()=>{if(audio.ctx?.state==='suspended')audio.ctx.resume();},{once:true});
function refreshHud(){$('#hpText').textContent=hp;$('#hpFill').style.width=hp+'%';$('#ammoText').textContent=reloading?'ĐANG NẠP':ammo+' / '+reserve;$('#killText').textContent='HẠ GỤC '+kills;$('#teamText').textContent=mode.toUpperCase()+' · '+(team===0?'XANH':'ĐỎ');}
function spawnEnemy(id,color){const model=makeEnemy(color);const obj={id,model,hp:100,team:team===0?1:0,pos:new THREE.Vector3(0,0,-12),last:0};enemies.set(id,obj);return obj;}
function weaponKick(){recoil=1;flashTimer=.065;flash.intensity=7;ejectCasing();for(let i=0;i<7;i++)addParticle(camera.position.clone().add(new THREE.Vector3(.34,-.22,-1.85).applyEuler(camera.rotation)),0xffc16b);}
function shoot(){if(!started||reloading||performance.now()<fireAt)return;if(ammo<=0){audio('empty');return;}ammo--;fireAt=performance.now()+260;weaponKick();audio('shot');raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
 const targets=[...remote.entries()].filter(([id,o])=>o.team!==team).map(([id,o])=>({id,model:o.model}));
 if(mode==='1vBot'&&bot.alive&&bot.model)targets.push({id:'BOT',model:bot.model});
 const hits=raycaster.intersectObjects(targets.map(t=>t.model),true);const coverHits=raycaster.intersectObjects(coverMeshes,false);const clearHit=hits.length&&(!coverHits.length||hits[0].distance<coverHits[0].distance);
 if(clearHit){let root=hits[0].object;while(root.parent&&!targets.some(t=>t.model===root))root=root.parent;const target=targets.find(t=>t.model===root);if(target){for(let j=0;j<5;j++)addParticle(hits[0].point,0xffdc9a);if(target.id==='BOT'){bot.hp=Math.max(0,bot.hp-34);if(bot.hp<=0){bot.alive=false;bot.respawn=performance.now()+3000;kills++;if(bot.model)bot.model.visible=false;}}else if(channel&&ready){channel.send({type:'broadcast',event:'fps-hit',payload:{target:target.id,damage:34,source:myId}});}}}
 if(channel&&ready)channel.send({type:'broadcast',event:'fps-shot',payload:{id:myId,pos:camera.position.toArray(),yaw,pitch}});refreshHud();}
function reload(){if(!started||reloading||ammo===12||reserve<=0)return;reloading=true;reloadProgress=0;reloadTimer=performance.now();audio('reload');}
function sendState(){if(channel&&ready)channel.send({type:'broadcast',event:'fps-state',payload:{id:myId,team,pos:camera.position.toArray(),yaw,pitch,hp}});}
function connect(){const sb=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);channel=sb.channel('fps-'+room,{config:{presence:{key:myId},broadcast:{self:false}}});channel.on('presence',{event:'sync'},async()=>{const all=Object.values(channel.presenceState()).flat().sort((a,b)=>(a.joinedAt||0)-(b.joinedAt||0));const idx=all.findIndex(p=>p.id===myId);team=idx%2;camera.position.set(team===0?-32:32,1.7,0);yaw=team===0?-Math.PI/2:Math.PI/2;camera.rotation.set(pitch,yaw,0,'YXZ');$('#teamText').textContent=team===0?'ĐỘI XANH':'ĐỘI ĐỎ';});channel.on('broadcast',{event:'fps-state'},({payload:p})=>{if(!p||p.id===myId)return;let o=remote.get(p.id);if(!o){o=makeEnemy(p.team===team?0x52b8e8:0xe56a5c);remote.set(p.id,o);}o.position.set(p.pos[0],0,p.pos[2]);o.rotation.y=p.yaw;o.team=p.team;});channel.on('broadcast',{event:'fps-hit'},({payload:p})=>{if(p?.target===myId){hp=Math.max(0,hp-p.damage);audio('hit');if(hp<=0){hp=100;camera.position.set(team===0?-32:32,1.7,0);}refreshHud();}});channel.on('broadcast',{event:'fps-shot'},({payload:p})=>{if(p?.id!==myId){for(let i=0;i<3;i++)addParticle(new THREE.Vector3(...p.pos),0xffd08a);}});channel.subscribe(async status=>{if(status==='SUBSCRIBED'){ready=true;await channel.track({id:myId,name:$('#playerName').value,joinedAt:Date.now()});$('#connection').textContent='ĐÃ KẾT NỐI';}});}
function start(){mode=$('#modeSelect').value;room=($('#roomCode').value||'FPS01').toUpperCase();started=true;$('#menu').classList.add('hidden');$('#game').classList.remove('hidden');camera.position.set(-32,1.7,0);yaw=-Math.PI/2;camera.rotation.set(pitch,yaw,0,'YXZ');if(mode!=='1vBot')connect();else{team=0;bot.pos.set(8,0,0);bot.hp=100;bot.alive=true;}refreshHud();renderer.domElement.requestPointerLock?.();}
$('#startBtn').onclick=start;$('#fireBtn').addEventListener('pointerdown',e=>{e.preventDefault();shoot();});$('#reloadBtn').onclick=reload;$('#exitBtn').onclick=()=>{started=false;document.exitPointerLock?.();$('#game').classList.add('hidden');$('#menu').classList.remove('hidden');};
$('#modeSelect').onchange=()=>{};$('#roomCode').oninput=e=>room=e.target.value;
document.addEventListener('keydown',e=>{if(e.code==='KeyW')move.w=true;if(e.code==='KeyA')move.a=true;if(e.code==='KeyS')move.s=true;if(e.code==='KeyD')move.d=true;if(e.code==='KeyR')reload();if(e.code==='Space'){e.preventDefault();shoot();}});
document.addEventListener('keyup',e=>{if(e.code==='KeyW')move.w=false;if(e.code==='KeyA')move.a=false;if(e.code==='KeyS')move.s=false;if(e.code==='KeyD')move.d=false;});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0022;pitch=Math.max(-1.15,Math.min(1.15,pitch-e.movementY*.0022));camera.rotation.set(pitch,yaw,0,'YXZ');}});
renderer.domElement.addEventListener('click',()=>{if(started&&document.pointerLockElement!==renderer.domElement)renderer.domElement.requestPointerLock?.();});document.addEventListener('mousedown',e=>{if(started&&document.pointerLockElement===renderer.domElement&&e.button===0)shoot();});
function updateBot(dt,now){if(mode!=='1vBot')return;if(!bot.alive){if(now>bot.respawn){bot.alive=true;bot.hp=100;bot.pos.set(0,1,Math.random()*12-6);}return;}const target=camera.position,dir=new THREE.Vector3(target.x-bot.pos.x,0,target.z-bot.pos.z),dist=dir.length();if(dist>6){dir.normalize();bot.pos.addScaledVector(dir,dt*2.4);}if(dist<20&&now>bot.nextShot){bot.nextShot=now+1700;hp=Math.max(0,hp-7);audio('hit');if(hp<=0){hp=100;camera.position.set(-32,1.7,0);}refreshHud();}if(!bot.model)bot.model=makeEnemy(0xe65b53);bot.model.visible=true;bot.model.position.copy(bot.pos);bot.model.rotation.y=Math.atan2(target.x-bot.pos.x,target.z-bot.pos.z);}
let lastState=0;function loop(){requestAnimationFrame(loop);const dt=Math.min(.04,clock.getDelta()),now=performance.now();if(started){const f=(move.w?1:0)-(move.s?1:0),s=(move.d?1:0)-(move.a?1:0);const dir=new THREE.Vector3(s,0,-f).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);if(dir.lengthSq()){dir.normalize();const nx=camera.position.x+dir.x*dt*7,nz=camera.position.z+dir.z*dt*7;const blocked=obstacles.some(o=>Math.abs(nx-o.x)<o.w/2+.42&&Math.abs(nz-o.z)<o.d/2+.42&&camera.position.y<o.h+.4);if(!blocked){camera.position.x=nx;camera.position.z=nz;}else{if(!obstacles.some(o=>Math.abs(nx-o.x)<o.w/2+.42&&Math.abs(camera.position.z-o.z)<o.d/2+.42&&camera.position.y<o.h+.4))camera.position.x=nx;if(!obstacles.some(o=>Math.abs(camera.position.x-o.x)<o.w/2+.42&&Math.abs(nz-o.z)<o.d/2+.42&&camera.position.y<o.h+.4))camera.position.z=nz;}}camera.position.x=THREE.MathUtils.clamp(camera.position.x,-40,40);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-40,40);const moving=dir.lengthSq()>0;weapon.position.x=THREE.MathUtils.damp(weapon.position.x,moving?Math.sin(now*.009)*.012:0,8,dt);weapon.position.y=THREE.MathUtils.damp(weapon.position.y,(moving?Math.abs(Math.sin(now*.012))*.018:0)-(reloading?.04:0),10,dt);weapon.position.z=THREE.MathUtils.damp(weapon.position.z,-recoil*.14,18,dt);weapon.rotation.x=THREE.MathUtils.damp(weapon.rotation.x,recoil*.18+(moving?Math.sin(now*.012)*.008:0),16,dt);weapon.rotation.z=THREE.MathUtils.damp(weapon.rotation.z,moving?Math.sin(now*.009)*.012:0,12,dt);recoil=Math.max(0,recoil-dt*5.5);if(flashTimer>0){flashTimer-=dt;if(flashTimer<=0)flash.intensity=0;}if(reloading){const t=Math.min(1,(now-reloadTimer)/1550);reloadProgress=t;weapon.rotation.z=THREE.MathUtils.damp(weapon.rotation.z,-.28*Math.sin(t*Math.PI),12,dt);mag.position.y=-.52-(t>.28&&t<.78?.3*Math.sin(Math.PI*(t-.28)/.5):0);if(t>=1){const take=Math.min(12-ammo,reserve);ammo+=take;reserve-=take;reloading=false;mag.position.y=-.52;weapon.rotation.z=0;refreshHud();}}updateBot(dt,now);if(now-lastState>90){lastState=now;sendState();}}
for(let i=casings.length-1;i>=0;i--){const c=casings[i];c.life-=dt;c.v.y-=9.8*dt;c.m.position.addScaledVector(c.v,dt);c.m.rotation.x+=dt*11;c.m.rotation.z+=dt*8;if(c.m.position.y<.06){c.m.position.y=.06;c.v.y=Math.abs(c.v.y)*.24;c.v.x*=.58;c.v.z*=.58;}if(c.life<=0){scene.remove(c.m);c.m.geometry.dispose();casings.splice(i,1);}}for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.t-=dt;p.m.position.addScaledVector(p.v,dt);p.m.scale.multiplyScalar(.94);if(p.t<=0){scene.remove(p.m);particles.splice(i,1);}}
renderer.render(scene,camera);}
loop();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
